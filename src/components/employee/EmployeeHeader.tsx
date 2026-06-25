import { ProltLogo } from "@/components/ProltLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getEmployeeRole } from "@/lib/employeeAuth";
import { getSalesRoleData, SALES_ROLE_LABELS, type SalesRole } from "@/lib/salesRBACData";
import { ThemeToggle } from "@/components/ThemeToggle";
import NotificationCenter from "@/components/NotificationCenter";
import SalesNotificationBell from "./sales/SalesNotificationBell";
import EmployeeProfileMenu from "./EmployeeProfileMenu";

interface EmployeeHeaderProps {
  onToggleSidebar?: () => void;
}

const EmployeeHeader = ({ onToggleSidebar }: EmployeeHeaderProps) => {
  const navigate = useNavigate();
  const role = getEmployeeRole();
  const { salesRole, assignedState, assignedRegion } = getSalesRoleData();
  const isSales = role === "sales";
  const contextLabel = isSales
    ? salesRole === "state_head" ? `State Head — ${assignedState}`
    : salesRole === "regional_head" ? `Regional Head — ${assignedRegion}`
    : salesRole === "sales_head" ? "Sales Head — National"
    : "Sales CRM"
    : null;

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border/40 bg-card/95 backdrop-blur-sm flex items-center justify-between px-4 shrink-0">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onToggleSidebar}>
          <Menu className="w-5 h-5" />
        </Button>
        <ProltLogo size="sm" onClick={() => {
          const landingPaths: Record<string, string> = { sales: "/employee/sales", tech: "/employee/tech/open-access-charges", finance: "/employee/finance" };
          navigate(landingPaths[role || "sales"] || "/employee/sales");
        }} />
        <Badge variant="outline" className="text-xs capitalize text-secondary border-secondary/40 hidden sm:inline-flex">
          {isSales && contextLabel ? contextLabel : role || "Employee"}
        </Badge>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate("/about")} className="text-muted-foreground hover:text-foreground text-xs hidden sm:inline-flex">
          About
        </Button>
        <Button variant="ghost" size="sm" onClick={() => navigate("/help")} className="text-muted-foreground hover:text-foreground text-xs hidden sm:inline-flex">
          Help
        </Button>
        {isSales ? <SalesNotificationBell /> : <NotificationCenter />}
        <ThemeToggle />
        <EmployeeProfileMenu />
      </div>
    </header>
  );
};

export default EmployeeHeader;
