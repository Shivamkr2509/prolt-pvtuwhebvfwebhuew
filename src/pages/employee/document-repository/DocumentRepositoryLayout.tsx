import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { FileText, Archive, Megaphone } from "lucide-react";

const tabs = [
  { to: "/employee/document-repository/documents", label: "Documents", icon: FileText },
  { to: "/employee/document-repository/archive", label: "Archive", icon: Archive },
  { to: "/employee/document-repository/market-news", label: "Market News", icon: Megaphone },
];

const DocumentRepositoryLayout = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const active = tabs.find((t) => pathname.startsWith(t.to));
    document.title = active ? `${active.label} · Document Repository` : "Document Repository";
  }, [pathname]);

  return (
    <div className="space-y-5">
      <div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
          Document Repository
        </div>
        <h1 className="text-2xl font-bold text-foreground">Regulatory Document Repository</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Centralized lifecycle management for regulatory orders, petitions, tariff documents and historical references.
        </p>
      </div>

      <div className="border-b border-border/40">
        <nav className="flex gap-1" aria-label="Document repository sections">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
                  isActive
                    ? "border-secondary text-secondary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-border",
                )
              }
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <Outlet />
    </div>
  );
};

export default DocumentRepositoryLayout;
