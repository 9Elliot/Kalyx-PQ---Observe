"""
The Kalyx-PQ Observatory — Streamlit dashboard demonstrating kalyxpq (PyPI).

Requires **real ML-KEM** (liboqs / liboqs-python). Recommended run:

    docker compose up --build

Local (Linux/macOS with liboqs installed and ``OQS_INSTALL_PATH`` if needed):

    streamlit run main.py
"""

from __future__ import annotations

import os
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import pandas as pd
import plotly.graph_objects as go
import streamlit as st
from plotly.subplots import make_subplots

from kalyxpq import (
    MAGIC_HEADER,
    KalyxEngine,
    KalyxSession,
    TelemetryCollector,
    decrypt_result,
    kalyx_safe,
)


def _probe_ml_kem_runtime() -> tuple[bool, str]:
    """
    Load liboqs in a child process. liboqs-python may call sys.exit on failure;
    keeping that out of the Streamlit process avoids killing the whole app.
    """
    code = (
        "from kalyxpq.engine import OqsKemAdapter\n"
        "OqsKemAdapter(algorithm='ML-KEM-768')\n"
    )
    try:
        r = subprocess.run(
            [sys.executable, "-c", code],
            capture_output=True,
            text=True,
            timeout=300,
        )
    except subprocess.TimeoutExpired:
        return False, "Timed out while loading liboqs (first-time builds can take several minutes)."
    if r.returncode == 0:
        return True, ""
    return False, (r.stderr or r.stdout or "").strip() or f"process exited with code {r.returncode}"


# -----------------------------------------------------------------------------
# Page & theme
# -----------------------------------------------------------------------------
st.set_page_config(
    page_title="Kalyx-PQ Observatory",
    page_icon="🔭",
    layout="wide",
    initial_sidebar_state="expanded",
)

st.markdown(
    """
<style>
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,600;0,9..40,700;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap');
    html, body, [class*="css"] { font-family: 'DM Sans', system-ui, sans-serif; }
    .stApp {
        background: linear-gradient(165deg, #070a0f 0%, #0b0f14 45%, #0f1419 100%);
        color: #e2e8f0;
    }
    .block-container { padding-top: 1.25rem; max-width: 1200px; }
    h1 { font-weight: 700; letter-spacing: -0.02em; color: #f8fafc !important; }
    h2, h3 { color: #f1f5f9 !important; font-weight: 600; letter-spacing: -0.01em; }
    div[data-testid="stTabs"] button {
        color: #94a3b8 !important;
        font-weight: 500;
    }
    div[data-testid="stTabs"] [aria-selected="true"] {
        color: #38bdf8 !important;
        border-bottom-color: #38bdf8 !important;
    }
    .obs-hero {
        border: 1px solid rgba(56, 189, 248, 0.2);
        border-radius: 12px;
        padding: 1.25rem 1.5rem;
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(8, 47, 73, 0.35) 100%);
        margin-bottom: 1.25rem;
    }
    .obs-hero p { color: #94a3b8; margin: 0; line-height: 1.55; font-size: 1.02rem; }
    .obs-badge {
        display: inline-block;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 0.75rem;
        font-weight: 500;
        padding: 4px 10px;
        border-radius: 999px;
        margin-bottom: 0.75rem;
        letter-spacing: 0.04em;
    }
    .obs-badge-live {
        background: rgba(52, 211, 153, 0.12);
        color: #6ee7b7;
        border: 1px solid rgba(52, 211, 153, 0.35);
    }
    .obs-step {
        font-size: 0.8rem;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: #64748b;
        margin-bottom: 0.35rem;
        font-weight: 600;
    }
    .kalyx-magic {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 1.25rem;
        font-weight: 600;
        color: #34d399;
        background: rgba(6, 78, 59, 0.5);
        border: 1px solid rgba(16, 185, 129, 0.45);
        border-radius: 10px;
        padding: 14px 18px;
        text-align: center;
        letter-spacing: 0.12em;
    }
    .kalyx-dim { color: #64748b; font-size: 0.88rem; margin-top: 0.5rem; }
    div[data-testid="stSidebarContent"] { background: rgba(7, 10, 15, 0.6); }
</style>
""",
    unsafe_allow_html=True,
)

_pq_ok, _pq_detail = _probe_ml_kem_runtime()
if not _pq_ok:
    st.title("Kalyx-PQ Observatory")
    st.error(
        "**ML-KEM (liboqs) is required.** This UI exercises real post-quantum key encapsulation — "
        "not a placeholder. Use Docker below for a reproducible environment on any host (including Windows)."
    )
    st.markdown("### Run with Docker")
    st.code(
        "cd \"Kalyx PQ - Observe\"\ndocker compose up --build\n# Open http://localhost:8501",
        language="bash",
    )
    st.caption(
        "The image builds liboqs from source and sets `OQS_INSTALL_PATH` so `liboqs-python` loads native ML-KEM."
    )
    if _pq_detail:
        with st.expander("Diagnostic output from loader"):
            st.code(_pq_detail, language="text")
    st.stop()

# Mutable key slot for @kalyx_safe (updated after successful handshake)
_SAFE_KEY: list[bytes] = [os.urandom(32)]


@kalyx_safe(lambda: _SAFE_KEY[0])
def _sample_sensitive_record() -> dict[str, Any]:
    """Demo payload encrypted by @kalyx_safe (same AES-GCM path as production)."""
    return {
        "database": "kalyx_observatory_demo",
        "classification": "CONFIDENTIAL",
        "rows": [
            {"user_id": "u-7a2f", "role": "researcher", "pq_session": True},
            {"user_id": "u-91bc", "role": "auditor", "strict_pq": True},
        ],
    }


def _init_session_state() -> None:
    defaults = {
        "artifacts": None,
        "c_priv": None,
        "c_pq": None,
        "hybrid_key": None,
        "handshake_done": False,
        "harvest_simulated": False,
        "research_collector": None,
        "research_done": False,
        "last_sealed_ciphertext": None,
    }
    for k, v in defaults.items():
        if k not in st.session_state:
            st.session_state[k] = v


_init_session_state()


def _make_engines(telemetry: TelemetryCollector | None = None) -> KalyxEngine:
    """Strict hybrid engine: X25519 + ML-KEM-768 via liboqs (no mock KEM)."""
    return KalyxEngine(strict_pq=True, telemetry=telemetry or TelemetryCollector())


BADGE_LIVE = "ML-KEM-768 · liboqs (Open Quantum Safe)"

st.sidebar.markdown("### Observatory")
st.sidebar.caption(
    "Live demo of **[kalyxpq](https://pypi.org/project/kalyxpq/)**: hybrid **X25519 + ML-KEM**, "
    "`KalyxSession`, `@kalyx_safe`, and `TelemetryCollector` — **real PQ** via liboqs."
)
st.sidebar.divider()
st.sidebar.markdown(
    "**Docker (recommended)**\n\n`docker compose up --build` → http://localhost:8501\n\n"
    "**Local Linux / macOS**\n\nInstall liboqs, then `pip install -r requirements.txt` and "
    "`streamlit run main.py`. Set **`OQS_INSTALL_PATH`** to the prefix where `liboqs` was installed if needed."
)
st.sidebar.divider()

st.markdown(
    f'<div class="obs-hero">'
    f'<span class="obs-badge obs-badge-live">{BADGE_LIVE}</span>'
    f"<h1 style='margin:0 0 0.5rem 0;'>Kalyx-PQ Observatory</h1>"
    f"<p>Walk through a <strong>hybrid key exchange</strong> (X25519 + <strong>ML-KEM</strong>), inspect the "
    f"on-wire <strong>KALX</strong> framing, and run benchmarks. "
    f"Every cryptographic step uses <strong>liboqs</strong> for the post-quantum layer.</p>"
    f"</div>",
    unsafe_allow_html=True,
)

tab_handshake, tab_threat, tab_research = st.tabs(
    ["Handshake lab", "Quantum threat model", "Research & metrics"]
)

# =============================================================================
# Tab 1 — Interactive Handshake
# =============================================================================
with tab_handshake:
    st.markdown('<p class="obs-step">Interactive lab</p>', unsafe_allow_html=True)
    st.subheader("Hybrid key establishment")
    st.markdown(
        "Pipeline: **`KalyxEngine.client_prepare`** → **`server_respond`** → **`client_finalize`** "
        "(same roles as **`HTTPHandshakeTransport`** over HTTP)."
    )

    col_a, col_b = st.columns(2)

    with col_a:
        st.markdown('<p class="obs-step">Step 1</p>', unsafe_allow_html=True)
        if st.button("Generate client artifacts", type="primary", key="btn_gen"):
            with st.status("Key generation", expanded=True) as status:
                status.update(label="Initializing KalyxEngine…", state="running")
                eng = _make_engines()
                status.update(label="Generating X25519 + ML-KEM-768 keypairs…", state="running")
                artifacts, c_priv, c_pq = eng.client_prepare()
                st.session_state["artifacts"] = artifacts
                st.session_state["c_priv"] = c_priv
                st.session_state["c_pq"] = c_pq
                st.session_state["handshake_done"] = False
                st.session_state["hybrid_key"] = None
                status.update(label="Key material ready", state="complete")

            st.success("Client artifacts are ready for the server step.")
            m1, m2, m3 = st.columns(3)
            m1.metric("X25519 pubkey", f"{len(artifacts.client_classical_public_key)} B")
            m2.metric("ML-KEM pubkey", f"{len(artifacts.client_pq_public_key)} B")
            m3.metric("KEM in use", eng.kem_algorithm)

    with col_b:
        st.markdown('<p class="obs-step">Step 2</p>', unsafe_allow_html=True)
        gen_ok = st.session_state["artifacts"] is not None
        if st.button(
            "Complete handshake",
            type="primary",
            disabled=not gen_ok,
            key="btn_hs",
        ):
            art = st.session_state["artifacts"]
            c_priv = st.session_state["c_priv"]
            c_pq = st.session_state["c_pq"]
            assert art is not None and c_priv is not None and c_pq is not None

            collector = TelemetryCollector()
            server_eng = _make_engines(telemetry=collector)

            with st.status("Hybrid handshake", expanded=True) as status:
                status.update(label="1/3 — Client artifacts loaded", state="running")
                status.update(label="2/3 — Server: ML-KEM encapsulation…", state="running")
                result = server_eng.server_respond(art)
                status.update(label="3/3 — Client: decapsulate + HKDF-SHA3-256…", state="running")
                client_eng = _make_engines()
                hybrid_key = client_eng.client_finalize(result, c_priv, c_pq)
                status.update(label="Done — 32-byte session key", state="complete")

            st.session_state["hybrid_key"] = hybrid_key
            _SAFE_KEY[0] = hybrid_key
            st.session_state["handshake_done"] = True

            ks = KalyxSession(engine=client_eng)
            ks._session_key = hybrid_key  # noqa: SLF001 — demo: use derived key
            sealed = ks.encrypt_payload({"channel": "observatory", "probe": True}, serializer="msgpack")
            st.session_state["last_sealed_ciphertext"] = sealed.ciphertext

            st.success("Session key derived. `@kalyx_safe` and `KalyxSession` now share this material.")

    if st.session_state.get("last_sealed_ciphertext"):
        st.divider()
        st.markdown('<p class="obs-step">Wire format</p>', unsafe_allow_html=True)
        st.markdown("##### KalyxSession sealed payload")
        magic = st.session_state["last_sealed_ciphertext"][: len(MAGIC_HEADER)]
        hex_magic = magic.hex().upper()
        st.markdown(
            f'<p class="kalyx-magic">0x{hex_magic}</p>'
            f'<p class="kalyx-dim">Magic matches <code>kalyxpq.MAGIC_HEADER</code> ({len(MAGIC_HEADER)} bytes) '
            f"before nonce, AES-GCM ciphertext, and tag.</p>",
            unsafe_allow_html=True,
        )
        st.caption(f"Sealed payload length: {len(st.session_state['last_sealed_ciphertext'])} bytes")

    st.divider()
    st.markdown('<p class="obs-step">Application layer</p>', unsafe_allow_html=True)
    st.subheader("`@kalyx_safe` — encrypted return values")
    st.markdown(
        "The decorator seals the **return value** with **AES-GCM** using the hybrid **session key** "
        "from the handshake."
    )

    if st.button("Fetch sample record (via @kalyx_safe)", disabled=not st.session_state["handshake_done"]):
        enc = _sample_sensitive_record()
        st.code(
            f"EncryptedResult — nonce: {len(enc.nonce)} B, ciphertext: {len(enc.ciphertext)} B",
            language="text",
        )
        plain = decrypt_result(enc, _SAFE_KEY[0])
        st.json(plain)

# =============================================================================
# Tab 2 — Quantum threat (educational)
# =============================================================================
with tab_threat:
    st.markdown('<p class="obs-step">Threat model</p>', unsafe_allow_html=True)
    st.subheader("Harvest now, decrypt later")
    st.markdown(
        "Attackers can **record** ciphertext today and attempt decryption when a future break "
        "affects classical key exchange, unless a **PQ** shared secret also protects the data."
    )

    if st.button("Show comparison", type="primary", key="btn_harvest"):
        st.session_state["harvest_simulated"] = True

    if st.session_state["harvest_simulated"]:
        df = pd.DataFrame(
            {
                "Approach": ["Classical-only key exchange", "Kalyx-PQ hybrid (kalyxpq)"],
                "If ciphertext is harvested": [
                    "At risk if classical KE breaks later",
                    "Still needs a break of the ML-KEM layer",
                ],
                "Long-term posture": ["Single point of failure", "Dual-secret assumption"],
            }
        )
        st.dataframe(df, width="stretch", hide_index=True)

        st.info(
            "**`KalyxEngine(strict_pq=True)`** (used here) ensures the PQ side is **real ML-KEM**, not a test stub. "
            "For CI or tutorials that intentionally avoid liboqs, pass **`kem_adapter=MockKemAdapter()`** or "
            "**`allow_mock_kem=True`** explicitly — never as a silent default in production."
        )

# =============================================================================
# Tab 3 — Research & metrics
# =============================================================================
with tab_research:
    st.markdown('<p class="obs-step">Benchmarks</p>', unsafe_allow_html=True)
    st.subheader("`TelemetryCollector` — batch handshakes")
    st.markdown(
        "Each **`server_respond`** records **`HandshakeTelemetry`** (latency, byte counts). "
        "Below: **50** sequential hybrid handshakes using **ML-KEM-768**."
    )

    if st.button("Run 50 handshakes", type="primary", key="btn_bench"):
        collector = TelemetryCollector()
        server = _make_engines(telemetry=collector)
        progress = st.progress(0.0, text="Handshakes…")

        for i in range(50):
            client = _make_engines()
            art, pc, ppq = client.client_prepare()
            res = server.server_respond(art)
            client.client_finalize(res, pc, ppq)
            progress.progress((i + 1) / 50.0, text=f"Handshake {i + 1}/50")

        progress.empty()
        st.session_state["research_collector"] = collector
        st.session_state["research_done"] = True
        st.success(f"Collected {len(collector.samples)} samples.")

    coll = st.session_state.get("research_collector")
    if coll is not None and coll.samples:
        samples = coll.samples
        idx = list(range(1, len(samples) + 1))
        lat = [s.duration_ms for s in samples]
        overhead = [s.total_overhead_bytes for s in samples]

        fig = make_subplots(
            rows=2,
            cols=1,
            subplot_titles=("Handshake latency (ms)", "Handshake overhead (bytes)"),
            vertical_spacing=0.12,
        )
        fig.add_trace(
            go.Bar(x=idx, y=lat, name="Latency", marker_color="#38bdf8"),
            row=1,
            col=1,
        )
        fig.add_trace(
            go.Bar(x=idx, y=overhead, name="Overhead", marker_color="#34d399"),
            row=2,
            col=1,
        )
        fig.update_layout(
            template="plotly_dark",
            paper_bgcolor="#0b0f14",
            plot_bgcolor="#111827",
            height=720,
            showlegend=False,
            margin=dict(l=48, r=24, t=48, b=48),
        )
        fig.update_xaxes(title_text="Sample #", row=1, col=1)
        fig.update_xaxes(title_text="Sample #", row=2, col=1)
        fig.update_yaxes(title_text="ms", row=1, col=1)
        fig.update_yaxes(title_text="bytes", row=2, col=1)
        st.plotly_chart(fig, width="stretch")

        fd, path = tempfile.mkstemp(suffix=".csv", prefix="kalyx_telemetry_")
        os.close(fd)
        try:
            coll.save_to_csv(path)
            csv_bytes = Path(path).read_bytes()
        finally:
            os.unlink(path)

        st.download_button(
            label="Download CSV",
            data=csv_bytes,
            file_name="kalyx_observatory_telemetry.csv",
            mime="text/csv",
            key="dl_csv",
        )
        st.caption("From `TelemetryCollector.save_to_csv()` in kalyxpq.")

    else:
        st.info("Run the benchmark to plot latency and overhead and export CSV.")
