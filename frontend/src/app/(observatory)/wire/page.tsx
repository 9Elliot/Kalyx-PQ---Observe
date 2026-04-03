"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Copy,
  KeyRound,
  Network,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { b64ToBytes, HexDump } from "@/components/hex-dump";
import { useObservatory } from "@/contexts/observatory-context";
import {
  snippetDecryptResult,
  snippetSafe,
  snippetWireEncrypt,
} from "@/lib/snippets";

function sessionKeyFingerprintB64(sessionKeyB64: string): Promise<string> {
  const raw = b64ToBytes(sessionKeyB64);
  const copy = new Uint8Array(raw.length);
  copy.set(raw);
  return crypto.subtle.digest("SHA-256", copy).then((buf) => {
    const hex = Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return hex;
  });
}

export default function WirePage() {
  const { finalize } = useObservatory();
  const [keyFp, setKeyFp] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!finalize?.session_key_b64) {
      setKeyFp(null);
      return;
    }
    let cancelled = false;
    sessionKeyFingerprintB64(finalize.session_key_b64).then((hex) => {
      if (!cancelled) setKeyFp(hex);
    });
    return () => {
      cancelled = true;
    };
  }, [finalize?.session_key_b64]);

  const copySessionKey = React.useCallback(() => {
    if (!finalize?.session_key_b64 || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(finalize.session_key_b64).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    });
  }, [finalize?.session_key_b64]);

  const wireBytes = finalize
    ? b64ToBytes(finalize.sealed.wire_frame_b64)
    : null;
  const nonceLen = finalize
    ? b64ToBytes(finalize.sealed.nonce_b64).length
    : 0;
  const magicOffset = nonceLen;
  const keyByteLen = finalize
    ? b64ToBytes(finalize.session_key_b64).length
    : 0;

  if (!finalize || !wireBytes) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Wire & application crypto
          </p>
          <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Terminal className="h-7 w-7 text-primary" />
            On-the-wire inspection
          </h2>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>No sealed frame yet</CardTitle>
            <CardDescription>
              Complete all three steps in the Handshake lab (including{" "}
              <strong>finalize</strong>) to generate a{" "}
              <code className="text-xs">KalyxSession</code> probe and{" "}
              <code className="text-xs">@kalyx_safe</code> demo output. After
              finalize, this page opens automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="secondary">
              <Link href="/lab" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Go to handshake lab
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Wire & application crypto
        </p>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Terminal className="h-7 w-7 text-primary" />
          Frame analysis
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          This view reflects what the Observatory API does in{" "}
          <code className="text-xs">handshake_finalize</code>: it derives the
          hybrid session key, seals a msgpack payload with{" "}
          <code className="text-xs">KalyxSession.encrypt_payload</code>, and
          runs the <code className="text-xs">@kalyx_safe</code> path for
          application-layer sealing.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-5 w-5 text-primary" />
            Derived session key
          </CardTitle>
          <CardDescription>
            Same 32-byte AES-GCM key material the server used to build the probe
            frame and the <code className="text-xs">@kalyx_safe</code> demo.
            Protect this like any long-lived symmetric secret in production.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                KEM
              </p>
              <p className="mt-1 font-mono text-sm">{finalize.kem_algorithm}</p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Key length
              </p>
              <p className="mt-1 font-mono-data text-sm tabular-nums">
                {keyByteLen} bytes
              </p>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 sm:col-span-2 lg:col-span-1">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                SHA-256 fingerprint
              </p>
              <p className="mt-1 break-all font-mono-data text-xs text-foreground">
                {keyFp ?? "Computing…"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-2"
              onClick={() => void copySessionKey()}
            >
              <Copy className="h-4 w-4" />
              {copied ? "Copied" : "Copy key (base64)"}
            </Button>
          </div>
          <pre className="max-h-32 overflow-auto rounded-md border border-border bg-muted/40 p-3 font-mono-data text-[11px] leading-relaxed text-foreground">
            {finalize.session_key_b64}
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Network className="h-5 w-5 text-primary" />
            How this key is used in a real system
          </CardTitle>
          <CardDescription>
            Handshake messages ride your normal transport (often inside TLS).
            After finalize, both sides share <code className="text-xs">session_key</code>{" "}
            and use <code className="text-xs">kalyxpq</code> for application
            crypto—exactly as this API does after{" "}
            <code className="text-xs">client_finalize</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <ol className="list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
            <li>
              <span className="text-foreground">
                Exchange PQ + classical artifacts
              </span>{" "}
              (prepare / respond), matching production patterns such as{" "}
              <code className="text-xs">HTTPHandshakeTransport</code>.
            </li>
            <li>
              <span className="text-foreground">Run </span>
              <code className="text-xs">client_finalize</code>
              <span className="text-foreground">
                {" "}
                so each peer derives the same 32-byte{" "}
              </span>
              <code className="text-xs">session_key</code>.
            </li>
            <li>
              <span className="text-foreground">
                Encrypt structured application data
              </span>{" "}
              with{" "}
              <code className="text-xs">KalyxSession.encrypt_payload(...)</code>
              . The Observatory uses msgpack; the on-wire bytes are{" "}
              <strong>nonce ∥ ciphertext</strong> (what you see in the hex view
              below).
            </li>
            <li>
              <span className="text-foreground">
                Transmit that byte string
              </span>{" "}
              over your app protocol: REST body, WebSocket frame, gRPC{" "}
              <code className="text-xs">bytes</code>, message queue payload,
              etc.—still typically nested inside TLS at the transport layer.
            </li>
            <li>
              <span className="text-foreground">
                Optionally seal sensitive return values
              </span>{" "}
              crossing trust boundaries with{" "}
              <code className="text-xs">@kalyx_safe</code> and decrypt on the
              peer with <code className="text-xs">decrypt_result</code> (see
              snippet below).
            </li>
          </ol>
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Sealing payloads for the wire
            </p>
            <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-4 text-xs leading-relaxed">
              <code>{snippetWireEncrypt}</code>
            </pre>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Application returns after handshake
            </p>
            <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-4 text-xs leading-relaxed">
              <code>{snippetDecryptResult}</code>
            </pre>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Frame length
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              {wireBytes.length}
            </p>
            <p className="text-xs text-muted-foreground">bytes total</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Magic offset
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">
              0x{magicOffset.toString(16).toUpperCase()}
            </p>
            <p className="text-xs text-muted-foreground">
              KALX starts after nonce
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Serializer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold">
              {finalize.sealed.serializer}
            </p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-semibold text-foreground">
          On-the-wire hex (nonce ∥ sealed blob)
        </h3>
        <p className="mb-3 max-w-2xl text-sm text-muted-foreground">
          Bytes below are <code className="text-xs">nonce</code> followed by the
          sealed blob. Inside ciphertext, the first four bytes are ASCII{" "}
          <strong>KALX</strong> (<code className="text-xs">MAGIC_HEADER</code>)
          before AES-GCM payload and tag.
        </p>
        <HexDump data={wireBytes} magicOffset={magicOffset} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Application layer · @kalyx_safe
          </CardTitle>
          <CardDescription>
            The session key seals sensitive return values before they cross trust
            boundaries.             The API executed this path after finalize using the{" "}
            <code className="text-xs">@kalyx_safe</code> decorator pattern.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-4 text-xs">
            <code>{snippetSafe}</code>
          </pre>
          <div className="rounded-md border border-border bg-muted/30 p-4">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Decrypted demo payload
            </p>
            <pre className="max-h-48 overflow-auto font-mono-data text-xs text-foreground">
              {JSON.stringify(finalize.safe_demo.plaintext, null, 2)}
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
