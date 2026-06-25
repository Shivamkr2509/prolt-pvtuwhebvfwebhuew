import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Search, SlidersHorizontal, Upload, Download, MoreHorizontal, Pencil,
  Archive, FileText, FileSpreadsheet, ArrowUpDown, X,
  ChevronLeft, ChevronRight, Power,
} from "lucide-react";
import {
  loadRegDocs, saveRegDocs, computeStatus, exportDocsCSV,
  statusBadgeClasses, categoryBadgeClasses, formatDate, type RegDoc,
} from "@/lib/regulatoryDocs";
import { DocFormDrawer } from "@/components/employee/regulatory/DocFormDrawer";
import {
  DocFilterDrawer, emptyFilters, type FilterState,
} from "@/components/employee/regulatory/DocFilterDrawer";
import { logEmployeeAction, getEmployeeAuth } from "@/lib/employeeAuth";
import { toast } from "sonner";

type SortKey = "name" | "createdAt" | "updatedAt" | "releaseDate" | "validFrom" | "validTo";

const DocumentsPage = () => {
  const [docs, setDocs] = useState<RegDoc[]>(loadRegDocs);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterState>(emptyFilters);
  const [filterOpen, setFilterOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<RegDoc | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const auth = getEmployeeAuth();
  const uploaderName = auth?.name || "Admin";

  const persist = (next: RegDoc[]) => {
    saveRegDocs(next);
    setDocs(next);
  };

  // Active documents only (archived live in Archive page)
  const activeDocs = useMemo(() => docs.filter((d) => !d.archived), [docs]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    const inRange = (iso: string | undefined, from?: string, to?: string) => {
      if (!iso) return !from && !to;
      const t = new Date(iso).getTime();
      if (from && t < new Date(from).getTime()) return false;
      if (to && t > new Date(to).getTime()) return false;
      return true;
    };

    const matched = activeDocs.filter((d) => {
      if (s) {
        const hay = `${d.name} ${d.subject} ${d.category} ${d.financialYear} ${d.uploader}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      if (filters.categories.length && !filters.categories.includes(d.category)) return false;
      if (filters.fys.length && !filters.fys.includes(d.financialYear)) return false;
      if (filters.statuses.length && !filters.statuses.includes(computeStatus(d))) return false;
      if (filters.subject && !d.subject.toLowerCase().includes(filters.subject.toLowerCase())) return false;
      if (!inRange(d.releaseDate, filters.releaseFrom, filters.releaseTo)) return false;
      if (!inRange(d.implementationDate, filters.implFrom, filters.implTo)) return false;
      if (!inRange(d.endDate, filters.endFrom, filters.endTo)) return false;
      return true;
    });

    const sorted = matched.sort((a, b) => {
      const av = a[sortKey] as string | undefined;
      const bv = b[sortKey] as string | undefined;
      if (!av && !bv) return 0;
      if (!av) return 1;
      if (!bv) return -1;
      const cmp = sortKey === "name" ? av.localeCompare(bv) : new Date(av).getTime() - new Date(bv).getTime();
      return sortDir === "asc" ? cmp : -cmp;
    });

    return sorted;
  }, [activeDocs, search, filters, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageStart = (page - 1) * pageSize;
  const pageDocs = filtered.slice(pageStart, pageStart + pageSize);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const activeChips = useMemo(() => {
    const chips: { key: string; label: string; remove: () => void }[] = [];
    filters.categories.forEach((c) =>
      chips.push({ key: `cat-${c}`, label: c, remove: () => setFilters({ ...filters, categories: filters.categories.filter((x) => x !== c) }) }),
    );
    filters.fys.forEach((f) =>
      chips.push({ key: `fy-${f}`, label: f, remove: () => setFilters({ ...filters, fys: filters.fys.filter((x) => x !== f) }) }),
    );
    filters.statuses.forEach((s) =>
      chips.push({ key: `st-${s}`, label: s, remove: () => setFilters({ ...filters, statuses: filters.statuses.filter((x) => x !== s) }) }),
    );
    if (filters.subject) chips.push({ key: "subj", label: `Subject: ${filters.subject}`, remove: () => setFilters({ ...filters, subject: "" }) });
    if (filters.releaseFrom || filters.releaseTo)
      chips.push({ key: "rel", label: `Release ${formatDate(filters.releaseFrom)} → ${formatDate(filters.releaseTo)}`, remove: () => setFilters({ ...filters, releaseFrom: undefined, releaseTo: undefined }) });
    if (filters.implFrom || filters.implTo)
      chips.push({ key: "imp", label: `Implementation ${formatDate(filters.implFrom)} → ${formatDate(filters.implTo)}`, remove: () => setFilters({ ...filters, implFrom: undefined, implTo: undefined }) });
    if (filters.endFrom || filters.endTo)
      chips.push({ key: "end", label: `End ${formatDate(filters.endFrom)} → ${formatDate(filters.endTo)}`, remove: () => setFilters({ ...filters, endFrom: undefined, endTo: undefined }) });
    return chips;
  }, [filters]);

  const activeFilterCount = activeChips.length;

  const handleSubmit = (doc: RegDoc, isUpload: boolean) => {
    const isNew = !docs.some((d) => d.id === doc.id);
    const versionEntry = isNew
      ? { at: new Date().toISOString(), by: uploaderName, change: "Document uploaded" }
      : { at: new Date().toISOString(), by: uploaderName, change: isUpload ? "File replaced & metadata updated" : "Metadata updated" };
    const finalDoc: RegDoc = { ...doc, versions: [...(doc.versions || []), versionEntry] };
    const next = isNew ? [finalDoc, ...docs] : docs.map((d) => (d.id === doc.id ? finalDoc : d));
    persist(next);
    logEmployeeAction(isNew ? "Regulatory Doc Upload" : "Regulatory Doc Edit", doc.name, "success", { category: "Regulatory" });
    toast.success(isNew ? "Document uploaded" : "Document updated");
  };

  const handleArchive = (doc: RegDoc) => {
    const nowIso = new Date().toISOString();
    const next = docs.map((d) => d.id === doc.id ? {
      ...d,
      archived: true,
      archivedAt: nowIso,
      archivedBy: uploaderName,
      updatedAt: nowIso,
      versions: [...d.versions, { at: nowIso, by: uploaderName, change: "Archived" }],
    } : d);
    persist(next);
    logEmployeeAction("Regulatory Doc Archive", doc.name, "success", { category: "Regulatory" });
    toast.success("Document has been saved to archive.");
  };

  const handleActivateToggle = (doc: RegDoc) => {
    const newManual: "Enabled" | "Disabled" = doc.manualStatus === "Disabled" ? "Enabled" : "Disabled";
    const next = docs.map((d) => d.id === doc.id ? {
      ...d,
      manualStatus: newManual,
      updatedAt: new Date().toISOString(),
      versions: [...d.versions, { at: new Date().toISOString(), by: uploaderName, change: newManual === "Enabled" ? "Enabled" : "Disabled" }],
    } : d);
    persist(next);
    toast.success(newManual === "Enabled" ? "Document enabled" : "Document disabled");
  };

  const handleDownload = (doc: RegDoc) => {
    const content = `Regulatory Document\n\nName: ${doc.name}\nSubject: ${doc.subject}\nCategory: ${doc.category}\nFY: ${doc.financialYear}\nValidity: ${formatDate(doc.validFrom)} → ${formatDate(doc.validTo)}\n`;
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.fileName || `${doc.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const FileIcon = ({ name }: { name: string }) =>
    /\.(xls|xlsx|csv)$/i.test(name)
      ? <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
      : <FileText className="w-4 h-4 text-secondary shrink-0" />;

  const SortableHead = ({ k, children }: { k: SortKey; children: React.ReactNode }) => (
    <button
      type="button"
      onClick={() => toggleSort(k)}
      className="inline-flex items-center gap-1 text-left hover:text-foreground transition-colors"
    >
      {children}
      <ArrowUpDown className={`w-3 h-3 ${sortKey === k ? "text-foreground" : "text-muted-foreground/50"}`} />
    </button>
  );

  return (
    <div className="space-y-5">
      {/* Action bar */}
      <div className="flex flex-wrap items-center gap-2 justify-end">
        <div className="relative flex-1 min-w-[220px] max-w-md mr-auto">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search name, subject, category, FY, uploader..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 h-9"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => setFilterOpen(true)} className="gap-2">
          <SlidersHorizontal className="w-4 h-4" />
          Advanced Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1 h-5 px-1.5">{activeFilterCount}</Badge>
          )}
        </Button>
        <Button variant="outline" size="sm" onClick={() => exportDocsCSV(filtered)} className="gap-2">
          <Download className="w-4 h-4" />
          Export
        </Button>
        <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true); }} className="gap-2">
          <Upload className="w-4 h-4" />
          Upload Document
        </Button>
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground mr-1">Active filters:</span>
          {activeChips.map((c) => (
            <Badge key={c.key} variant="outline" className="gap-1 pr-1">
              {c.label}
              <button onClick={c.remove} className="hover:bg-muted rounded p-0.5">
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
          <Button variant="ghost" size="sm" className="h-6 text-xs" onClick={() => setFilters(emptyFilters)}>
            Clear all
          </Button>
        </div>
      )}

      <Card className="bg-card border-border/40 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs"><SortableHead k="name">Document Name</SortableHead></TableHead>
                <TableHead className="text-xs">Subject</TableHead>
                <TableHead className="text-xs">Category</TableHead>
                <TableHead className="text-xs">FY</TableHead>
                <TableHead className="text-xs"><SortableHead k="releaseDate">Release</SortableHead></TableHead>
                <TableHead className="text-xs"><SortableHead k="createdAt">Created</SortableHead></TableHead>
                <TableHead className="text-xs"><SortableHead k="updatedAt">Updated</SortableHead></TableHead>
                <TableHead className="text-xs"><SortableHead k="validFrom">Valid From</SortableHead></TableHead>
                <TableHead className="text-xs"><SortableHead k="validTo">Valid To</SortableHead></TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Uploader</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageDocs.map((d) => {
                const status = computeStatus(d);
                return (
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
                    <TableCell className="py-2 max-w-[260px]">
                      <div className="truncate" title={d.subject}>{d.subject}</div>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className={`text-[11px] ${categoryBadgeClasses[d.category] ?? ""}`}>{d.category}</Badge>
                    </TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{d.financialYear}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatDate(d.releaseDate)}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatDate(d.createdAt)}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatDate(d.updatedAt)}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{formatDate(d.validFrom)}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{formatDate(d.validTo)}</TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className={`text-[11px] ${statusBadgeClasses[status]}`}>{status}</Badge>
                    </TableCell>
                    <TableCell className="py-2 text-xs whitespace-nowrap">{d.uploader}</TableCell>
                    <TableCell className="py-2">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="icon" className="w-7 h-7" title="Download" onClick={() => handleDownload(d)}>
                          <Download className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="w-7 h-7" title="Edit" onClick={() => { setEditing(d); setFormOpen(true); }}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="w-7 h-7">
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleActivateToggle(d)}>
                              <Power className="w-3.5 h-3.5 mr-2" />
                              {d.manualStatus === "Disabled" ? "Enable" : "Disable"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleArchive(d)}>
                              <Archive className="w-3.5 h-3.5 mr-2" />
                              Archive
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {pageDocs.length === 0 && (
                <TableRow>
                  <TableCell colSpan={12} className="text-center text-muted-foreground py-12">
                    No regulatory documents match the current filters.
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

      <DocFilterDrawer open={filterOpen} onOpenChange={setFilterOpen} value={filters} onChange={(v) => { setFilters(v); setPage(1); }} />
      <DocFormDrawer
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
        onSubmit={handleSubmit}
        uploaderName={uploaderName}
      />
    </div>
  );
};

export default DocumentsPage;
