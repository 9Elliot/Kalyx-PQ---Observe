"use client";

import Link from "next/link";
import { ArrowRight, KeyRound, Lock, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useObservatory } from "@/contexts/observatory-context";

const enter = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25 },
};

export default function OverviewPage() {
  const { pq } = useObservatory();

  return (
    <div className="space-y-8">
      <motion.div {...enter}>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Overview
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
          Security Observatory
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Navigate using the sidebar to run the hybrid handshake, inspect wire
          bytes, and collect telemetry. Each area is isolated like a production
          security console.
        </p>
      </motion.div>

      <motion.section {...enter} transition={{ delay: 0.05, duration: 0.25 }}>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Mission
          </h3>
        </div>
        <Card className="border-primary/20 bg-gradient-to-br from-card to-card/80">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">
              Formal hybrid key establishment for long-lived confidentiality
            </CardTitle>
            <CardDescription className="text-base leading-relaxed">
              This observatory documents how{" "}
              <strong className="text-foreground">kalyxpq</strong> combines{" "}
              <strong className="text-foreground">X25519</strong> with{" "}
              <strong className="text-foreground">ML-KEM-768</strong> (via
              liboqs) so session material resists{" "}
              <em>harvest-now, decrypt-later</em> analysis. The FastAPI backend
              invokes the same PyPI package your services would install.
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.section>

      <motion.section {...enter} transition={{ delay: 0.1, duration: 0.25 }}>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Security posture
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-muted-foreground" />
                Classical (X25519 alone)
              </CardTitle>
              <CardDescription>
                Single cryptographic assumption. If the classical exchange falls
                to a future break, archived handshakes may be revisited.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card className="border-primary/25 bg-primary/[0.03]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <KeyRound className="h-4 w-4 text-primary" />
                Hybrid (Kalyx-PQ)
              </CardTitle>
              <CardDescription>
                HKDF over <strong>both</strong> X25519 and ML-KEM shared secrets.
                An attacker needs breaks on <strong>both</strong> paths to
                recover the session key.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </motion.section>

      <motion.section {...enter} transition={{ delay: 0.15, duration: 0.25 }}>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Threat model
        </h3>
        <div className="space-y-4">
          <Alert variant="warning">
            <AlertTitle>Harvest now · decrypt later</AlertTitle>
            <AlertDescription>
              Adversaries store ciphertext and classical handshake transcripts
              today. A retrospective break of classical ECDH could decrypt past
              sessions that never incorporated a PQ encapsulation.
            </AlertDescription>
          </Alert>
          <Alert variant="info">
            <AlertTitle>Kalyx dual-key mitigation</AlertTitle>
            <AlertDescription>
              ML-KEM encapsulation binds a second independent secret into the
              same HKDF transcript.{" "}
              <code className="text-xs">KalyxEngine(strict_pq=True)</code>{" "}
              rejects non-cryptographic PQ stand-ins—appropriate for regulated and
              enterprise deployments.
            </AlertDescription>
          </Alert>
        </div>
      </motion.section>

      <motion.section {...enter} transition={{ delay: 0.2, duration: 0.25 }}>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Next steps
        </h3>
        <div className="flex flex-col gap-3 sm:flex-row">
          {pq?.ok ? (
            <Button asChild>
              <Link href="/lab" className="gap-2">
                Open handshake lab
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <Button type="button" disabled>
              Open handshake lab
            </Button>
          )}
          <Button variant="secondary" asChild>
            <Link href="/telemetry">Open telemetry</Link>
          </Button>
        </div>
      </motion.section>
    </div>
  );
}
