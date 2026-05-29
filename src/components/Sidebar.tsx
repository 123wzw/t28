import { NavLink } from "react-router-dom";
import { LayoutDashboard, Box, Globe, Clock, GitCompare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/appStore";

const navItems = [
  { to: "/", label: "仪表盘", icon: LayoutDashboard },
  { to: "/subgraphs", label: "子图管理", icon: Box },
  { to: "/diff", label: "Schema Diff", icon: GitCompare },
  { to: "/environment", label: "环境切换", icon: Globe },
  { to: "/history", label: "版本历史", icon: Clock },
];

export default function Sidebar() {
  const currentEnvironment = useAppStore((s) => s.currentEnvironment);

  return (
    <aside className="flex h-screen w-60 flex-col border-r" style={{ backgroundColor: "var(--bg-secondary)", borderColor: "var(--border)" }}>
      <div className="flex h-16 items-center gap-2 border-b px-5" style={{ borderColor: "var(--border)" }}>
        <div className="flex h-8 w-8 items-center justify-center rounded-md" style={{ backgroundColor: "var(--accent)" }}>
          <Box className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>Apollo 联邦管理</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "text-white"
                  : "hover:bg-[#252938]"
              )
            }
            style={({ isActive }) => ({
              backgroundColor: isActive ? "var(--accent)" : "transparent",
              color: isActive ? "#fff" : "var(--text-secondary)",
            })}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t px-5 py-4" style={{ borderColor: "var(--border)" }}>
        <div className="text-xs" style={{ color: "var(--text-secondary)" }}>当前环境</div>
        <div className="mt-1 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: "var(--accent)" }} />
          <span className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            {currentEnvironment || "未选择"}
          </span>
        </div>
      </div>
    </aside>
  );
}
