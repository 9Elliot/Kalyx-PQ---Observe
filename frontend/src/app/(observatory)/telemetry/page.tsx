"use client";

import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MetricCard } from "@/components/metric-card";
import { useObservatory } from "@/contexts/observatory-context";

export default function TelemetryPage() {
  const { pq, telemetry, loading, runTelemetry } = useObservatory();

  const maxLat = telemetry
    ? Math.max(...telemetry.samples.map((s) => s.duration_ms), 1)
    : 1;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Research & operations
        </p>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Activity className="h-7 w-7 text-primary" />
          Telemetry
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Batch handshakes through{" "}
          <code className="text-xs">TelemetryCollector</code>—identical to
          library usage in performance studies. Results stay in session while
          you navigate the console.
        </p>
      </div>

      <Button
        type="button"
        variant="secondary"
        onClick={runTelemetry}
        disabled={loading !== null || !pq?.ok}
      >
        {loading === "telemetry" ? "Collecting…" : "Run 50 handshakes"}
      </Button>

      {telemetry && (
        <motion.div
          className="space-y-6"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <MetricCard
              label="Mean latency"
              value={`${telemetry.mean_latency_ms.toFixed(3)} ms`}
              n={null}
            />
            <MetricCard
              label="p95 latency"
              value={`${telemetry.p95_latency_ms.toFixed(3)} ms`}
              n={null}
            />
            <MetricCard
              label="Mean overhead"
              value={`${Math.round(telemetry.mean_overhead_bytes)} B`}
              n={null}
            />
            <MetricCard
              label="Samples"
              value={String(telemetry.samples.length)}
              n={null}
            />
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Latency distribution</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {telemetry.samples.slice(0, 40).map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-xs text-muted-foreground">
                    {i + 1}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${(s.duration_ms / maxLat) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono-data text-xs text-muted-foreground">
                    {s.duration_ms.toFixed(2)}ms
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
