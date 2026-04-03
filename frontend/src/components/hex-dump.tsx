"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const MAGIC_LEN = 4;

export function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function HexDump({
  data,
  magicOffset,
}: {
  data: Uint8Array;
  magicOffset: number;
}) {
  const perLine = 16;
  const lines: ReactNode[] = [];
  for (let off = 0; off < data.length; off += perLine) {
    const slice = data.slice(off, off + perLine);
    const hex: ReactNode[] = [];
    for (let i = 0; i < slice.length; i++) {
      const abs = off + i;
      const byte = slice[i];
      const hl = abs >= magicOffset && abs < magicOffset + MAGIC_LEN;
      hex.push(
        <span
          key={abs}
          className={cn(
            "font-mono-data text-[11px]",
            hl
              ? "rounded bg-emerald-500/25 px-0.5 font-semibold text-emerald-600 dark:text-emerald-400"
              : "text-muted-foreground"
          )}
        >
          {byte!.toString(16).toUpperCase().padStart(2, "0")}
        </span>
      );
      if (i < slice.length - 1) hex.push(<span key={`s${abs}`}> </span>);
    }
    lines.push(
      <div key={off} className="flex gap-2 font-mono-data text-[11px]">
        <span className="w-10 shrink-0 text-muted-foreground/70">
          {off.toString(16).toUpperCase().padStart(4, "0")}
        </span>
        <div className="flex flex-wrap gap-x-1">{hex}</div>
      </div>
    );
  }
  return (
    <div className="max-h-72 overflow-auto rounded-md border border-border bg-card/80 p-3">
      {lines}
    </div>
  );
}
