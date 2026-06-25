import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft, Search, Download, BookOpen, FileText, FileSpreadsheet, X,
  ArrowUpAZ, ArrowDownAZ, ArrowDownWideNarrow, ArrowUpWideNarrow,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  loadRegDocs, computeStatus, categoryBadgeClasses, formatDate,
  REG_CATEGORIES, FY_OPTIONS, type RegDoc,
} from "@/lib/regulatoryDocs";
import { ProltLogo } from "@/components/ProltLogo";
import { toast } from "sonner";

const isVisibleToCustomerNow = (d: RegDoc) => {
  if (d.archived) return false;
  if (!d.showToCustomer) return false;
  if (computeStatus(d) !== "Enabled") return false;
  const now = Date.now();
  return now >= new Date(d.validFrom).getTime() && now <= new Date(d.validTo).getTime();
};

const ResourceCenter = () => {
  const navigate = useNavigate();
  const [docs] = useState<RegDoc[]>(loadRegDocs);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [fyFilter, setFyFilter] = useState<string>("all");
  const [releaseFrom, setReleaseFrom] = useState("");
  const [releaseTo, setReleaseTo] = useState("");
  const [categorySort, setCategorySort] = useState<"none" | "asc" | "desc">("none");
  const [dateSort, setDateSort] = useState<"newest" | "oldest">("newest");

  useEffect(() => {
    document.title = "Resource Center · Prolt";
  }, []);

  const visible = useMemo(() => docs.filter(isVisibleToCustomerNow), [docs]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    const list = visible.filter((d) => {
      if (s) {
        const hay = `${d.name} ${d.subject} ${d.category} ${d.financialYear}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      if (categoryFilter !== "all" && d.category !== categoryFilter) return false;
      if (fyFilter !== "all" && d.financialYear !== fyFilter) return false;
      if (releaseFrom && new Date(d.releaseDate).getTime() < new Date(releaseFrom).getTime()) return false;
      if (releaseTo && new Date(d.releaseDate).getTime() > new Date(releaseTo).getTime() + 86400000) return false;
      return true;
    });
    return list.sort((a, b) => {
      if (categorySort !== "none") {
        const cmp = a.category.localeCompare(b.category);
        if (cmp !== 0) return categorySort === "asc" ? cmp : -cmp;
      }
      const diff = new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
      return dateSort === "newest" ? diff : -diff;
    });
  }, [visible, search, categoryFilter, fyFilter, releaseFrom, releaseTo, categorySort, dateSort]);

  const hasFilters = search || categoryFilter !== "all" || fyFilter !== "all" || releaseFrom || releaseTo;

  const clearFilters = () => {
    setSearch(""); setCategoryFilter("all"); setFyFilter("all");
    setReleaseFrom(""); setReleaseTo("");
  };

  const handleDownload = (doc: RegDoc) => {
    const content = `Prolt Resource Center\n\nDocument: ${doc.name}\nSubject: ${doc.subject}\nCategory: ${doc.category}\nFinancial Year: ${doc.financialYear}\nRelease Date: ${formatDate(doc.releaseDate)}\nValidity: ${formatDate(doc.validFrom)} → ${formatDate(doc.validTo)}\n\n${doc.description || ""}\n`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName || `${doc.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Download started");
  };

  const FileIcon = ({ name }: { name: string }) =>
    /\.(xls|xlsx|csv)$/i.test(name)
      ? <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
      : <FileText className="w-4 h-4 text-secondary shrink-0" />;

  return (
    <div className="min-h-screen bg-background font-outfit flex flex-col">
      <header className="shrink-0 bg-card/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-12 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/consumer-home")} className="h-8 w-8">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <ProltLogo size="sm" onClick={() => navigate("/")} />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <BookOpen className="w-4 h-4" />
          <span className="font-medium text-foreground">Resource Center</span>
        </div>
      </header>

      <main className="flex-1 px-4 lg:px-6 py-5 max-w-7xl w-full mx-auto space-y-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">Action Center</div>
          <h1 className="text-2xl font-bold text-foreground">Resource Center</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Regulatory orders, circulars, tariff documents and reference material shared by Prolt.
          </p>
        </div>

        <Card className="bg-card border-border/40 p-3">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by document name or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {REG_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={fyFilter} onValueChange={setFyFilter}>
              <SelectTrigger className="h-9"><SelectValue placeholder="FY" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All FY</SelectItem>
                {FY_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input type="date" value={releaseFrom} onChange={(e) => setReleaseFrom(e.target.value)} className="h-9" title="Release from" />
            <Input type="date" value={releaseTo} onChange={(e) => setReleaseTo(e.target.value)} className="h-9" title="Release to" />
          </div>
          {hasFilters && (
            <div className="mt-2 flex justify-end">
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 h-7 text-xs">
                <X className="w-3 h-3" /> Clear filters
              </Button>
            </div>
          )}
        </Card>

        <Card className="bg-card border-border/40 overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead className="text-xs">Document Name</TableHead>
                  <TableHead className="text-xs">Subject Name</TableHead>
                  <TableHead className="text-xs">
                    <button
                      type="button"
                      onClick={() => setCategorySort((p) => (p === "none" ? "asc" : p === "asc" ? "desc" : "none"))}
                      className={cn(
                        "inline-flex items-center gap-1 hover:text-foreground transition-colors",
                        categorySort !== "none" && "text-primary font-semibold"
                      )}
                      title={`Sort category: ${categorySort === "asc" ? "A→Z" : categorySort === "desc" ? "Z→A" : "Off"}`}
                    >
                      Category
                      {categorySort === "desc"
                        ? <ArrowDownAZ className="w-3.5 h-3.5" />
                        : <ArrowUpAZ className={cn("w-3.5 h-3.5", categorySort === "none" && "opacity-40")} />}
                    </button>
                  </TableHead>
                  <TableHead className="text-xs">FY</TableHead>
                  <TableHead className="text-xs">
                    <button
                      type="button"
                      onClick={() => setDateSort((p) => (p === "newest" ? "oldest" : "newest"))}
                      className={cn(
                        "inline-flex items-center gap-1 hover:text-foreground transition-colors text-primary font-semibold"
                      )}
                      title={`Sort: ${dateSort === "newest" ? "Newest first" : "Oldest first"}`}
                    >
                      Release Date
                      {dateSort === "newest"
                        ? <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                        : <ArrowUpWideNarrow className="w-3.5 h-3.5" />}
                    </button>
                  </TableHead>
                  <TableHead className="text-xs text-right">Download</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((d) => (
                  <TableRow key={d.id} className="text-sm">
                    <TableCell className="py-2">
                      <div className="flex items-center gap-2 min-w-[220px]">
                        <FileIcon name={d.fileName || d.name} />
                        <div className="truncate">
                          <div className="font-medium text-foreground truncate" title={d.name}>{d.name}</div>
                          <div className="text-[11px] text-muted-foreground">{d.fileSize}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-2 max-w-[320px]">
                      <div className="truncate text-foreground" title={d.subject}>{d.subject}</div>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className={`text-[11px] ${categoryBadgeClasses[d.category] ?? ""}`}>{d.category}</Badge>
                    </TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{d.financialYear}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatDate(d.releaseDate)}</TableCell>
                    <TableCell className="py-2 text-right">
                      <Button variant="ghost" size="icon" className="w-8 h-8" title="Download" onClick={() => handleDownload(d)}>
                        <Download className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-12">
                      No documents available for the current filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      </main>
    </div>
  );
};

export default ResourceCenter;
