import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Globe, BarChart3, FileText, Zap, GitBranch, ClipboardList,
  Ticket, Wrench, ChevronLeft, ChevronRight, LogOut,
} from "lucide-react";
import { getOpsRoleData, type OpsRole } from "@/lib/opsRBACData";
import { clearEmployeeAuth } from "@/lib/employeeAuth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface OpsSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const OpsSidebar = ({ collapsed, onToggle, mobileOpen, onMobileClose }: OpsSidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { opsRole } = getOpsRoleData();

  const handleLogout = () => {
    clearEmployeeAuth();
    toast.success("Logged out — switching role");
    navigate("/employee-login");
  };

  const items: { label: string; icon: typeof LayoutDashboard; path: string }[] = [];

  if (opsRole === "ops_head") {
    items.push(
      { label: "Dashboard", icon: LayoutDashboard, path: "/employee/ops" },
      { label: "Trade Monitor", icon: Globe, path: "/employee/ops/trade-monitor" },
      { label: "Team Analytics", icon: BarChart3, path: "/employee/ops/team-analytics" },
      { label: "Reports", icon: FileText, path: "/employee/ops/reports" },
    );
  } else if (opsRole === "ptp_state_head") {
    items.push(
      { label: "Dashboard", icon: LayoutDashboard, path: "/employee/ops" },
      { label: "Trade Execution", icon: Zap, path: "/employee/ops/trade-execution" },
      { label: "Onboarding Pipeline", icon: GitBranch, path: "/employee/ops/pipeline" },
      { label: "Reports", icon: FileText, path: "/employee/ops/reports" },
    );
  } else if (opsRole === "ops_crm") {
    items.push(
      { label: "Worklist", icon: ClipboardList, path: "/employee/ops" },
      { label: "My Tickets", icon: Ticket, path: "/employee/ops/worklist" },
    );
  } else if (opsRole === "field_maintenance") {
    items.push(
      { label: "My Tasks", icon: Wrench, path: "/employee/ops" },
    );
  }

  const isActive = (path: string) => {
    const [pathPart, queryPart] = path.split("?");
    if (queryPart) {
      return location.pathname === pathPart && location.search === `?${queryPart}`;
    }
    return location.pathname === pathPart && !location.search;
  };

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onMobileClose} />}

      <aside className={cn(
        "bg-card/80 border-r border-border/40 flex flex-col transition-all duration-200 shrink-0",
        collapsed ? "w-14" : "w-56",
        "hidden lg:flex",
        mobileOpen && "!flex fixed inset-y-0 left-0 z-50 w-56"
      )}>
        <div className="flex items-center justify-end p-2">
          <Button variant="ghost" size="icon" onClick={onToggle} className="w-7 h-7">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>
        <nav className="flex-1 px-2 space-y-1">
          {items.map((item) => (
            <NavLink
              key={item.path + item.label}
              to={item.path}
              end
              onClick={onMobileClose}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                isActive(item.path) ? "bg-secondary/15 text-secondary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="p-2 border-t border-border/40">
          <button
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors w-full text-muted-foreground hover:text-destructive hover:bg-destructive/10",
            )}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Switch Role / Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
};

export default OpsSidebar;
