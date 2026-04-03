"use client";

import { motion } from "framer-motion";
import { Binary, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MetricCard } from "@/components/metric-card";
import { useObservatory } from "@/contexts/observatory-context";
import {
  snippetEngine,
  snippetFinalize,
  snippetRespond,
} from "@/lib/snippets";

const fade = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
};

export default function LabPage() {
  const {
    pq,
    prepare,
    loading,
    labTab,
    setLabTab,
    runPrepare,
    runRespond,
    runFinalize,
    serverResult,
  } = useObservatory();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Handshake laboratory
        </p>
        <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Binary className="h-7 w-7 text-primary" />
          Protocol phases
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Three API phases mirror production integration with{" "}
          <code className="text-xs">HTTPHandshakeTransport</code>. Execute in
          order; state is preserved when you open other console pages.
        </p>
      </div>

      <Tabs value={labTab} onValueChange={setLabTab} className="w-full">
        <TabsList className="grid w-full max-w-2xl grid-cols-3">
          <TabsTrigger value="prepare">① Prepare</TabsTrigger>
          <TabsTrigger value="respond">② Respond</TabsTrigger>
          <TabsTrigger value="finalize">③ Finalize</TabsTrigger>
        </TabsList>

        <TabsContent value="prepare" className="outline-none">
          <motion.div key="prepare" {...fade}>
            <Card className="mt-2">
              <CardHeader>
                <CardTitle className="text-base">client_prepare</CardTitle>
                <CardDescription>
                  Generate ephemeral X25519 and ML-KEM-768 keypairs.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-4 text-xs leading-relaxed">
                  <code>{snippetEngine}</code>
                </pre>
                <Button
                  type="button"
                  onClick={runPrepare}
                  disabled={loading !== null || !pq?.ok}
                >
                  {loading === "prepare" ? "Running…" : "Execute prepare"}
                </Button>
                {prepare && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <MetricCard
                      label="X25519 pubkey"
                      value="bytes"
                      n={
                        atob(
                          prepare.artifacts.client_classical_public_key_b64
                        ).length
                      }
                    />
                    <MetricCard
                      label="ML-KEM pubkey"
                      value="bytes"
                      n={
                        atob(prepare.artifacts.client_pq_public_key_b64).length
                      }
                    />
                    <MetricCard
                      label="KEM"
                      value={prepare.kem_algorithm}
                      n={null}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="respond" className="outline-none">
          <motion.div key="respond" {...fade}>
            <Card className="mt-2">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Server className="h-4 w-4" />
                  server_respond
                </CardTitle>
                <CardDescription>
                  Server encapsulates against the client PQ key and completes the
                  classical leg.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-4 text-xs">
                  <code>{snippetRespond}</code>
                </pre>
                <Button
                  type="button"
                  onClick={runRespond}
                  disabled={loading !== null || !prepare || !pq?.ok}
                >
                  {loading === "respond" ? "Running…" : "Execute respond"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        <TabsContent value="finalize" className="outline-none">
          <motion.div key="finalize" {...fade}>
            <Card className="mt-2">
              <CardHeader>
                <CardTitle className="text-base">client_finalize</CardTitle>
                <CardDescription>
                  Derive the 32-byte hybrid session key and seal a probe payload.
                  On success you are routed to{" "}
                  <strong>Wire &amp; application</strong> to inspect keys and
                  on-the-wire framing.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <pre className="overflow-x-auto rounded-md border border-border bg-muted/40 p-4 text-xs">
                  <code>{snippetFinalize}</code>
                </pre>
                <Button
                  type="button"
                  onClick={runFinalize}
                  disabled={
                    loading !== null ||
                    !prepare ||
                    !serverResult ||
                    !pq?.ok
                  }
                >
                  {loading === "finalize" ? "Running…" : "Execute finalize"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
