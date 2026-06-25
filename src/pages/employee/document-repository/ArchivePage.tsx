import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Search, Download, ArchiveRestore, Eye, ChevronLeft, ChevronRight,
  FileText, FileSpreadsheet, X,
} from "lucide-react";
import {
  loadRegDocs, saveRegDocs, exportDocsCSV, categoryBadgeClasses,
  formatDate, REG_CATEGORIES, FY_OPTIONS, type RegDoc,
} from "@/lib/regulatoryDocs";
import { getEmployeeAuth, logEmployeeAction } from "@/lib/employeeAuth";
import { toast } from "sonner";

const dateInputValue = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const ArchivePage = () => {
  const [docs, setDocs] = useState<RegDoc[]>(loadRegDocs);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [fyFilter, setFyFilter] = useState<string>("all");
  const [uploaderFilter, setUploaderFilter] = useState<string>("all");
  const [archivedFrom, setArchivedFrom] = useState("");
  const [archivedTo, setArchivedTo] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [viewing, setViewing] = useState<RegDoc | null>(null);
  const [restoring, setRestoring] = useState<RegDoc | null>(null);
  const [restoreValidFrom, setRestoreValidFrom] = useState("");
  const [restoreValidTo, setRestoreValidTo] = useState("");

  const auth = getEmployeeAuth();
  const actorName = auth?.name || "Admin";

  const persist = (next: RegDoc[]) => {
    saveRegDocs(next);
    setDocs(next);
  };

  const archivedDocs = useMemo(() => docs.filter((d) => d.archived), [docs]);

  const uploaders = useMemo(
    () => Array.from(new Set(archivedDocs.map((d) => d.uploader))).sort(),
    [archivedDocs],
  );

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return archivedDocs.filter((d) => {
      if (s) {
        const hay = `${d.name} ${d.subject} ${d.category} ${d.financialYear} ${d.uploader} ${d.archivedBy ?? ""}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      if (categoryFilter !== "all" && d.category !== categoryFilter) return false;
      if (fyFilter !== "all" && d.financialYear !== fyFilter) return false;
      if (uploaderFilter !== "all" && d.uploader !== uploaderFilter) return false;
      if (archivedFrom && d.archivedAt && new Date(d.archivedAt).getTime() < new Date(archivedFrom).getTime()) return false;
      if (archivedTo && d.archivedAt && new Date(d.archivedAt).getTime() > new Date(archivedTo).getTime() + 86400000) return false;
      return true;
    }).sort((a, b) => new Date(b.archivedAt || b.updatedAt).getTime() - new Date(a.archivedAt || a.updatedAt).getTime());
  }, [archivedDocs, search, categoryFilter, fyFilter, uploaderFilter, archivedFrom, archivedTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageStart = (page - 1) * pageSize;
  const pageDocs = filtered.slice(pageStart, pageStart + pageSize);

  const hasFilters = search || categoryFilter !== "all" || fyFilter !== "all" || uploaderFilter !== "all" || archivedFrom || archivedTo;

  const clearFilters = () => {
    setSearch(""); setCategoryFilter("all"); setFyFilter("all");
    setUploaderFilter("all"); setArchivedFrom(""); setArchivedTo("");
    setPage(1);
  };

  const handleDownload = (doc: RegDoc) => {
    const content = `Regulatory Document (Archived)\n\nName: ${doc.name}\nSubject: ${doc.subject}\nCategory: ${doc.category}\nFY: ${doc.financialYear}\nOriginal Validity: ${formatDate(doc.validFrom)} → ${formatDate(doc.validTo)}\nArchived: ${formatDate(doc.archivedAt)} by ${doc.archivedBy ?? "—"}\n`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName || `${doc.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openRestore = (doc: RegDoc) => {
    setRestoring(doc);
    setRestoreValidFrom(dateInputValue(doc.validFrom));
    setRestoreValidTo(dateInputValue(doc.validTo));
  };

  const confirmRestore = () => {
    if (!restoring) return;
    if (!restoreValidFrom || !restoreValidTo) {
      toast.error("Please set both validity dates");
      return;
    }
    if (new Date(restoreValidTo).getTime() < new Date(restoreValidFrom).getTime()) {
      toast.error("Valid To must be after Valid From");
      return;
    }
    const nowIso = new Date().toISOString();
    const next = docs.map((d) => d.id === restoring.id ? {
      ...d,
      archived: false,
      archivedAt: undefined,
      archivedBy: undefined,
      manualStatus: "Enabled" as const,
      validFrom: new Date(restoreValidFrom).toISOString(),
      validTo: new Date(restoreValidTo).toISOString(),
      updatedAt: nowIso,
      versions: [...d.versions, { at: nowIso, by: actorName, change: `Restored from archive (validity ${formatDate(new Date(restoreValidFrom).toISOString())} → ${formatDate(new Date(restoreValidTo).toISOString())})` }],
    } : d);
    persist(next);
    logEmployeeAction("Regulatory Doc Restore", restoring.name, "success", { category: "Regulatory" });
    toast.success("Document restored successfully.");
    setRestoring(null);
  };

  const FileIcon = ({ name }: { name: string }) =>
    /\.(xls|xlsx|csv)$/i.test(name)
      ? <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
      : <FileText className="w-4 h-4 text-muted-foreground shrink-0" />;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search archived documents..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-9"
          />
        </div>

        <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {REG_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={fyFilter} onValueChange={(v) => { setFyFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-[130px]"><SelectValue placeholder="FY" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All FY</SelectItem>
            {FY_OPTIONS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
          </SelectContent>
        </Select>

        <Select value={uploaderFilter} onValueChange={(v) => { setUploaderFilter(v); setPage(1); }}>
          <SelectTrigger className="h-9 w-[150px]"><SelectValue placeholder="Uploader" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Uploaders</SelectItem>
            {uploaders.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1.5">
          <Label className="text-[11px] text-muted-foreground whitespace-nowrap">Archived</Label>
          <Input type="date" value={archivedFrom} onChange={(e) => { setArchivedFrom(e.target.value); setPage(1); }} className="h-9 w-[140px]" />
          <span className="text-muted-foreground text-xs">→</span>
          <Input type="date" value={archivedTo} onChange={(e) => { setArchivedTo(e.target.value); setPage(1); }} className="h-9 w-[140px]" />
        </div>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 h-9">
            <X className="w-3.5 h-3.5" /> Clear
          </Button>
        )}

        <Button variant="outline" size="sm" onClick={() => exportDocsCSV(filtered)} className="gap-2 ml-auto">
          <Download className="w-4 h-4" /> Export
        </Button>
      </div>

      <Card className="bg-card border-border/40 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">Document Name</TableHead>
                <TableHead className="text-xs">Subject</TableHead>
                <TableHead className="text-xs">Category</TableHead>
                <TableHead className="text-xs">FY</TableHead>
                <TableHead className="text-xs">Release</TableHead>
                <TableHead className="text-xs">Archived</TableHead>
                <TableHead className="text-xs">Archived By</TableHead>
                <TableHead className="text-xs">Original Valid From</TableHead>
                <TableHead className="text-xs">Original Valid To</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageDocs.map((d) => (
                <TableRow key={d.id} className="text-sm">
                  <TableCell className="py-2">
                    <div className="flex items-center gap-2 min-w-[220px]">
                      <FileIcon name={d.fileName || d.name} />
                      <div className="truncate">
                        <div className="font-medium text-foreground truncate">{d.name}</div>
                        <div className="text-[11px] text-muted-foreground">{d.fileSize}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="py-2 max-w-[240px]">
                    <div className="truncate" title={d.subject}>{d.subject}</div>
                  </TableCell>
                  <TableCell className="py-2">
                    <Badge variant="outline" className={`text-[11px] ${categoryBadgeClasses[d.category] ?? ""}`}>{d.category}</Badge>
                  </TableCell>
                  <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{d.financialYear}</TableCell>
                  <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatDate(d.releaseDate)}</TableCell>
                  <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatDate(d.archivedAt)}</TableCell>
                  <TableCell className="py-2 text-xs whitespace-nowrap">{d.archivedBy ?? "—"}</TableCell>
                  <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{formatDate(d.validFrom)}</TableCell>
                  <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{formatDate(d.validTo)}</TableCell>
                  <TableCell className="py-2">
                    <Badge variant="outline" className="text-[11px] bg-muted text-muted-foreground border-border">
                      Archived
                    </Badge>
                  </TableCell>
                  <TableCell className="py-2">
                    <div className="flex items-center justify-end gap-0.5">
                      <Button variant="ghost" size="icon" className="w-7 h-7" title="Download" onClick={() => handleDownload(d)}>
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="w-7 h-7" title="View Details" onClick={() => setViewing(d)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="w-7 h-7" title="Restore Document" onClick={() => openRestore(d)}>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {pageDocs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} className="text-center text-muted-foreground py-12">
                    No archived documents match the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between border-t border-border/40 px-4 py-2 text-xs text-muted-foreground">
          <div>
            Showing {pageDocs.length === 0 ? 0 : pageStart + 1}–{pageStart + pageDocs.length} of {filtered.length}
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span>Rows per page</span>
              <Select value={String(pageSize)} onValueChange={(v) => { setPageSize(parseInt(v, 10)); setPage(1); }}>
                <SelectTrigger className="h-7 w-[70px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="px-2 tabular-nums">{page} / {totalPages}</span>
              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-secondary" />
              {viewing?.name}
            </DialogTitle>
            <DialogDescription>{viewing?.subject}</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <Detail label="Category" value={viewing.category} />
              <Detail label="Financial Year" value={viewing.financialYear} />
              <Detail label="Release Date" value={formatDate(viewing.releaseDate)} />
              <Detail label="Implementation Date" value={formatDate(viewing.implementationDate)} />
              <Detail label="Original Valid From" value={formatDate(viewing.validFrom)} />
              <Detail label="Original Valid To" value={formatDate(viewing.validTo)} />
              <Detail label="Uploader" value={viewing.uploader} />
              <Detail label="File Size" value={viewing.fileSize} />
              <Detail label="Archived On" value={formatDate(viewing.archivedAt)} />
              <Detail label="Archived By" value={viewing.archivedBy ?? "—"} />
              <div className="col-span-2">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">Description</div>
                <div className="text-foreground">{viewing.description || "—"}</div>
              </div>
              <div className="col-span-2">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">Version History</div>
                <div className="space-y-1 max-h-40 overflow-y-auto border border-border/40 rounded p-2">
                  {viewing.versions.length === 0 && <div className="text-xs text-muted-foreground">No version history</div>}
                  {viewing.versions.slice().reverse().map((v, i) => (
                    <div key={i} className="text-xs flex justify-between gap-2">
                      <span className="text-foreground">{v.change}</span>
                      <span className="text-muted-foreground whitespace-nowrap">{formatDate(v.at)} · {v.by}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Restore Dialog */}
      <Dialog open={!!restoring} onOpenChange={(o) => !o && setRestoring(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Restore Document</DialogTitle>
            <DialogDescription>
              Update validity dates before restoring <span className="font-medium text-foreground">{restoring?.name}</span> to active documents.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="rvf" className="text-xs">Valid From</Label>
              <Input id="rvf" type="date" value={restoreValidFrom} onChange={(e) => setRestoreValidFrom(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="rvt" className="text-xs">Valid To</Label>
              <Input id="rvt" type="date" value={restoreValidTo} onChange={(e) => setRestoreValidTo(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRestoring(null)}>Cancel</Button>
            <Button onClick={confirmRestore} className="gap-2">
              <ArchiveRestore className="w-4 h-4" /> Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-0.5">{label}</div>
    <div className="text-foreground">{value}</div>
  </div>
);

export default ArchivePage;
