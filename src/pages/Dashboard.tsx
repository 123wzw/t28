import { useEffect } from "react";
import { Box, CheckCircle, AlertTriangle, XCircle, Globe } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

const statCards = [
  { key: "total", label: "子图总数", icon: Box, color: "var(--accent)", bg: "rgba(59,130,246,0.12)" },
  { key: "healthy", label: "健康", icon: CheckCircle, color: "var(--status-healthy)", bg: "rgba(16,185,129,0.12)" },
  { key: "warning", label: "警告", icon: AlertTriangle, color: "var(--status-warning)", bg: "rgba(245,158,11,0.12)" },
  { key: "error", label: "异常", icon: XCircle, color: "var(--status-error)", bg: "rgba(239,68,68,0.12)" },
] as const;

const changeTypeColors: Record<string, string> = {
  ADDITION: "var(--status-healthy)",
  MODIFICATION: "var(--status-warning)",
  REMOVAL: "var(--status-error)",
};

export default function Dashboard() {
  const { dashboard, fetchDashboard, currentEnvironment, loading } = useAppStore();

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const stats = dashboard || { total: 0, healthy: 0, warning: 0, error: 0 };
  const recentChanges = dashboard?.recentChanges || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>仪表盘</h1>
        {currentEnvironment && (
          <div className="flex items-center gap-2 rounded-md border px-3 py-1.5" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
            <Globe className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
            <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>{currentEnvironment}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div key={card.key} className="card flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg" style={{ backgroundColor: card.bg }}>
              <card.icon className="h-5 w-5" style={{ color: card.color }} />
            </div>
            <div>
              <div className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
                {loading ? "-" : stats[card.key]}
              </div>
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>{card.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="mb-4 text-sm font-semibold" style={{ color: "var(--text-primary)" }}>最近变更</h2>
        {recentChanges.length === 0 ? (
          <div className="py-8 text-center text-sm" style={{ color: "var(--text-secondary)" }}>暂无变更记录</div>
        ) : (
          <div className="space-y-2">
            {recentChanges.map((change) => (
              <div
                key={change.id}
                className="flex items-center gap-3 rounded-md border-l-4 px-4 py-3"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderLeftColor: changeTypeColors[change.changeType] || "var(--border)",
                }}
              >
                <div className="flex-1">
                  <div className="text-sm" style={{ color: "var(--text-primary)" }}>
                    {change.summary || change.changeType}
                  </div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {change.previousVersion && `从 ${change.previousVersion} 变更`} · {new Date(change.createdAt).toLocaleString("zh-CN")}
                  </div>
                </div>
                <span
                  className={cn(
                    "rounded px-2 py-0.5 text-xs font-medium",
                  )}
                  style={{
                    backgroundColor: changeTypeColors[change.changeType] ? `${changeTypeColors[change.changeType]}20` : "transparent",
                    color: changeTypeColors[change.changeType] || "var(--text-secondary)",
                  }}
                >
                  {change.changeType}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
