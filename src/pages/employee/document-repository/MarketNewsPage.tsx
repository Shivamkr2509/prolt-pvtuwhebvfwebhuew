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
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Search, Plus, MoreHorizontal, Pencil, Archive, Trash2, Power,
  ChevronLeft, ChevronRight, AlertTriangle,
} from "lucide-react";
import {
  loadMarketNews, saveMarketNews, computeNewsStatus, newsStatusBadge,
  newsCategoryBadge, formatNewsDate, NEWS_CATEGORIES, type MarketNews, type NewsStatus,
} from "@/lib/marketNews";
import { MarketNewsFormDrawer } from "@/components/employee/regulatory/MarketNewsFormDrawer";
import { logEmployeeAction, getEmployeeAuth } from "@/lib/employeeAuth";
import { toast } from "sonner";

const STATUS_OPTIONS: (NewsStatus | "all")[] = ["all", "Enabled", "Disabled", "Draft", "Expired", "Upcoming"];

const MarketNewsPage = () => {
  const [items, setItems] = useState<MarketNews[]>(loadMarketNews);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [releaseFrom, setReleaseFrom] = useState("");
  const [releaseTo, setReleaseTo] = useState("");
  const [creatorFilter, setCreatorFilter] = useState<string>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MarketNews | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<MarketNews | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MarketNews | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const auth = getEmployeeAuth();
  const currentUser = auth?.name || "Admin";

  const persist = (next: MarketNews[]) => { saveMarketNews(next); setItems(next); };
  const active = useMemo(() => items.filter((n) => !n.archived), [items]);
  const creators = useMemo(() => Array.from(new Set(items.map((i) => i.createdBy))), [items]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return active.filter((n) => {
      if (s && !`${n.title} ${n.subject} ${n.description} ${n.category}`.toLowerCase().includes(s)) return false;
      if (categoryFilter !== "all" && n.category !== categoryFilter) return false;
      if (statusFilter !== "all" && computeNewsStatus(n) !== statusFilter) return false;
      if (creatorFilter !== "all" && n.createdBy !== creatorFilter) return false;
      if (releaseFrom && new Date(n.releaseDate).getTime() < new Date(releaseFrom).getTime()) return false;
      if (releaseTo && new Date(n.releaseDate).getTime() > new Date(releaseTo).getTime()) return false;
      return true;
    }).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [active, search, categoryFilter, statusFilter, creatorFilter, releaseFrom, releaseTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageStart = (page - 1) * pageSize;
  const pageItems = filtered.slice(pageStart, pageStart + pageSize);

  const handleSave = (n: MarketNews, asDraft: boolean) => {
    const exists = items.some((x) => x.id === n.id);
    const next = exists ? items.map((x) => (x.id === n.id ? n : x)) : [n, ...items];
    persist(next);
    logEmployeeAction(exists ? "Market News Edit" : "Market News Create", n.title, "success", { category: "Regulatory" });
    toast.success(asDraft ? "Draft saved" : exists ? "Market news updated" : "Market news published");
  };

  const handleArchive = (n: MarketNews) => {
    const nowIso = new Date().toISOString();
    persist(items.map((x) => x.id === n.id ? { ...x, archived: true, archivedAt: nowIso, archivedBy: currentUser, updatedAt: nowIso, updatedBy: currentUser } : x));
    logEmployeeAction("Market News Archive", n.title, "success", { category: "Regulatory" });
    toast.success("Market news archived successfully");
    setArchiveTarget(null);
  };

  const handleDelete = (n: MarketNews) => {
    persist(items.filter((x) => x.id !== n.id));
    logEmployeeAction("Market News Delete", n.title, "success", { category: "Regulatory" });
    toast.success("Market news deleted");
    setDeleteTarget(null);
  };

  const handleToggleActive = (n: MarketNews) => {
    const newStatus = n.manualStatus === "Enabled" ? "Disabled" : "Enabled";
    persist(items.map((x) => x.id === n.id ? { ...x, manualStatus: newStatus, updatedAt: new Date().toISOString(), updatedBy: currentUser } : x));
    toast.success(newStatus === "Enabled" ? "Market news enabled" : "Market news disabled");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Market News</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Create and manage market updates, regulatory announcements and customer-facing market information.
          </p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }} className="gap-2">
          <Plus className="w-4 h-4" />
          Add New Message
        </Button>
      </div>

      <Card className="bg-card border-border/40 p-3">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search title, description, category..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 h-9"
            />
          </div>
          <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {NEWS_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => <SelectItem key={s} value={s}>{s === "all" ? "All Statuses" : s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={creatorFilter} onValueChange={(v) => { setCreatorFilter(v); setPage(1); }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Created By" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Creators</SelectItem>
              {creators.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex gap-1">
            <Input type="date" value={releaseFrom} onChange={(e) => setReleaseFrom(e.target.value)} className="h-9" title="Release from" />
            <Input type="date" value={releaseTo} onChange={(e) => setReleaseTo(e.target.value)} className="h-9" title="Release to" />
          </div>
        </div>
      </Card>

      <Card className="bg-card border-border/40 overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="text-xs">News</TableHead>
                <TableHead className="text-xs">Description</TableHead>
                <TableHead className="text-xs">Category</TableHead>
                <TableHead className="text-xs">Release Date</TableHead>
                <TableHead className="text-xs">Created By</TableHead>
                <TableHead className="text-xs">Updated By</TableHead>
                <TableHead className="text-xs">Valid From</TableHead>
                <TableHead className="text-xs">Valid To</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageItems.map((n) => {
                const status = computeNewsStatus(n);
                return (
                  <TableRow key={n.id} className="text-sm">
                    <TableCell className="py-2 max-w-[240px]">
                      <div className="flex items-start gap-2">
                        {n.highPriority && <AlertTriangle className="w-3.5 h-3.5 text-destructive mt-1 shrink-0" />}
                        <div className="truncate">
                          <div className="font-medium text-foreground truncate" title={n.title}>{n.title}</div>
                          {n.subject && n.subject !== n.title && (
                            <div className="text-[11px] text-muted-foreground truncate" title={n.subject}>{n.subject}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-2 max-w-[300px]">
                      <p
                        className="text-xs text-muted-foreground line-clamp-2 whitespace-normal"
                        title={n.description || "No description"}
                      >
                        {n.description || <span className="italic">No description</span>}
                      </p>
                    </TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className={`text-[11px] ${newsCategoryBadge[n.category] ?? ""}`}>{n.category}</Badge>
                    </TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap text-muted-foreground">{formatNewsDate(n.releaseDate)}</TableCell>
                    <TableCell className="py-2 text-xs whitespace-nowrap">{n.createdBy}</TableCell>
                    <TableCell className="py-2 text-xs whitespace-nowrap">{n.updatedBy}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{formatNewsDate(n.validFrom)}</TableCell>
                    <TableCell className="py-2 text-xs tabular-nums whitespace-nowrap">{formatNewsDate(n.validTo)}</TableCell>
                    <TableCell className="py-2">
                      <Badge variant="outline" className={`text-[11px] ${newsStatusBadge[status]}`}>{status}</Badge>
                    </TableCell>
                    <TableCell className="py-2">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="icon" className="w-7 h-7" title="Edit" onClick={() => { setEditing(n); setFormOpen(true); }}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="w-7 h-7"
                          title={n.manualStatus === "Enabled" ? "Disable" : "Enable"}
                          onClick={() => handleToggleActive(n)}
                        >
                          <Power className={`w-3.5 h-3.5 ${n.manualStatus === "Enabled" ? "text-emerald-600" : "text-muted-foreground"}`} />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="w-7 h-7">
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => setArchiveTarget(n)}>
                              <Archive className="w-3.5 h-3.5 mr-2" />
                              Move to Archive
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => setDeleteTarget(n)} className="text-destructive focus:text-destructive">
                              <Trash2 className="w-3.5 h-3.5 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {pageItems.length === 0 && (
                <TableRow>
                  <TableCell colSpan={10} className="text-center text-muted-foreground py-12">
                    No market news matches the current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between border-t border-border/40 px-4 py-2 text-xs text-muted-foreground">
          <div>
            Showing {pageItems.length === 0 ? 0 : pageStart + 1}–{pageStart + pageItems.length} of {filtered.length}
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

      <MarketNewsFormDrawer
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        currentUser={currentUser}
        onSave={handleSave}
      />

      <AlertDialog open={!!archiveTarget} onOpenChange={(o) => !o && setArchiveTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive this market news?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to archive this market news? It will be moved to the Archive tab and stop showing on customer dashboards.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => archiveTarget && handleArchive(archiveTarget)}>Archive</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this market news?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteTarget && handleDelete(deleteTarget)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MarketNewsPage;
