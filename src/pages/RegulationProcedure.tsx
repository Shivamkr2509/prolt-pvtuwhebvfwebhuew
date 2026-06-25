import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ResourceCenterDropdown } from "@/components/ResourceCenterDropdown";
import { ArrowLeft, Scale, FileDown, Calendar, Home } from "lucide-react";
import { format } from "date-fns";
import { getUserType } from "@/lib/auth";
import {
  cercRegulations,
  ceaRegulations,
  sercRegulations,
  procedures,
  RegulationDocument,
} from "@/lib/resourceCenterData";

interface DocumentRowProps {
  doc: RegulationDocument;
}

const DocumentRow = ({ doc }: DocumentRowProps) => (
  <a
    href={doc.downloadUrl}
    target="_blank"
    rel="noopener noreferrer"
    className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors group"
  >
    <div className="flex-1 min-w-0 pr-4">
      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors line-clamp-2">
        {doc.title}
      </p>
      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
        <Calendar className="w-3 h-3" />
        <span>{format(new Date(doc.date), 'dd MMM yyyy')}</span>
      </div>
    </div>
    <Button variant="ghost" size="sm" className="shrink-0 opacity-60 group-hover:opacity-100">
      <FileDown className="w-4 h-4" />
    </Button>
  </a>
);

const RegulationProcedure = () => {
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
            <div className="p-2.5 rounded-xl bg-secondary/10">
              <Scale className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Regulation & Procedure</h1>
              <p className="text-sm text-muted-foreground">
                Access CERC, CEA, SERC regulations and operational procedures
              </p>
            </div>
          </div>
        </div>

        {/* Accordion Sections */}
        <Card>
          <CardContent className="pt-6">
            <Accordion type="multiple" className="w-full space-y-2">
              {/* CERC Regulations */}
              <AccordionItem value="cerc" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                      <span className="text-xs font-bold text-primary">CERC</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">CERC Regulations</h3>
                      <p className="text-xs text-muted-foreground">
                        Central Electricity Regulatory Commission
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-1 border-t pt-4">
                    {cercRegulations.map((doc) => (
                      <DocumentRow key={doc.id} doc={doc} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* CEA Regulations */}
              <AccordionItem value="cea" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center">
                      <span className="text-xs font-bold text-secondary">CEA</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">CEA Regulations</h3>
                      <p className="text-xs text-muted-foreground">
                        Central Electricity Authority
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-1 border-t pt-4">
                    {ceaRegulations.map((doc) => (
                      <DocumentRow key={doc.id} doc={doc} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* SERC Regulations */}
              <AccordionItem value="serc" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
                      <span className="text-xs font-bold text-amber-600">SERC</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">SERC Regulations</h3>
                      <p className="text-xs text-muted-foreground">
                        State Electricity Regulatory Commission
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-1 border-t pt-4">
                    {sercRegulations.map((doc) => (
                      <DocumentRow key={doc.id} doc={doc} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>

              {/* Procedures */}
              <AccordionItem value="procedures" className="border rounded-lg px-4">
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                      <span className="text-xs font-bold text-muted-foreground">SOP</span>
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-foreground">Procedures</h3>
                      <p className="text-xs text-muted-foreground">
                        Standard Operating Procedures
                      </p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="space-y-1 border-t pt-4">
                    {procedures.map((doc) => (
                      <DocumentRow key={doc.id} doc={doc} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default RegulationProcedure;
