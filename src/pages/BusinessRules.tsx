import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ResourceCenterDropdown } from "@/components/ResourceCenterDropdown";
import { ArrowLeft, Scroll, ExternalLink, FileText, Gavel, BookOpen, Calculator, Home } from "lucide-react";
import { getUserType } from "@/lib/auth";
import { businessRules } from "@/lib/resourceCenterData";

const iconMap: Record<string, React.ReactNode> = {
  'br-001': <FileText className="w-5 h-5" />,
  'br-002': <Gavel className="w-5 h-5" />,
  'br-003': <BookOpen className="w-5 h-5" />,
  'br-004': <Calculator className="w-5 h-5" />,
};

const BusinessRules = () => {
  const navigate = useNavigate();
  const userType = getUserType();
  const backPath = userType === 'trader' ? '/trader-dashboard' : '/consumer-home';

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(backPath)}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              <Home className="w-4 h-4" />
            </Button>
            <div className="h-6 w-px bg-border" />
            <div onClick={() => navigate("/")} className="cursor-pointer">
              <ProltLogo size="md" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ResourceCenterDropdown />
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1400px] mx-auto px-4 md:px-6 py-6">
        {/* Page Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2.5 rounded-xl bg-amber-500/10">
              <Scroll className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Business Rules, Rules and Bye-Laws</h1>
              <p className="text-sm text-muted-foreground">
                Access governing documents for exchange operations and member conduct
              </p>
            </div>
          </div>
        </div>

        {/* Business Rules Card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Exchange Documents</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {businessRules.map((rule) => (
                <a
                  key={rule.id}
                  href={rule.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-5 hover:bg-muted/50 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      {iconMap[rule.id]}
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                        {rule.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {rule.description}
                      </p>
                    </div>
                  </div>
                  <ExternalLink className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </a>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Additional Info */}
        <Card className="mt-6 border-dashed">
          <CardContent className="py-6 text-center">
            <p className="text-sm text-muted-foreground">
              For queries related to business rules and regulations, please contact the{" "}
              <a href="#" className="text-primary hover:underline">
                Member Services Department
              </a>
            </p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default BusinessRules;
