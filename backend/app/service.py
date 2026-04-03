"""kalyxpq operations for the Observatory API."""

from __future__ import annotations

import base64
import os
from typing import Any

from kalyxpq import (
    KalyxEngine,
    KalyxSession,
    TelemetryCollector,
    decrypt_result,
    kalyx_safe,
)
from kalyxpq.engine import HandshakeArtifacts, HandshakeResult

from .schemas import (
    ArtifactsB64,
    HandshakeFinalizeResponse,
    HandshakePrepareResponse,
    HandshakeRespondResponse,
    HandshakeResultB64,
    PQStatusResponse,
    SafeDemoPayload,
    SealedWireB64,
    TelemetryBatchResponse,
    TelemetrySampleOut,
)


def _b64e(b: bytes) -> str:
    return base64.standard_b64encode(b).decode("ascii")


def _b64d(s: str) -> bytes:
    return base64.standard_b64decode(s.encode("ascii"))


def _artifacts_from_b64(a: ArtifactsB64) -> HandshakeArtifacts:
    return HandshakeArtifacts(
        client_classical_public_key=_b64d(a.client_classical_public_key_b64),
        client_pq_public_key=_b64d(a.client_pq_public_key_b64),
    )


def _result_from_b64(r: HandshakeResultB64) -> HandshakeResult:
    return HandshakeResult(
        server_classical_public_key=_b64d(r.server_classical_public_key_b64),
        classical_ciphertext=_b64d(r.classical_ciphertext_b64),
        pq_ciphertext=_b64d(r.pq_ciphertext_b64),
        server_context=_b64d(r.server_context_b64),
        key_material=_b64d(r.key_material_b64),
    )


def _result_to_b64(res: HandshakeResult) -> HandshakeResultB64:
    return HandshakeResultB64(
        server_classical_public_key_b64=_b64e(res.server_classical_public_key),
        classical_ciphertext_b64=_b64e(res.classical_ciphertext),
        pq_ciphertext_b64=_b64e(res.pq_ciphertext),
        server_context_b64=_b64e(res.server_context),
        key_material_b64=_b64e(res.key_material),
    )


def _artifacts_to_b64(art: HandshakeArtifacts) -> ArtifactsB64:
    return ArtifactsB64(
        client_classical_public_key_b64=_b64e(art.client_classical_public_key),
        client_pq_public_key_b64=_b64e(art.client_pq_public_key),
    )


_SAFE_DEMO_KEY: list[bytes] = [os.urandom(32)]


@kalyx_safe(lambda: _SAFE_DEMO_KEY[0])
def _sample_sensitive_record() -> dict[str, Any]:
    return {
        "database": "kalyx_observatory_api",
        "classification": "CONFIDENTIAL",
        "rows": [
            {"user_id": "u-7a2f", "role": "researcher", "pq_session": True},
        ],
    }


def probe_pq() -> PQStatusResponse:
    try:
        eng = KalyxEngine(strict_pq=True)
        return PQStatusResponse(ok=True, kem_algorithm=eng.kem_algorithm)
    except Exception as exc:
        return PQStatusResponse(ok=False, detail=str(exc))


def handshake_prepare() -> HandshakePrepareResponse:
    eng = KalyxEngine(strict_pq=True)
    art, c_priv, c_pq = eng.client_prepare()
    return HandshakePrepareResponse(
        artifacts=_artifacts_to_b64(art),
        client_classical_private_key_b64=_b64e(c_priv),
        client_pq_secret_key_b64=_b64e(c_pq),
        kem_algorithm=eng.kem_algorithm,
    )


def handshake_respond(artifacts: ArtifactsB64) -> HandshakeRespondResponse:
    eng = KalyxEngine(strict_pq=True)
    art = _artifacts_from_b64(artifacts)
    res = eng.server_respond(art)
    return HandshakeRespondResponse(result=_result_to_b64(res))


def handshake_finalize(
    result: HandshakeResultB64,
    classical_priv_b64: str,
    pq_secret_b64: str,
) -> HandshakeFinalizeResponse:
    res = _result_from_b64(result)
    c_priv = _b64d(classical_priv_b64)
    c_pq = _b64d(pq_secret_b64)

    client_eng = KalyxEngine(strict_pq=True)
    session_key = client_eng.client_finalize(res, c_priv, c_pq)
    _SAFE_DEMO_KEY[0] = session_key

    ks = KalyxSession(engine=client_eng)
    ks._session_key = session_key  # noqa: SLF001
    sealed = ks.encrypt_payload({"channel": "observatory", "probe": True}, serializer="msgpack")
    wire = sealed.nonce + sealed.ciphertext

    enc = _sample_sensitive_record()
    plain = decrypt_result(enc, session_key)

    return HandshakeFinalizeResponse(
        session_key_b64=_b64e(session_key),
        kem_algorithm=client_eng.kem_algorithm,
        sealed=SealedWireB64(
            nonce_b64=_b64e(sealed.nonce),
            ciphertext_b64=_b64e(sealed.ciphertext),
            serializer=sealed.serializer,
            wire_frame_b64=_b64e(wire),
        ),
        safe_demo=SafeDemoPayload(
            nonce_len=len(enc.nonce),
            ciphertext_len=len(enc.ciphertext),
            plaintext=plain,
        ),
    )


def telemetry_batch(count: int) -> TelemetryBatchResponse:
    collector = TelemetryCollector()
    server = KalyxEngine(strict_pq=True, telemetry=collector)
    for _ in range(count):
        client = KalyxEngine(strict_pq=True)
        art, pc, ppq = client.client_prepare()
        r = server.server_respond(art)
        client.client_finalize(r, pc, ppq)

    samples = collector.samples
    lat = [s.duration_ms for s in samples]
    oh = [s.total_overhead_bytes for s in samples]
    lat_sorted = sorted(lat)
    p95_i = min(int(0.95 * len(lat_sorted)), max(len(lat_sorted) - 1, 0))

    out_samples = [
        TelemetrySampleOut(
            timestamp_utc=s.timestamp_utc,
            kem_algorithm=s.kem_algorithm,
            duration_ms=s.duration_ms,
            client_artifact_bytes=s.client_artifact_bytes,
            server_response_bytes=s.server_response_bytes,
            total_overhead_bytes=s.total_overhead_bytes,
        )
        for s in samples
    ]

    return TelemetryBatchResponse(
        samples=out_samples,
        mean_latency_ms=sum(lat) / len(lat) if lat else 0.0,
        p95_latency_ms=lat_sorted[p95_i] if lat_sorted else 0.0,
        mean_overhead_bytes=sum(oh) / len(oh) if oh else 0.0,
    )
