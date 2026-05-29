import { useEffect, useState, useMemo } from "react";
import { GitCompareArrows, Clock } from "lucide-react";
import ReactDiffViewer, { DiffMethod } from "react-diff-viewer-continued";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

export default function History() {
  const {
    subgraphs, fetchSubgraphs, schemaVersions, fetchHistory,
    fetchCompare, currentEnvironment, loading
  } = useAppStore();

  const [selectedSubgraphId, setSelectedSubgraphId] = useState<string>("");
  const [selectedVersions, setSelectedVersions] = useState<string[]>([]);
  const [diffData, setDiffData] = useState<{ from: string; to: string } | null>(null);

  useEffect(() => {
    if (currentEnvironment) {
      fetchSubgraphs(currentEnvironment);
    }
  }, [currentEnvironment, fetchSubgraphs]);

  useEffect(() => {
    if (selectedSubgraphId) {
      fetchHistory(selectedSubgraphId);
      setSelectedVersions([]);
      setDiffData(null);
    }
  }, [selectedSubgraphId, fetchHistory]);

  const handleVersionToggle = async (versionId: string) => {
    let newSelected: string[];
    if (selectedVersions.includes(versionId)) {
      newSelected = selectedVersions.filter((v) => v !== versionId);
    } else if (selectedVersions.length < 2) {
      newSelected = [...selectedVersions, versionId];
    } else {
      newSelected = [selectedVersions[1], versionId];
    }
    setSelectedVersions(newSelected);

    if (newSelected.length === 2) {
      const result = await fetchCompare(newSelected[0], newSelected[1]);
      if (result) {
        setDiffData(result);
      }
    } else {
      setDiffData(null);
    }
  };

  const versionDotColor = (idx: number) => {
    if (idx === 0) return "var(--accent)";
    return "var(--status-healthy)";
  };

  const selectedFromVersion = useMemo(() => {
    if (selectedVersions.length < 1) return null;
    return schemaVersions.find((v) => v.id === selectedVersions[0]);
  }, [selectedVersions, schemaVersions]);

  const selectedToVersion = useMemo(() => {
    if (selectedVersions.length < 2) return null;
    return schemaVersions.find((v) => v.id === selectedVersions[1]);
  }, [selectedVersions, schemaVersions]);

  return (
    <div className="flex gap-6">
      <div className="w-56 shrink-0 space-y-1">
        <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-primary)" }}>子图列表</h2>
        {subgraphs.length === 0 ? (
          <div className="py-8 text-center text-xs" style={{ color: "var(--text-secondary)" }}>暂无子图</div>
        ) : (
          subgraphs.map((sg) => (
            <button
              key={sg.id}
              onClick={() => setSelectedSubgraphId(sg.id)}
              className="w-full rounded-md px-3 py-2 text-left text-sm transition-colors"
              style={{
                backgroundColor: selectedSubgraphId === sg.id ? "var(--accent)" : "transparent",
                color: selectedSubgraphId === sg.id ? "#fff" : "var(--text-secondary)",
              }}
            >
              {sg.name}
            </button>
          ))
        )}
      </div>

      <div className="flex-1 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>版本历史</h1>
          {selectedVersions.length === 2 && (
            <div className="flex items-center gap-2 rounded-md border px-3 py-1.5" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
              <GitCompareArrows className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              <span className="text-xs" style={{ color: "var(--text-primary)" }}>
                {selectedFromVersion?.version} → {selectedToVersion?.version}
              </span>
            </div>
          )}
        </div>

        {!selectedSubgraphId ? (
          <div className="py-20 text-center text-sm" style={{ color: "var(--text-secondary)" }}>请选择一个子图查看版本历史</div>
        ) : loading ? (
          <div className="py-20 text-center text-sm" style={{ color: "var(--text-secondary)" }}>加载中...</div>
        ) : schemaVersions.length === 0 ? (
          <div className="py-20 text-center text-sm" style={{ color: "var(--text-secondary)" }}>暂无版本记录</div>
        ) : (
          <>
            <div className="card">
              <div className="relative ml-4 space-y-0">
                {schemaVersions.map((version, idx) => (
                  <div key={version.id} className="relative flex items-start gap-4 pb-6">
                    <div className="relative flex flex-col items-center">
                      <div
                        className={cn(
                          "h-3 w-3 rounded-full border-2",
                          selectedVersions.includes(version.id) && "ring-2 ring-accent ring-offset-1"
                        )}
                        style={{
                          backgroundColor: versionDotColor(idx),
                          borderColor: versionDotColor(idx),
                        }}
                      />
                      {idx < schemaVersions.length - 1 && (
                        <div className="h-full w-0.5" style={{ backgroundColor: "var(--border)" }} />
                      )}
                    </div>
                    <div className="flex-1">
                      <button
                        onClick={() => handleVersionToggle(version.id)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-[#252938]"
                      >
                        <span className="font-mono text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                          {version.version}
                        </span>
                        <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                          {version.operator}
                        </span>
                      </button>
                      <div className="mt-0.5 flex items-center gap-1 px-2">
                        <Clock className="h-3 w-3" style={{ color: "var(--text-secondary)" }} />
                        <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                          {new Date(version.createdAt).toLocaleString("zh-CN")}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {diffData && (
              <div className="card">
                <h3 className="mb-3 text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Schema 差异对比</h3>
                <div className="overflow-x-auto rounded-md" style={{ backgroundColor: "var(--bg-secondary)" }}>
                  <ReactDiffViewer
                    oldValue={diffData.from}
                    newValue={diffData.to}
                    compareMethod={DiffMethod.WORDS}
                    splitView={true}
                    leftTitle={selectedFromVersion?.version || "旧版本"}
                    rightTitle={selectedToVersion?.version || "新版本"}
                    styles={{
                      variables: {
                        dark: {
                          diffViewerBackground: "var(--bg-secondary)",
                          diffViewerColor: "var(--text-primary)",
                          addedBackground: "rgba(16,185,129,0.12)",
                          addedColor: "#10B981",
                          removedBackground: "rgba(239,68,68,0.12)",
                          removedColor: "#EF4444",
                          wordAddedBackground: "rgba(16,185,129,0.25)",
                          wordRemovedBackground: "rgba(239,68,68,0.25)",
                          addedGutterBackground: "rgba(16,185,129,0.08)",
                          removedGutterBackground: "rgba(239,68,68,0.08)",
                          gutterBackground: "var(--bg-card)",
                          gutterBackgroundDark: "var(--bg-card)",
                          gutterColor: "var(--text-secondary)",
                          codeFoldGutterBackground: "var(--bg-card)",
                          codeFoldBackground: "var(--bg-secondary)",
                          emptyLineBackground: "var(--bg-card)",
                        },
                      },
                    }}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
