import { useState, useMemo, useEffect } from "react";
import { GitCompare, ChevronDown, ChevronRight, Plus, Minus, Edit, ArrowRightLeft } from "lucide-react";
import { useAppStore, type TypeDiff, type FieldDiff } from "@/store/appStore";
import { cn } from "@/lib/utils";

interface TreeNodeProps<T> {
  data: T;
  level: number;
  renderNode: (item: T, level: number, expanded: boolean, onToggle: () => void) => React.ReactNode;
  getChildren?: (item: T) => any[];
  defaultExpanded?: boolean;
}

function TreeNode<T>({ data, level, renderNode, getChildren, defaultExpanded = false }: TreeNodeProps<T>) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const children = getChildren ? getChildren(data) : [];
  const hasChildren = children.length > 0;

  return (
    <div>
      {renderNode(data, level, expanded && hasChildren, () => hasChildren && setExpanded(!expanded))}
      {expanded && hasChildren && (
        <div className="ml-4 border-l" style={{ borderColor: "var(--border)" }}>
          {children.map((child: any, idx: number) => (
            <TreeNode
              key={idx}
              data={child}
              level={level + 1}
              renderNode={renderNode}
              getChildren={getChildren}
              defaultExpanded={level < 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

const changeColors: Record<string, string> = {
  added: "var(--status-healthy)",
  removed: "var(--status-error)",
  modified: "var(--status-warning)",
  unchanged: "var(--text-secondary)",
};

const changeIcons: Record<string, React.ReactNode> = {
  added: <Plus className="h-3.5 w-3.5" />,
  removed: <Minus className="h-3.5 w-3.5" />,
  modified: <Edit className="h-3.5 w-3.5" />,
  unchanged: null,
};

function formatKind(kind?: string): string {
  if (!kind) return "";
  const map: Record<string, string> = {
    OBJECT: "Type",
    INPUT_OBJECT: "Input",
    INTERFACE: "Interface",
    ENUM: "Enum",
    UNION: "Union",
    SCALAR: "Scalar",
  };
  return map[kind] || kind;
}

function TypeChangeBadge({ type }: { type: string }) {
  if (type === "unchanged") return null;
  const labels: Record<string, string> = { added: "新增", removed: "删除", modified: "修改" };
  return (
    <span
      className="ml-2 rounded px-1.5 py-0.5 text-[10px] font-medium text-white"
      style={{ backgroundColor: changeColors[type] }}
    >
      {labels[type]}
    </span>
  );
}

export default function SchemaDiff() {
  const { environments, schemaDiff, loading, fetchEnvironments, fetchSchemaDiff } = useAppStore();
  const [sourceEnv, setSourceEnv] = useState<string>("");
  const [targetEnv, setTargetEnv] = useState<string>("");
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    fetchEnvironments();
  }, [fetchEnvironments]);

  useEffect(() => {
    if (environments.length >= 2 && !sourceEnv && !targetEnv) {
      setSourceEnv(environments[0].name);
      setTargetEnv(environments[1].name);
    }
  }, [environments, sourceEnv, targetEnv]);

  const handleCompare = () => {
    if (sourceEnv && targetEnv && sourceEnv !== targetEnv) {
      fetchSchemaDiff(sourceEnv, targetEnv);
    }
  };

  const filteredTypeDiffs = useMemo(() => {
    if (!schemaDiff) return [];
    if (filter === "all") return schemaDiff.typeDiffs;
    return schemaDiff.typeDiffs.filter((t) => t.changeType === filter);
  }, [schemaDiff, filter]);

  const getEnvLabel = (name: string) => {
    return environments.find((e) => e.name === name)?.label || name;
  };

  const getTypeChildren = (type: TypeDiff) => {
    return [
      ...type.fieldDiffs.filter((f) => f.changeType !== "unchanged").map((f) => ({ kind: "field", data: f })),
      ...type.valueDiffs.map((v) => ({ kind: "value", data: v })),
      ...type.memberTypeDiffs.map((m) => ({ kind: "member", data: m })),
    ];
  };

  const renderNode = (item: any, level: number, expanded: boolean, onToggle: () => void) => {
    if (level === 0) {
      const type = item as TypeDiff;
      return (
        <div
          onClick={onToggle}
          className="flex cursor-pointer items-center py-2 hover:opacity-80"
        >
          {type.fieldDiffs.filter((f) => f.changeType !== "unchanged").length + type.valueDiffs.length + type.memberTypeDiffs.length > 0 ? (
            expanded ? (
              <ChevronDown className="mr-1 h-4 w-4" style={{ color: "var(--text-secondary)" }} />
            ) : (
              <ChevronRight className="mr-1 h-4 w-4" style={{ color: "var(--text-secondary)" }} />
            )
          ) : (
            <span className="mr-1 w-5" />
          )}
          <span
            className="flex h-5 w-5 items-center justify-center rounded"
            style={{ color: changeColors[type.changeType] }}
          >
            {changeIcons[type.changeType]}
          </span>
          <span className="font-mono text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            {type.typeName}
          </span>
          {(type.sourceKind || type.targetKind) && (
            <span
              className="ml-2 rounded bg-[#252938] px-1.5 py-0.5 text-[10px]"
              style={{ color: "var(--text-secondary)" }}
            >
              {formatKind(type.targetKind || type.sourceKind)}
            </span>
          )}
          <TypeChangeBadge type={type.changeType} />
        </div>
      );
    }

    if (item.kind === "field") {
      const field = item.data as FieldDiff;
      const hasArgs = field.argDiffs.some((a) => a.changeType !== "unchanged");
      return (
        <div className="flex items-center py-1.5">
          {hasArgs ? (
            expanded ? (
              <ChevronDown className="mr-1 h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
            ) : (
              <ChevronRight className="mr-1 h-3.5 w-3.5" style={{ color: "var(--text-secondary)" }} />
            )
          ) : (
            <span className="mr-1 w-4.5" />
          )}
          <span
            className="flex h-4 w-4 items-center justify-center"
            style={{ color: changeColors[field.changeType] }}
          >
            {changeIcons[field.changeType]}
          </span>
          <span className="font-mono text-sm" style={{ color: "var(--text-primary)" }}>
            {field.fieldName}
          </span>
          <span className="ml-2 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
            : {field.targetType || field.sourceType}
          </span>
          {field.changeType === "modified" && field.sourceType !== field.targetType && (
            <>
              <span className="ml-2 text-xs" style={{ color: "var(--text-secondary)" }}>
                →
              </span>
              <span className="ml-1 font-mono text-xs" style={{ color: "var(--status-healthy)" }}>
                {field.targetType}
              </span>
            </>
          )}
          <TypeChangeBadge type={field.changeType} />
        </div>
      );
    }

    if (item.kind === "value") {
      const value = item.data as { value: string; changeType: string };
      return (
        <div className="flex items-center py-1.5 pl-6">
          <span className="w-4" />
          <span
            className="flex h-4 w-4 items-center justify-center"
            style={{ color: changeColors[value.changeType] }}
          >
            {changeIcons[value.changeType]}
          </span>
          <span className="font-mono text-sm" style={{ color: "var(--text-primary)" }}>
            {value.value}
          </span>
          <TypeChangeBadge type={value.changeType} />
        </div>
      );
    }

    if (item.kind === "member") {
      const member = item.data as { memberType: string; changeType: string };
      return (
        <div className="flex items-center py-1.5 pl-6">
          <span className="w-4" />
          <span
            className="flex h-4 w-4 items-center justify-center"
            style={{ color: changeColors[member.changeType] }}
          >
            {changeIcons[member.changeType]}
          </span>
          <span className="font-mono text-sm" style={{ color: "var(--text-primary)" }}>
            {member.memberType}
          </span>
          <TypeChangeBadge type={member.changeType} />
        </div>
      );
    }

    if (item.kind === "arg") {
      const arg = item.data as { argName: string; changeType: string; sourceType?: string; targetType?: string };
      return (
        <div className="flex items-center py-1 pl-10">
          <span className="w-4" />
          <span
            className="flex h-3.5 w-3.5 items-center justify-center"
            style={{ color: changeColors[arg.changeType] }}
          >
            {changeIcons[arg.changeType]}
          </span>
          <span className="font-mono text-xs" style={{ color: "var(--text-primary)" }}>
            {arg.argName}
          </span>
          <span className="ml-1 font-mono text-xs" style={{ color: "var(--text-secondary)" }}>
            : {arg.targetType || arg.sourceType}
          </span>
          <TypeChangeBadge type={arg.changeType} />
        </div>
      );
    }

    return null;
  };

  const source = environments.find((e) => e.name === sourceEnv);
  const target = environments.find((e) => e.name === targetEnv);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
            Schema Diff
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            对比两个环境下的 GraphQL Schema 差异，精确到字段、参数级别
          </p>
        </div>
      </div>

      <div className="rounded-lg border p-4" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              源环境
            </label>
            <select
              value={sourceEnv}
              onChange={(e) => setSourceEnv(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
            >
              {environments.map((env) => (
                <option key={env.id} value={env.name}>
                  {env.label} ({env.name})
                </option>
              ))}
            </select>
          </div>

          <div className="flex h-10 items-center px-2">
            <ArrowRightLeft className="h-5 w-5" style={{ color: "var(--text-secondary)" }} />
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              目标环境
            </label>
            <select
              value={targetEnv}
              onChange={(e) => setTargetEnv(e.target.value)}
              className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
              style={{ backgroundColor: "var(--bg-secondary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
            >
              {environments.map((env) => (
                <option key={env.id} value={env.name}>
                  {env.label} ({env.name})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleCompare}
            disabled={loading || !sourceEnv || !targetEnv || sourceEnv === targetEnv}
            className="flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-white transition-opacity disabled:opacity-50"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <GitCompare className="h-4 w-4" />
            对比 Schema
          </button>
        </div>

        {sourceEnv === targetEnv && sourceEnv && (
          <p className="mt-2 text-xs" style={{ color: "var(--status-error)" }}>
            源环境和目标环境必须不同
          </p>
        )}
      </div>

      {schemaDiff && (
        <>
          <div className="grid grid-cols-7 gap-4">
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>类型新增</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--status-healthy)" }}>
                +{schemaDiff.summary.typesAdded}
              </div>
            </div>
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>类型删除</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--status-error)" }}>
                -{schemaDiff.summary.typesRemoved}
              </div>
            </div>
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>类型修改</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--status-warning)" }}>
                ~{schemaDiff.summary.typesModified}
              </div>
            </div>
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>字段新增</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--status-healthy)" }}>
                +{schemaDiff.summary.fieldsAdded}
              </div>
            </div>
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>字段删除</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--status-error)" }}>
                -{schemaDiff.summary.fieldsRemoved}
              </div>
            </div>
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>字段修改</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--status-warning)" }}>
                ~{schemaDiff.summary.fieldsModified}
              </div>
            </div>
            <div
              className="rounded-lg border p-4"
              style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
            >
              <div className="text-xs" style={{ color: "var(--text-secondary)" }}>无变更</div>
              <div className="mt-1 text-2xl font-semibold" style={{ color: "var(--text-secondary)" }}>
                {schemaDiff.summary.typesUnchanged}
              </div>
            </div>
          </div>

          {schemaDiff.warning && (
            <div
              className="rounded-lg border p-3"
              style={{
                backgroundColor: "var(--bg-card)",
                borderColor: "var(--status-warning)",
                color: "var(--status-warning)",
              }}
            >
              ⚠️ {schemaDiff.warning}
            </div>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
              差异详情 ({getEnvLabel(schemaDiff.sourceEnvironment)} → {getEnvLabel(schemaDiff.targetEnvironment)})
            </h2>
            <div className="flex items-center gap-2">
              {(["all", "added", "removed", "modified"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    filter === f
                      ? "text-white"
                      : "hover:bg-[#252938]"
                  )}
                  style={{
                    backgroundColor: filter === f ? "var(--accent)" : "transparent",
                    color: filter === f ? "#fff" : "var(--text-secondary)",
                  }}
                >
                  {f === "all" ? "全部" : f === "added" ? "新增" : f === "removed" ? "删除" : "修改"}
                </button>
              ))}
            </div>
          </div>

          <div
            className="rounded-lg border p-4"
            style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
          >
            {filteredTypeDiffs.length === 0 ? (
              <div className="py-12 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
                {filter === "all" ? "两个环境的 Schema 完全一致，没有差异" : `当前筛选条件下没有${filter === "added" ? "新增" : filter === "removed" ? "删除" : "修改"}的类型`}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredTypeDiffs.map((typeDiff) => (
                  <TreeNode
                    key={typeDiff.typeName}
                    data={typeDiff}
                    level={0}
                    renderNode={renderNode}
                    getChildren={getTypeChildren}
                    defaultExpanded={false}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {!schemaDiff && !loading && (
        <div
          className="rounded-lg border p-12 text-center"
          style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
        >
          <GitCompare className="mx-auto h-12 w-12" style={{ color: "var(--text-secondary)" }} />
          <p className="mt-3 text-sm" style={{ color: "var(--text-secondary)" }}>
            选择两个环境并点击「对比 Schema」开始差异分析
          </p>
        </div>
      )}

      {loading && (
        <div
          className="rounded-lg border p-12 text-center"
          style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}
        >
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
          <p className="mt-3 text-sm" style={{ color: "var(--text-secondary)" }}>
            正在分析 Schema 差异...
          </p>
        </div>
      )}
    </div>
  );
}
