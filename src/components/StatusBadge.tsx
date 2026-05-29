import { cn } from "@/lib/utils";

type Status = "healthy" | "warning" | "error" | "unregistered";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusConfig: Record<string, { label: string; color: string; dotColor: string }> = {
  healthy: { label: "健康", color: "text-[var(--status-healthy)]", dotColor: "bg-[var(--status-healthy)]" },
  active: { label: "健康", color: "text-[var(--status-healthy)]", dotColor: "bg-[var(--status-healthy)]" },
  warning: { label: "警告", color: "text-[var(--status-warning)]", dotColor: "bg-[var(--status-warning)]" },
  registered: { label: "已注册", color: "text-[var(--status-warning)]", dotColor: "bg-[var(--status-warning)]" },
  error: { label: "异常", color: "text-[var(--status-error)]", dotColor: "bg-[var(--status-error)]" },
  unregistered: { label: "未注册", color: "text-[var(--text-secondary)]", dotColor: "bg-[var(--text-secondary)]" },
};

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status as Status] || statusConfig.unregistered;

  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", config.color, className)}>
      <span className={cn("h-2 w-2 rounded-full", config.dotColor)} />
      {config.label}
    </span>
  );
}
