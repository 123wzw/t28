import { useEffect } from "react";
import { Globe, Server, Loader2 } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

const envIcons: Record<string, { gradient: string; glow: string }> = {
  dev: { gradient: "from-blue-500/20 to-cyan-500/20", glow: "rgba(59,130,246,0.3)" },
  test: { gradient: "from-amber-500/20 to-orange-500/20", glow: "rgba(245,158,11,0.3)" },
  prod: { gradient: "from-emerald-500/20 to-green-500/20", glow: "rgba(16,185,129,0.3)" },
};

export default function Environment() {
  const { environments, fetchEnvironments, switchEnvironment, currentEnvironment, openConfirmModal, loading } = useAppStore();

  useEffect(() => {
    fetchEnvironments();
  }, [fetchEnvironments]);

  const handleSwitch = (envName: string, envLabel: string) => {
    if (envName === currentEnvironment) return;
    openConfirmModal(
      "切换环境",
      `确认将当前环境切换为「${envLabel}」？切换前将对目标环境所有子图进行健康检查。`,
      async () => {
        await switchEnvironment(envName);
      }
    );
  };

  const envNameToKey = (name: string) => {
    if (name === "development") return "dev";
    if (name === "testing") return "test";
    if (name === "production") return "prod";
    return "dev";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
            环境切换
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            切换环境将动态更新 Gateway 路由，支持局部切换：子图不可用时标记为异常但不阻塞整体服务
          </p>
        </div>
        {currentEnvironment && (
          <div className="flex items-center gap-2 rounded-md border px-3 py-1.5" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
            <span className="text-xs font-medium" style={{ color: "var(--text-primary)" }}>当前: {currentEnvironment}</span>
          </div>
        )}
      </div>

      {loading && environments.length === 0 ? (
        <div className="py-20 text-center text-sm" style={{ color: "var(--text-secondary)" }}>加载中...</div>
      ) : (
        <div className="grid grid-cols-3 gap-6">
          {environments.map((env) => {
            const isActive = env.name === currentEnvironment;
            const isSwitching = loading && !isActive;
            const iconConfig = envIcons[envNameToKey(env.name)] || envIcons.dev;
            const subgraphCount = env.subgraphs?.length ?? 0;
            const isDisabled = loading || env.name === currentEnvironment;

            return (
              <div
                key={env.id}
                onClick={() => !isDisabled && handleSwitch(env.name, env.label)}
                className={cn(
                  "relative overflow-hidden rounded-lg border p-6 transition-all",
                  isActive && "pulse-glow",
                  isDisabled && !isActive && "opacity-60",
                  !isDisabled && "cursor-pointer hover:border-[var(--accent)]"
                )}
                style={{
                  backgroundColor: "var(--bg-card)",
                  borderColor: isActive ? "var(--accent)" : "var(--border)",
                }}
              >
                {isActive && (
                  <div
                    className="absolute inset-0 opacity-30"
                    style={{
                      background: `radial-gradient(circle at 50% 0%, ${iconConfig.glow}, transparent 70%)`,
                    }}
                  />
                )}
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: isActive ? "var(--accent)" : "var(--bg-secondary)",
                      }}
                    >
                      <Globe className="h-6 w-6" style={{ color: isActive ? "#fff" : "var(--text-secondary)" }} />
                    </div>
                    {isSwitching ? (
                      <Loader2 className="h-5 w-5 animate-spin" style={{ color: "var(--accent)" }} />
                    ) : isActive ? (
                      <span className="rounded-full px-2.5 py-0.5 text-xs font-medium text-white" style={{ backgroundColor: "var(--accent)" }}>
                        当前
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold" style={{ color: "var(--text-primary)" }}>{env.label}</h3>
                  <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>{env.name}</p>
                  <div className="mt-4 flex items-center gap-2" style={{ color: "var(--text-secondary)" }}>
                    <Server className="h-3.5 w-3.5" />
                    <span className="text-xs">{subgraphCount} 个子图</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
