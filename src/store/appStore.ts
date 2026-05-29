import { create } from "zustand";
import client from "@/api/client";

export interface Subgraph {
  id: string;
  name: string;
  environmentId: string;
  url: string;
  status: string;
  currentVersion: string | null;
  lastUpdatedAt: string | null;
  createdAt: string;
}

export interface Environment {
  id: string;
  name: string;
  label: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  subgraphs?: Subgraph[];
}

export interface SchemaVersion {
  id: string;
  subgraphConfigId: string;
  version: string;
  schemaSdl: string;
  checksum: string;
  operator: string;
  createdAt: string;
}

export interface ChangeRecord {
  id: string;
  schemaVersionId: string;
  changeType: string;
  summary: string | null;
  previousVersion: string | null;
  createdAt: string;
}

export interface DashboardData {
  total: number;
  healthy: number;
  warning: number;
  error: number;
  activeEnvironment: { name: string; label: string } | null;
  recentChanges: ChangeRecord[];
}

export interface TypeDiff {
  typeName: string;
  changeType: "added" | "removed" | "modified" | "unchanged";
  sourceKind?: string;
  targetKind?: string;
  fieldDiffs: FieldDiff[];
  valueDiffs: ValueDiff[];
  memberTypeDiffs: MemberTypeDiff[];
  directiveDiffs: DirectiveDiff[];
}

export interface FieldDiff {
  fieldName: string;
  changeType: "added" | "removed" | "modified" | "unchanged";
  sourceType?: string;
  targetType?: string;
  argDiffs: ArgDiff[];
  directiveDiffs: DirectiveDiff[];
}

export interface ArgDiff {
  argName: string;
  changeType: "added" | "removed" | "modified" | "unchanged";
  sourceType?: string;
  targetType?: string;
  sourceDefault?: string;
  targetDefault?: string;
}

export interface ValueDiff {
  value: string;
  changeType: "added" | "removed";
}

export interface MemberTypeDiff {
  memberType: string;
  changeType: "added" | "removed";
}

export interface DirectiveDiff {
  directive: string;
  changeType: "added" | "removed";
}

export interface SchemaDiffResult {
  sourceEnvironment: string;
  targetEnvironment: string;
  typeDiffs: TypeDiff[];
  totalTypes?: number;
  warning?: string;
  summary: {
    typesAdded: number;
    typesRemoved: number;
    typesModified: number;
    typesUnchanged: number;
    fieldsAdded: number;
    fieldsRemoved: number;
    fieldsModified: number;
  };
}

interface AppState {
  currentEnvironment: string | null;
  environments: Environment[];
  subgraphs: Subgraph[];
  dashboard: DashboardData | null;
  schemaVersions: SchemaVersion[];
  schemaDiff: SchemaDiffResult | null;
  selectedSubgraph: Subgraph | null;
  schemaDrawerOpen: boolean;
  confirmModal: {
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  };
  loading: boolean;
  error: string | null;

  setCurrentEnvironment: (env: string | null) => void;
  fetchDashboard: () => Promise<void>;
  fetchEnvironments: () => Promise<void>;
  switchEnvironment: (target: string) => Promise<void>;
  fetchSubgraphs: (environment?: string) => Promise<void>;
  fetchSubgraphDetail: (id: string) => Promise<Subgraph | null>;
  refreshSubgraph: (id: string) => Promise<void>;
  fetchHistory: (subgraphId: string, limit?: number) => Promise<void>;
  fetchCompare: (fromId: string, toId: string) => Promise<{ from: string; to: string } | null>;
  fetchSchemaDiff: (source: string, target: string) => Promise<void>;
  setSelectedSubgraph: (subgraph: Subgraph | null) => void;
  openSchemaDrawer: (subgraph: Subgraph) => void;
  closeSchemaDrawer: () => void;
  openConfirmModal: (title: string, message: string, onConfirm: () => void) => void;
  closeConfirmModal: () => void;
  clearError: () => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  currentEnvironment: null,
  environments: [],
  subgraphs: [],
  dashboard: null,
  schemaVersions: [],
  schemaDiff: null,
  selectedSubgraph: null,
  schemaDrawerOpen: false,
  confirmModal: {
    open: false,
    title: "",
    message: "",
    onConfirm: () => {},
  },
  loading: false,
  error: null,

  setCurrentEnvironment: (env) => set({ currentEnvironment: env }),

  fetchDashboard: async () => {
    set({ loading: true, error: null });
    try {
      const res = await client.get("/dashboard");
      const data = res.data.data;
      const statusMap: Record<string, number> = {};
      data.subgraphsByStatus.forEach((s: any) => {
        statusMap[s.status] = s._count.status;
      });
      const total = data.subgraphCount;
      const healthy = statusMap["active"] || statusMap["healthy"] || 0;
      const warning = statusMap["warning"] || statusMap["registered"] || 0;
      const error = statusMap["error"] || 0;
      const dashboard: DashboardData = {
        total,
        healthy,
        warning,
        error,
        activeEnvironment: data.activeEnvironment,
        recentChanges: data.recentChanges,
      };
      set({ dashboard, loading: false });
      if (data.activeEnvironment) {
        set({ currentEnvironment: data.activeEnvironment.name });
      }
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchEnvironments: async () => {
    set({ loading: true, error: null });
    try {
      const res = await client.get("/environments");
      const envs = res.data.data.map((env: any) => ({
        ...env,
        subgraphs: new Array(env._count?.subgraphs || 0),
      }));
      set({ environments: envs, loading: false });
      const active = envs.find((env: Environment) => env.active);
      if (active) {
        set({ currentEnvironment: active.name });
      }
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  switchEnvironment: async (target) => {
    set({ loading: true, error: null, subgraphs: [], dashboard: null });
    try {
      const switchRes = await client.post("/environments/switch", { target });
      const switchData = switchRes.data.data;

      if (!switchRes.data.success) {
        set({
          loading: false,
          error: switchData.message || "环境切换失败",
        });
        return;
      }

      const envRes = await client.get("/environments");
      const envs = envRes.data.data.map((env: any) => ({
        ...env,
        subgraphs: new Array(env._count?.subgraphs || 0),
      }));
      const activeEnv = envs.find((env: Environment) => env.active);
      const newCurrentEnv = activeEnv?.name || target;

      set({
        environments: envs,
        currentEnvironment: newCurrentEnv,
      });

      await get().fetchSubgraphs(newCurrentEnv);
      await get().fetchDashboard();

      const warnings: string[] = switchData.warnings || [];
      if (switchData.partialSwitch && warnings.length > 0) {
        set({
          loading: false,
          error: `环境已切换，但有 ${switchData.failedCount} 个子服务不可用: ${warnings.join("; ")}`,
        });
      } else {
        set({ loading: false });
      }
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchSubgraphs: async (environment) => {
    const env = environment || get().currentEnvironment;
    if (!env) return;
    set({ loading: true, error: null });
    try {
      const res = await client.get("/subgraphs", { params: { environment: env } });
      set({ subgraphs: res.data.data, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchSubgraphDetail: async (id) => {
    try {
      const res = await client.get(`/subgraphs/${id}`);
      return res.data.data;
    } catch (e: any) {
      set({ error: e.message });
      return null;
    }
  },

  refreshSubgraph: async (id) => {
    try {
      await client.post(`/subgraphs/${id}/refresh`);
      const env = get().currentEnvironment;
      if (env) {
        await get().fetchSubgraphs(env);
      }
    } catch (e: any) {
      set({ error: e.message });
    }
  },

  fetchHistory: async (subgraphId, limit = 20) => {
    set({ loading: true, error: null });
    try {
      const res = await client.get("/history", { params: { subgraphId, limit } });
      set({ schemaVersions: res.data.data, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  fetchCompare: async (fromId, toId) => {
    try {
      const res = await client.get("/history/compare", { params: { from: fromId, to: toId } });
      const data = res.data.data;
      return { from: data.from.schemaSdl, to: data.to.schemaSdl };
    } catch (e: any) {
      set({ error: e.message });
      return null;
    }
  },

  fetchSchemaDiff: async (source, target) => {
    set({ loading: true, error: null, schemaDiff: null });
    try {
      const res = await client.get("/diff/compare", { params: { source, target } });
      set({ schemaDiff: res.data.data, loading: false });
    } catch (e: any) {
      set({ error: e.message, loading: false });
    }
  },

  setSelectedSubgraph: (subgraph) => set({ selectedSubgraph: subgraph }),

  openSchemaDrawer: (subgraph) =>
    set({ selectedSubgraph: subgraph, schemaDrawerOpen: true }),

  closeSchemaDrawer: () =>
    set({ schemaDrawerOpen: false, selectedSubgraph: null }),

  openConfirmModal: (title, message, onConfirm) =>
    set({ confirmModal: { open: true, title, message, onConfirm } }),

  closeConfirmModal: () =>
    set({ confirmModal: { open: false, title: "", message: "", onConfirm: () => {} } }),

  clearError: () => set({ error: null }),
}));
