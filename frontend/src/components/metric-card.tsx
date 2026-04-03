import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function MetricCard({
  label,
  value,
  n,
}: {
  label: string;
  value: string;
  n: number | null;
}) {
  return (
    <Card>
      <CardHeader className="pb-1 pt-4">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent className="pb-4">
        <p className="text-xl font-semibold tabular-nums text-foreground">
          {n !== null ? n : value}
        </p>
        {n !== null && (
          <p className="text-xs text-muted-foreground">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}
