import { Outlet } from "react-router-dom";
import Sidebar from "@/components/Sidebar";
import SchemaDrawer from "@/components/SchemaDrawer";
import ConfirmModal from "@/components/ConfirmModal";

export default function Layout() {
  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: "var(--bg-primary)" }}>
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-6 py-6">
          <Outlet />
        </div>
      </main>
      <SchemaDrawer />
      <ConfirmModal />
    </div>
  );
}
