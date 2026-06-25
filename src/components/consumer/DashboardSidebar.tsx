import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ProltLogo } from "@/components/ProltLogo";
import { 
  LayoutDashboard, 
  Calculator, 
  FileText, 
  LineChart, 
  Settings,
  ArrowRight,
  ClipboardCheck,
  ShieldCheck
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { title: "Dashboard", url: "/consumer-home", icon: LayoutDashboard },
  { title: "Savings Calculator", url: "/dashboard", icon: Calculator },
  { title: "Bills & Docs", url: "/consumer-profile?step=bills", icon: FileText },
  { title: "Insights", url: "/monthly-insights", icon: LineChart },
  { title: "Bid Approval", url: "/customer-approval", icon: ShieldCheck },
  { title: "Request Status", url: "/request-status", icon: ClipboardCheck },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function DashboardSidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = location.pathname;

  const isActive = (path: string) => {
    if (path.includes("?")) {
      return currentPath === path.split("?")[0];
    }
    return currentPath === path;
  };

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="mb-6">
        <ProltLogo size="sm" onClick={() => navigate("/")} />
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.title}
            onClick={() => navigate(item.url)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium font-cta transition-colors",
              isActive(item.url)
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.title}</span>
          </button>
        ))}
      </nav>

      {/* Primary CTA */}
      <div className="pt-4 border-t border-border/40">
        <Button
          onClick={() => navigate("/savings-assistant")}
          className="w-full gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
          size="sm"
        >
          <Calculator className="w-4 h-4" />
          Savings Assistant
          <ArrowRight className="w-3 h-3 ml-auto" />
        </Button>
      </div>
    </div>
  );
}
