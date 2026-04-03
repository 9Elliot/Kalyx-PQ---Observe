"""Pydantic models for JSON (bytes as URL-safe base64 strings)."""

from __future__ import annotations

from pydantic import BaseModel, Field


class ArtifactsB64(BaseModel):
    client_classical_public_key_b64: str
    client_pq_public_key_b64: str


class HandshakePrepareResponse(BaseModel):
    artifacts: ArtifactsB64
    client_classical_private_key_b64: str
    client_pq_secret_key_b64: str
    kem_algorithm: str


class HandshakeResultB64(BaseModel):
    server_classical_public_key_b64: str
    classical_ciphertext_b64: str
    pq_ciphertext_b64: str
    server_context_b64: str
    key_material_b64: str


class HandshakeRespondRequest(BaseModel):
    artifacts: ArtifactsB64


class HandshakeRespondResponse(BaseModel):
    result: HandshakeResultB64


class HandshakeFinalizeRequest(BaseModel):
    result: HandshakeResultB64
    client_classical_private_key_b64: str
    client_pq_secret_key_b64: str


class SealedWireB64(BaseModel):
    nonce_b64: str
    ciphertext_b64: str
    serializer: str
    wire_frame_b64: str = Field(
        description="nonce || ciphertext as transmitted in many framing schemes"
    )


class SafeDemoPayload(BaseModel):
    nonce_len: int
    ciphertext_len: int
    plaintext: dict


class HandshakeFinalizeResponse(BaseModel):
    session_key_b64: str
    kem_algorithm: str
    sealed: SealedWireB64
    safe_demo: SafeDemoPayload


class TelemetrySampleOut(BaseModel):
    timestamp_utc: str
    kem_algorithm: str
    duration_ms: float
    client_artifact_bytes: int
    server_response_bytes: int
    total_overhead_bytes: int


class TelemetryBatchRequest(BaseModel):
    count: int = Field(default=50, ge=1, le=500)


class TelemetryBatchResponse(BaseModel):
    samples: list[TelemetrySampleOut]
    mean_latency_ms: float
    p95_latency_ms: float
    mean_overhead_bytes: float


class PQStatusResponse(BaseModel):
    ok: bool
    kem_algorithm: str | None = None
    detail: str | None = None
