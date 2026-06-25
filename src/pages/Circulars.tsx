import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import ProfileMenu from "@/components/ProfileMenu";
import { ResourceCenterDropdown } from "@/components/ResourceCenterDropdown";
import { ArrowLeft, FileText, ExternalLink, Calendar, ChevronLeft, ChevronRight, Home } from "lucide-react";
import { format } from "date-fns";
import { getUserType } from "@/lib/auth";
import { circulars, circularTypes, availableYears, Circular } from "@/lib/resourceCenterData";

const ITEMS_PER_PAGE = 8;

const Circulars = () => {
  const navigate = useNavigate();
  const userType = getUserType();
  
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredCirculars = useMemo(() => {
    return circulars.filter((circular) => {
      const matchesType = selectedType === 'all' || circular.type === selectedType;
      const matchesYear = selectedYear === 'all' || circular.date.startsWith(selectedYear);
      return matchesType && matchesYear;
    });
  }, [selectedType, selectedYear]);

  const totalPages = Math.ceil(filteredCirculars.length / ITEMS_PER_PAGE);
  const paginatedCirculars = filteredCirculars.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleFilter = () => {
    setCurrentPage(1);
  };

  const getTypeLabel = (type: Circular['type']) => {
    switch (type) {
      case 'exchange': return 'Exchange';
      case 'membership': return 'Membership';
      case 'ldc': return 'LDC';
      default: return type;
    }
  };

  const getTypeBadgeClass = (type: Circular['type']) => {
    switch (type) {
      case 'exchange': return 'bg-primary/10 text-primary border-primary/30';
      case 'membership': return 'bg-secondary/10 text-secondary border-secondary/30';
      case 'ldc': return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
      default: return '';
    }
  };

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
            <div className="p-2.5 rounded-xl bg-primary/10">
              <FileText className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Circulars</h1>
              <p className="text-sm text-muted-foreground">
                Browse and download exchange circulars, membership notices, and LDC communications
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4 items-end">
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Circular Type
                </label>
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border">
                    {circularTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Year
                </label>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select year" />
                  </SelectTrigger>
                  <SelectContent className="bg-popover border border-border">
                    <SelectItem value="all">All Years</SelectItem>
                    {availableYears.map((year) => (
                      <SelectItem key={year} value={year}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleFilter} className="bg-primary hover:bg-primary/90">
                Show
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        <div className="space-y-3">
          {paginatedCirculars.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">No circulars found matching your criteria.</p>
            </Card>
          ) : (
            paginatedCirculars.map((circular) => (
              <Card key={circular.id} className="hover:border-primary/40 transition-colors">
                <CardContent className="py-4 px-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge variant="outline" className={getTypeBadgeClass(circular.type)}>
                          {getTypeLabel(circular.type)}
                        </Badge>
                        <span className="text-sm font-medium text-muted-foreground">
                          {circular.circularNumber}
                        </span>
                      </div>
                      <a
                        href={circular.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-foreground font-medium hover:text-primary transition-colors flex items-center gap-2 group"
                      >
                        <span className="line-clamp-2">{circular.title}</span>
                        <ExternalLink className="w-4 h-4 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
                      <Calendar className="w-4 h-4" />
                      <span>{format(new Date(circular.date), 'dd MMM yyyy')}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Previous
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <Button
                  key={page}
                  variant={currentPage === page ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setCurrentPage(page)}
                  className={currentPage === page ? "bg-primary" : ""}
                >
                  {page}
                </Button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}

        {/* Results count */}
        <p className="text-center text-sm text-muted-foreground mt-4">
          Showing {paginatedCirculars.length} of {filteredCirculars.length} circulars
        </p>
      </main>
    </div>
  );
};

export default Circulars;
