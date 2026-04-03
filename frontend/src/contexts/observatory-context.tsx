"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import type {
  FinalizeResponse,
  PrepareResponse,
  PQStatus,
  ResultB64,
  TelemetryResponse,
} from "@/lib/observatory-types";

type LoadingKey = "prepare" | "respond" | "finalize" | "telemetry" | null;

type ObservatoryContextValue = {
  pq: PQStatus | null;
  prepare: PrepareResponse | null;
  serverResult: ResultB64 | null;
  finalize: FinalizeResponse | null;
  telemetry: TelemetryResponse | null;
  loading: LoadingKey;
  error: string | null;
  labTab: string;
  setLabTab: (v: string) => void;
  runPrepare: () => Promise<void>;
  runRespond: () => Promise<void>;
  runFinalize: () => Promise<void>;
  runTelemetry: () => Promise<void>;
  clearError: () => void;
};

const ObservatoryContext = React.createContext<ObservatoryContextValue | null>(
  null
);

export function ObservatoryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [pq, setPq] = React.useState<PQStatus | null>(null);
  const [prepare, setPrepare] = React.useState<PrepareResponse | null>(null);
  const [serverResult, setServerResult] = React.useState<ResultB64 | null>(null);
  const [finalize, setFinalize] = React.useState<FinalizeResponse | null>(null);
  const [telemetry, setTelemetry] = React.useState<TelemetryResponse | null>(
    null
  );
  const [loading, setLoading] = React.useState<LoadingKey>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [labTab, setLabTab] = React.useState("prepare");

  React.useEffect(() => {
    apiGet<PQStatus>("/api/pq-status")
      .then(setPq)
      .catch((e: Error) => setPq({ ok: false, detail: e.message }));
  }, []);

  const clearError = React.useCallback(() => setError(null), []);

  const runPrepare = React.useCallback(async () => {
    setError(null);
    setLoading("prepare");
    setFinalize(null);
    setTelemetry(null);
    try {
      const data = await apiPost<PrepareResponse>("/api/handshake/prepare");
      setPrepare(data);
      setServerResult(null);
      setLabTab("respond");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Prepare failed");
    } finally {
      setLoading(null);
    }
  }, []);

  const runRespond = React.useCallback(async () => {
    if (!prepare) return;
    setError(null);
    setLoading("respond");
    try {
      const res = await apiPost<{ result: ResultB64 }>(
        "/api/handshake/respond",
        { artifacts: prepare.artifacts }
      );
      setServerResult(res.result);
      setLabTab("finalize");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Respond failed");
    } finally {
      setLoading(null);
    }
  }, [prepare]);

  const runFinalize = React.useCallback(async () => {
    if (!prepare || !serverResult) return;
    setError(null);
    setLoading("finalize");
    try {
      const out = await apiPost<FinalizeResponse>("/api/handshake/finalize", {
        result: serverResult,
        client_classical_private_key_b64:
          prepare.client_classical_private_key_b64,
        client_pq_secret_key_b64: prepare.client_pq_secret_key_b64,
      });
      setFinalize(out);
      router.push("/wire");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Finalize failed");
    } finally {
      setLoading(null);
    }
  }, [prepare, serverResult, router]);

  const runTelemetry = React.useCallback(async () => {
    setError(null);
    setLoading("telemetry");
    try {
      const data = await apiPost<TelemetryResponse>("/api/telemetry/batch", {
        count: 50,
      });
      setTelemetry(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Telemetry failed");
    } finally {
      setLoading(null);
    }
  }, []);

  const value = React.useMemo(
    () => ({
      pq,
      prepare,
      serverResult,
      finalize,
      telemetry,
      loading,
      error,
      labTab,
      setLabTab,
      runPrepare,
      runRespond,
      runFinalize,
      runTelemetry,
      clearError,
    }),
    [
      pq,
      prepare,
      serverResult,
      finalize,
      telemetry,
      loading,
      error,
      labTab,
      runPrepare,
      runRespond,
      runFinalize,
      runTelemetry,
      clearError,
    ]
  );

  return (
    <ObservatoryContext.Provider value={value}>
      {children}
    </ObservatoryContext.Provider>
  );
}

export function useObservatory() {
  const ctx = React.useContext(ObservatoryContext);
  if (!ctx) {
    throw new Error("useObservatory must be used within ObservatoryProvider");
  }
  return ctx;
}
