import type { ReactNode } from "react";
import { ObservatoryProvider } from "@/contexts/observatory-context";
import { ObservatoryShell } from "@/components/observatory-shell";

export default function ObservatoryLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ObservatoryProvider>
      <ObservatoryShell>{children}</ObservatoryShell>
    </ObservatoryProvider>
  );
}
