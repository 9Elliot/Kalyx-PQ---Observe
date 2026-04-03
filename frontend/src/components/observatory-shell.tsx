"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Binary,
  LayoutDashboard,
  Radio,
  Shield,
  Terminal,
} from "lucide-react";
import * as React from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { useObservatory } from "@/contexts/observatory-context";
import { cn } from "@/lib/utils";

const NAV = [
  {
    href: "/",
    label: "Overview",
    description: "Mission & threat model",
    icon: LayoutDashboard,
  },
  {
    href: "/lab",
    label: "Handshake lab",
    description: "Prepare · respond · finalize",
    icon: Binary,
  },
  {
    href: "/wire",
    label: "Wire & application",
    description: "KALX frame · @kalyx_safe",
    icon: Terminal,
  },
  {
    href: "/telemetry",
    label: "Telemetry",
    description: "Batch benchmarks",
    icon: Activity,
  },
] as const;

export function ObservatoryShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { pq, error, clearError } = useObservatory();

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-card/95 backdrop-blur md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background">
            <Shield className="h-4 w-4 text-primary" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Kalyx Observatory
            </p>
            <p className="truncate text-sm font-medium text-foreground">
              Security console
            </p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 p-3">
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col gap-0.5 rounded-md border border-transparent px-3 py-2.5 text-left transition-colors",
                  active
                    ? "border-border bg-primary/10 text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  {item.label}
                </span>
                <span className="pl-6 text-[11px] leading-snug text-muted-foreground">
                  {item.description}
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border p-3">
          <a
            className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"
            href="https://pypi.org/project/kalyxpq/"
            target="_blank"
            rel="noreferrer"
          >
            <Radio className="h-3.5 w-3.5" />
            kalyxpq on PyPI
          </a>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center gap-2 border-b border-border bg-background/95 px-3 backdrop-blur md:hidden">
        <Shield className="h-5 w-5 shrink-0 text-primary" />
        <span className="flex-1 truncate text-sm font-semibold">
          Kalyx Observatory
        </span>
        <ThemeToggle />
      </div>
      <div className="flex max-h-14 flex-1 gap-1 overflow-x-auto border-b border-border bg-card px-2 py-2 md:hidden">
        {NAV.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "shrink-0 rounded-md px-3 py-1.5 text-xs font-medium",
                active ? "bg-primary/15 text-foreground" : "text-muted-foreground"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="flex flex-1 flex-col md:pl-60">
        <header className="sticky top-0 z-20 hidden h-14 items-center justify-between gap-4 border-b border-border bg-background/95 px-6 backdrop-blur md:flex">
          <div>
            <h1 className="text-sm font-semibold text-foreground">
              Hybrid post-quantum session cryptography
            </h1>
            <p className="text-xs text-muted-foreground">
              X25519 + ML-KEM-768 · liboqs · FastAPI
            </p>
          </div>
          <div className="flex items-center gap-2">
            {pq && (
              <Badge variant={pq.ok ? "success" : "outline"}>
                {pq.ok
                  ? `PQ · ${pq.kem_algorithm ?? "ML-KEM"}`
                  : "PQ unavailable"}
              </Badge>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 px-4 pb-10 pt-32 md:px-8 md:pt-8">
          <div className="mx-auto max-w-4xl space-y-6">
            {pq && !pq.ok && (
              <Alert variant="warning">
                <Terminal className="h-4 w-4" />
                <AlertTitle>Post-quantum backend not ready</AlertTitle>
                <AlertDescription>
                  {pq.detail ??
                    "Start the FastAPI service with liboqs (e.g. Docker)."}
                  <code className="mt-2 block rounded border border-border bg-muted/50 px-2 py-1 text-xs">
                    uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
                  </code>
                </AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert variant="warning" className="relative">
                <AlertTitle>Request error</AlertTitle>
                <AlertDescription className="font-mono-data pr-8 text-xs">
                  {error}
                </AlertDescription>
                <button
                  type="button"
                  onClick={clearError}
                  className="absolute right-3 top-3 text-xs text-muted-foreground underline"
                >
                  Dismiss
                </button>
              </Alert>
            )}

            {children}
          </div>
        </main>

        <footer className="border-t border-border py-4 text-center text-xs text-muted-foreground">
          <p>
            Powered by{" "}
            <a
              className="text-primary underline-offset-4 hover:underline"
              href="https://pypi.org/project/kalyxpq/"
              target="_blank"
              rel="noreferrer"
            >
              kalyxpq
            </a>{" "}
            · Open Quantum Safe · FastAPI · Next.js
          </p>
        </footer>
      </div>
    </div>
  );
}
