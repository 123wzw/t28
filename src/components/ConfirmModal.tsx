import { AlertTriangle } from "lucide-react";
import { useAppStore } from "@/store/appStore";

export default function ConfirmModal() {
  const { confirmModal, closeConfirmModal } = useAppStore();
  const { open, title, message, onConfirm } = confirmModal;

  if (!open) return null;

  const handleConfirm = () => {
    onConfirm();
    closeConfirmModal();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60" onClick={closeConfirmModal} />
      <div className="relative z-10 w-full max-w-md rounded-lg border p-6" style={{ backgroundColor: "var(--bg-card)", borderColor: "var(--border)" }}>
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: "rgba(245,158,11,0.15)" }}>
            <AlertTriangle className="h-5 w-5" style={{ color: "var(--status-warning)" }} />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{title}</h3>
            <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>{message}</p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={closeConfirmModal}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            onClick={handleConfirm}
            className="btn-primary"
          >
            确认
          </button>
        </div>
      </div>
    </div>
  );
}
