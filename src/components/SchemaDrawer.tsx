import { useEffect, useState } from "react";
import { X, RefreshCw } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

export default function SchemaDrawer() {
  const { schemaDrawerOpen, selectedSubgraph, closeSchemaDrawer, fetchSubgraphDetail, refreshSubgraph } = useAppStore();
  const [sdl, setSdl] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (schemaDrawerOpen && selectedSubgraph) {
      setLoading(true);
      fetchSubgraphDetail(selectedSubgraph.id).then((detail) => {
        if (detail) {
          setSdl((detail as any).schemaSdl || "暂无 Schema 数据");
        } else {
          setSdl("暂无 Schema 数据");
        }
        setLoading(false);
      });
    } else {
      setSdl("");
    }
  }, [schemaDrawerOpen, selectedSubgraph]);

  const handleRefresh = async () => {
    if (!selectedSubgraph) return;
    setLoading(true);
    await refreshSubgraph(selectedSubgraph.id);
    const detail = await fetchSubgraphDetail(selectedSubgraph.id);
    if (detail) {
      setSdl((detail as any).schemaSdl || "暂无 Schema 数据");
    }
    setLoading(false);
  };

  return (
    <div
      className={cn(
        "fixed inset-y-0 right-0 z-50 w-[520px] transform border-l transition-transform duration-300",
        schemaDrawerOpen ? "translate-x-0" : "translate-x-full"
      )}
      style={{ backgroundColor: "var(--bg-secondary)", borderColor: "var(--border)" }}
    >
      <div className="flex h-14 items-center justify-between border-b px-5" style={{ borderColor: "var(--border)" }}>
        <div>
          <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Schema SDL</h3>
          {selectedSubgraph && (
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>{selectedSubgraph.name}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            className="rounded-md p-1.5 transition-colors hover:bg-[#252938]"
            style={{ color: "var(--text-secondary)" }}
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </button>
          <button
            onClick={closeSchemaDrawer}
            className="rounded-md p-1.5 transition-colors hover:bg-[#252938]"
            style={{ color: "var(--text-secondary)" }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="h-[calc(100vh-3.5rem)] overflow-y-auto p-5">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw className="h-6 w-6 animate-spin" style={{ color: "var(--accent)" }} />
          </div>
        ) : (
          <pre className="whitespace-pre-wrap rounded-lg border p-4 text-xs leading-relaxed font-mono" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)", color: "var(--text-primary)" }}>
            {sdl}
          </pre>
        )}
      </div>
    </div>
  );
}
