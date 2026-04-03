"""FastAPI surface for the Kalyx Security Observatory."""

from __future__ import annotations

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .schemas import (
    HandshakeFinalizeRequest,
    HandshakeFinalizeResponse,
    HandshakePrepareResponse,
    HandshakeRespondRequest,
    HandshakeRespondResponse,
    PQStatusResponse,
    TelemetryBatchRequest,
    TelemetryBatchResponse,
)
from . import service

app = FastAPI(
    title="Kalyx Security Observatory API",
    description="Hybrid X25519 + ML-KEM operations via the kalyxpq package.",
    version="1.0.0",
)

_origins = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origins if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/pq-status", response_model=PQStatusResponse)
def pq_status() -> PQStatusResponse:
    return service.probe_pq()


@app.post("/api/handshake/prepare", response_model=HandshakePrepareResponse)
def handshake_prepare() -> HandshakePrepareResponse:
    return service.handshake_prepare()


@app.post("/api/handshake/respond", response_model=HandshakeRespondResponse)
def handshake_respond(body: HandshakeRespondRequest) -> HandshakeRespondResponse:
    return service.handshake_respond(body.artifacts)


@app.post("/api/handshake/finalize", response_model=HandshakeFinalizeResponse)
def handshake_finalize(body: HandshakeFinalizeRequest) -> HandshakeFinalizeResponse:
    return service.handshake_finalize(
        body.result,
        body.client_classical_private_key_b64,
        body.client_pq_secret_key_b64,
    )


@app.post("/api/telemetry/batch", response_model=TelemetryBatchResponse)
def telemetry_batch(body: TelemetryBatchRequest) -> TelemetryBatchResponse:
    return service.telemetry_batch(body.count)
