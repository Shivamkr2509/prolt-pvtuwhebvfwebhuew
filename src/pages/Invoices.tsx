import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle, Settings, Info, Phone } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import { InvoiceRepository } from "@/components/consumer/settlement/InvoiceRepository";

const Invoices = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Global Header */}
      <header className="bg-card border-b border-border px-4 lg:px-8 py-3 sticky top-0 z-50">
        <div className="wide-container">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate("/statements")}
                className="text-muted-foreground hover:text-foreground hover:bg-muted h-8 w-8"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <ProltLogo className="h-7" />
              <div className="hidden sm:flex items-center gap-3">
                <span className="text-muted-foreground/40">|</span>
                <span className="text-foreground font-medium">Invoices</span>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <Button variant="ghost" size="sm" onClick={() => navigate("/about")} className="hidden md:flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted">
                <Info className="w-4 h-4" /> About
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate("/contact")} className="hidden md:flex items-center gap-1.5 text-muted-foreground hover:text-foreground hover:bg-muted">
                <Phone className="w-4 h-4" /> Contact
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate("/help")} className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 w-9">
                <HelpCircle className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => navigate("/settings")} className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 w-9">
                <Settings className="w-4 h-4" />
              </Button>
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>

      <main className="wide-container px-4 lg:px-8 py-6">
        <InvoiceRepository />
      </main>
    </div>
  );
};

export default Invoices;
