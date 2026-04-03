export const snippetEngine = `from kalyxpq import KalyxEngine

engine = KalyxEngine(strict_pq=True)
artifacts, x_priv, kem_sk = engine.client_prepare()`;

export const snippetRespond = `result = server_engine.server_respond(artifacts)`;

export const snippetFinalize = `session_key = client_engine.client_finalize(
    result, x_priv, kem_sk)`;

export const snippetSafe = `from kalyxpq import kalyx_safe

@kalyx_safe(lambda: session_key)
def sensitive_query():
    return fetch_from_database()`;

/** Application framing: msgpack seal → nonce || ciphertext on the wire. */
export const snippetWireEncrypt = `from kalyxpq import KalyxEngine, KalyxSession

# After client_finalize(...), you hold a 32-byte session_key. Bind it to
# KalyxSession via your integration (e.g. HTTPHandshakeTransport / engine hooks).

engine = KalyxEngine(strict_pq=True)
session = KalyxSession(engine=engine)

sealed = session.encrypt_payload(
    {"type": "command", "payload": "..."},
    serializer="msgpack",
)
wire_frame = sealed.nonce + sealed.ciphertext
# Ship wire_frame over TLS: HTTPS body, WebSocket binary, gRPC bytes, …`;

export const snippetDecryptResult = `from kalyxpq import decrypt_result

# After @kalyx_safe sealed a return value, peers decrypt with the same key:
record = decrypt_result(sealed_value, session_key)`;
