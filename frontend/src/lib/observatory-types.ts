export type PQStatus = {
  ok: boolean;
  kem_algorithm?: string | null;
  detail?: string | null;
};

export type PrepareResponse = {
  artifacts: {
    client_classical_public_key_b64: string;
    client_pq_public_key_b64: string;
  };
  client_classical_private_key_b64: string;
  client_pq_secret_key_b64: string;
  kem_algorithm: string;
};

export type ResultB64 = {
  server_classical_public_key_b64: string;
  classical_ciphertext_b64: string;
  pq_ciphertext_b64: string;
  server_context_b64: string;
  key_material_b64: string;
};

export type RespondResponse = { result: ResultB64 };

export type FinalizeResponse = {
  session_key_b64: string;
  kem_algorithm: string;
  sealed: {
    nonce_b64: string;
    ciphertext_b64: string;
    serializer: string;
    wire_frame_b64: string;
  };
  safe_demo: {
    nonce_len: number;
    ciphertext_len: number;
    plaintext: Record<string, unknown>;
  };
};

export type TelemetryResponse = {
  samples: Array<{
    timestamp_utc: string;
    kem_algorithm: string;
    duration_ms: number;
    client_artifact_bytes: number;
    server_response_bytes: number;
    total_overhead_bytes: number;
  }>;
  mean_latency_ms: number;
  p95_latency_ms: number;
  mean_overhead_bytes: number;
};
