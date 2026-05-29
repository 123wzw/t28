import { useEffect, useState, useMemo } from "react";
import { Search, Filter, ExternalLink } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import StatusBadge from "@/components/StatusBadge";

const statusOptions = [
  { value: "", label: "全部状态" },
  { value: "healthy", label: "健康" },
  { value: "warning", label: "警告" },
  { value: "error", label: "异常" },
  { value: "unregistered", label: "未注册" },
];

export default function Subgraphs() {
  const { subgraphs, fetchSubgraphs, openSchemaDrawer, currentEnvironment, loading } = useAppStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    if (currentEnvironment) {
      fetchSubgraphs(currentEnvironment);
    }
  }, [currentEnvironment, fetchSubgraphs]);

  const filtered = useMemo(() => {
    return subgraphs.filter((sg) => {
      const matchSearch = sg.name.toLowerCase().includes(search.toLowerCase());
      const matchStatus = !statusFilter || sg.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [subgraphs, search, statusFilter]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>子图管理</h1>

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "var(--text-secondary)" }} />
          <input
            type="text"
            placeholder="搜索子图名称..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border py-2 pl-9 pr-4 text-sm outline-none focus:ring-1"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)", color: "var(--text-primary)" }}
          />
        </div>
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: "var(--text-secondary)" }} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="appearance-none rounded-md border py-2 pl-9 pr-8 text-sm outline-none"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)", color: "var(--text-primary)" }}
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm" style={{ color: "var(--text-secondary)" }}>加载中...</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
          {subgraphs.length === 0 ? "当前环境暂无子图" : "没有匹配的子图"}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {filtered.map((sg) => (
            <div
              key={sg.id}
              className="card cursor-pointer transition-colors hover:border-[var(--accent)]"
              onClick={() => openSchemaDrawer(sg)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor:
                        sg.status === "healthy" || sg.status === "active" ? "var(--status-healthy)" :
                        sg.status === "warning" || sg.status === "registered" ? "var(--status-warning)" :
                        sg.status === "error" ? "var(--status-error)" : "var(--text-secondary)",
                    }}
                  />
                  <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{sg.name}</span>
                </div>
                <StatusBadge status={sg.status} />
              </div>
              <div className="mt-3 space-y-1.5">
                {sg.currentVersion && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs" style={{ color: "var(--text-secondary)" }}>版本</span>
                    <span className="rounded border px-1.5 py-0.5 font-mono text-xs" style={{ backgroundColor: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--accent)" }}>
                      {sg.currentVersion}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-3 w-3" style={{ color: "var(--text-secondary)" }} />
                  <span className="truncate text-xs" style={{ color: "var(--text-secondary)" }}>{sg.url}</span>
                </div>
              </div>
              {sg.lastUpdatedAt && (
                <div className="mt-3 text-xs" style={{ color: "var(--text-secondary)" }}>
                  更新于 {new Date(sg.lastUpdatedAt).toLocaleString("zh-CN")}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
