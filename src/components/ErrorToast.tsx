import { AlertCircle, X, CheckCircle } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { cn } from "@/lib/utils";

export default function ErrorToast() {
  const { error, clearError } = useAppStore();

  if (!error) return null;

  const isWarning = error.includes("部分") || error.includes("不可用") || error.includes("警告");

  return (
    <div className="fixed inset-x-0 top-4 z-[200] flex justify-center px-4">
      <div
        className={cn(
          "flex max-w-2xl items-start gap-3 rounded-lg border px-4 py-3 shadow-lg",
          isWarning ? "border-[var(--status-warning)]" : "border-[var(--status-error)]"
        )}
        style={{
          backgroundColor: "var(--bg-card)",
        }}
      >
        {isWarning ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--status-warning)" }} />
        ) : (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: "var(--status-error)" }} />
        )}
        <div className="flex-1">
          <div className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            {isWarning ? "环境切换警告" : "错误"}
          </div>
          <div className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            {error}
          </div>
        </div>
        <button
          onClick={clearError}
          className="shrink-0 rounded-md p-1 transition-colors hover:bg-[#252938]"
          style={{ color: "var(--text-secondary)" }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
