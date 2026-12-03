import Link from "next/link";
import { AlertTriangle, CalendarDays, CalendarRange, CircleCheckBig, ListTodo, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatNumber } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

/** fn_dashboard_stats satırı */
export type DashboardStats = {
  total_items: number;
  open_items: number;
  done_items: number;
  overdue_items: number;
  due_today: number;
  due_this_week: number;
  completion_rate: number;
};

function StatCard({
  label,
  value,
  icon: Icon,
  href,
  danger = false,
  hint,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  danger?: boolean;
  hint?: string;
}) {
  const body = (
    <Card
      size="sm"
      className={cn(
        "h-full transition-colors",
        href && "hover:bg-muted/50",
        danger && "bg-red-50/60 ring-red-200/80 dark:bg-red-950/40 dark:ring-red-900",
      )}
    >
      <CardContent className="flex items-start justify-between gap-2">
        <div>
          <p className={cn("text-sm text-muted-foreground", danger && "text-red-700 dark:text-red-300")}>{label}</p>
          <p className={cn("mt-1 text-3xl font-semibold tabular-nums", danger && "text-red-600 dark:text-red-400")}>
            {value}
          </p>
          {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <Icon className={cn("size-5 text-muted-foreground", danger && "text-red-500")} />
      </CardContent>
    </Card>
  );
  return href ? (
    <Link href={href} className="block rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export function StatCards({ stats }: { stats: DashboardStats }) {
  const rate = Number(stats.completion_rate) || 0;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <StatCard label="Açık işler" value={stats.open_items} icon={ListTodo} hint={`toplam ${stats.total_items} kayıt`} />
      <StatCard label="Bugün" value={stats.due_today} icon={CalendarDays} href="/takvim" />
      <StatCard label="Bu hafta" value={stats.due_this_week} icon={CalendarRange} hint="önümüzdeki 7 gün" />
      <StatCard
        label="Gecikmiş"
        value={stats.overdue_items}
        icon={AlertTriangle}
        danger={stats.overdue_items > 0}
        href={stats.overdue_items > 0 ? "#gecikmis" : undefined}
      />
      <StatCard label="Tamamlanan" value={stats.done_items} icon={CircleCheckBig} />
      <Card size="sm" className="col-span-2 md:col-span-1">
        <CardContent className="flex h-full flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Tamamlanma oranı</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums">%{formatNumber(rate)}</p>
            </div>
            <TrendingUp className="size-5 text-muted-foreground" />
          </div>
          <Progress value={rate} aria-label="Tamamlanma oranı" />
        </CardContent>
      </Card>
    </div>
  );
}
