import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, User, History, FileText, ChevronLeft, ChevronRight, FolderOpen,
  BarChart3, Calculator, Settings2, ClipboardList, Users, MapPin, Inbox,
  Ticket, AlertTriangle, UserCog, LogOut, TrendingUp, Archive, Megaphone,
} from "lucide-react";
import { getEmployeeRole, clearEmployeeAuth } from "@/lib/employeeAuth";
import { getSalesRoleData, type SalesRole } from "@/lib/salesRBACData";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface EmployeeSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const EmployeeSidebar = ({ collapsed, onToggle, mobileOpen, onMobileClose }: EmployeeSidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const role = getEmployeeRole();
  const { salesRole } = getSalesRoleData();

  const handleLogout = () => {
    clearEmployeeAuth();
    toast.success("Logged out — switching role");
    navigate("/employee-login");
  };

  const baseItems: { label: string; icon: typeof User; path: string }[] = [];

  const financeItems = role === "finance" ? [
    { label: "Dashboard", icon: LayoutDashboard, path: "/employee/finance" },
    { label: "Invoices", icon: FileText, path: "/employee/finance/invoices" },
  ] : [];

  type NavItem = { label: string; icon: typeof User; path: string };
  type SectionItem = { kind: "section"; label: string };
  type SidebarRow = NavItem | SectionItem;

  const techItems: SidebarRow[] = role === "document-repository" ? [
    { label: "State Configuration", icon: MapPin, path: "/employee/tech/state-config" },
    { label: "Open Access Charges", icon: Calculator, path: "/employee/tech/open-access-charges" },
    { label: "DISCOM/TOD Maintenance", icon: Settings2, path: "/employee/tech/discom-tod" },
    { label: "Audit Logs", icon: History, path: "/employee/tech/audit-logs" },
    { kind: "section", label: "Document Repository" },
    { label: "Documents", icon: FileText, path: "/employee/document-repository/documents" },
    { label: "Archive", icon: Archive, path: "/employee/document-repository/archive" },
    { label: "Market News", icon: Megaphone, path: "/employee/document-repository/market-news" },
  ] : [];

  // Dynamic sales items based on salesRole hierarchy
  const salesItems: { label: string; icon: typeof User; path: string }[] = [];
  if (role === "sales") {
    // CRM-level items
    if (salesRole === "sales_crm") {
      salesItems.push(
        { label: "Dashboard", icon: LayoutDashboard, path: "/employee/sales" },
        { label: "My Tickets", icon: Ticket, path: "/employee/sales/my-tickets" },
        { label: "Escalation Hub", icon: AlertTriangle, path: "/employee/sales/command-center?tab=escalations" },
        { label: "Add Customer", icon: ClipboardList, path: "/employee/sales/new-customer" },
        { label: "Customer Portfolios", icon: Users, path: "/employee/sales/listings" },
        { label: "Reports", icon: BarChart3, path: "/employee/sales/reports" },
        { label: "Document Repository", icon: FolderOpen, path: "/employee/sales/document-repository" },
        { label: "Audit Trail", icon: History, path: "/employee/audit-log" },
      );
    }
    // State Head / Regional Head items
    if (salesRole === "state_head" || salesRole === "regional_head") {
      salesItems.push(
        { label: "Dashboard", icon: LayoutDashboard, path: "/employee/sales" },
        { label: "Escalation Hub", icon: AlertTriangle, path: "/employee/sales/command-center?tab=escalations" },
        { label: "Customer Portfolios", icon: Users, path: "/employee/sales/leads" },
        { label: "Reports", icon: TrendingUp, path: "/employee/sales/reports" },
        { label: "Audit Trail", icon: History, path: "/employee/audit-log" },
      );
    }
    // Sales Head items
    if (salesRole === "sales_head") {
      salesItems.push(
        { label: "Dashboard", icon: LayoutDashboard, path: "/employee/sales" },
        { label: "Escalation Hub", icon: AlertTriangle, path: "/employee/sales/command-center?tab=escalations" },
        { label: "Customer Portfolios", icon: Users, path: "/employee/sales/leads" },
        { label: "Reports", icon: TrendingUp, path: "/employee/sales/reports" },
        { label: "Audit Trail", icon: History, path: "/employee/audit-log" },
      );
    }
  }

  const items = [...salesItems, ...financeItems, ...techItems, ...baseItems];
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
          {items.map((item, idx) => {
            if ("kind" in item && item.kind === "section") {
              if (collapsed) {
                return <div key={`sec-${idx}`} className="my-2 border-t border-border/40" />;
              }
              return (
                <div key={`sec-${idx}`} className="px-3 pt-4 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                  {item.label}
                </div>
              );
            }
            const navItem = item as NavItem;
            return (
              <NavLink
                key={navItem.path + navItem.label}
                to={navItem.path}
                end
                onClick={onMobileClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  isActive(navItem.path) ? "bg-secondary/15 text-secondary font-medium" : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                <navItem.icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span>{navItem.label}</span>}
              </NavLink>
            );
          })}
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

export default EmployeeSidebar;
