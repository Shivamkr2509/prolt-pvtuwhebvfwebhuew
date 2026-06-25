import { useMemo, useState, useSyncExternalStore } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import {
  Download,
  FileText,
  Search,
  Folder,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import {
  getAllWorkflows,
  subscribeWorkflow,
  DOC_CATEGORY_LABELS,
  type WorkflowDoc,
  type WorkflowDocCategory,
} from "@/lib/crmWorkflowStore";
import { toast } from "sonner";

interface FlatDoc extends WorkflowDoc {
  ticketId: string;
  customerName: string;
}

const CATEGORIES: WorkflowDocCategory[] = [
  "proposal",
  "approved_proposal",
  "kyc",
  "vendor_registration",
  "purchase_order",
  "purchase_invoice",
  "transaction",
  "authorization",
  "compliance",
  "installation",
];

function statusBadge(status?: WorkflowDoc["status"]) {
  if (status === "approved")
    return (
      <Badge className="bg-accent/15 text-accent border-accent/30">
        <CheckCircle2 className="w-3 h-3 mr-1" /> Approved
      </Badge>
    );
  if (status === "rejected")
    return (
      <Badge variant="destructive">
        <XCircle className="w-3 h-3 mr-1" /> Rejected
      </Badge>
    );
  return (
    <Badge variant="secondary">
      <Clock className="w-3 h-3 mr-1" /> Pending
    </Badge>
  );
}

function formatSize(bytes: number) {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function CRMDocumentRepository() {
  const snapshot = useSyncExternalStore(
    subscribeWorkflow,
    () => JSON.stringify(getAllWorkflows().map((w) => [w.ticketId, w.updatedAt])),
    () => "[]"
  );

  const allDocs: FlatDoc[] = useMemo(() => {
    void snapshot;
    const wfs = getAllWorkflows();
    const docs: FlatDoc[] = [];
    wfs.forEach((wf) => {
      wf.docs.forEach((d) =>
        docs.push({ ...d, ticketId: wf.ticketId, customerName: wf.customerName })
      );
    });
    return docs.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
  }, [snapshot]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<WorkflowDocCategory | "all">("all");
  const [ticket, setTicket] = useState<string>("all");

  const uniqueTickets = useMemo(
    () =>
      Array.from(
        new Map(allDocs.map((d) => [d.ticketId, d.customerName])).entries()
      ),
    [allDocs]
  );

  const filtered = useMemo(() => {
    return allDocs.filter((d) => {
      if (category !== "all" && d.category !== category) return false;
      if (ticket !== "all" && d.ticketId !== ticket) return false;
      if (search) {
        const s = search.toLowerCase();
        if (
          !d.fileName.toLowerCase().includes(s) &&
          !d.customerName.toLowerCase().includes(s) &&
          !d.ticketId.toLowerCase().includes(s) &&
          !d.label.toLowerCase().includes(s)
        )
          return false;
      }
      return true;
    });
  }, [allDocs, search, category, ticket]);

  const stats = useMemo(() => {
    const byCat = new Map<WorkflowDocCategory, number>();
    allDocs.forEach((d) => byCat.set(d.category, (byCat.get(d.category) ?? 0) + 1));
    return {
      total: allDocs.length,
      pending: allDocs.filter((d) => !d.status || d.status === "pending").length,
      approved: allDocs.filter((d) => d.status === "approved").length,
      rejected: allDocs.filter((d) => d.status === "rejected").length,
      byCat,
    };
  }, [allDocs]);

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">CRM Document Repository</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Centralized view of every document collected across customer onboarding workflows.
          </p>
        </div>
        <Badge variant="outline" className="text-xs">
          {stats.total} documents
        </Badge>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Documents", value: stats.total, icon: FileText, tone: "text-foreground" },
          { label: "Pending Review", value: stats.pending, icon: Clock, tone: "text-secondary" },
          { label: "Approved", value: stats.approved, icon: CheckCircle2, tone: "text-accent" },
          { label: "Rejected", value: stats.rejected, icon: XCircle, tone: "text-destructive" },
        ].map((k) => (
          <Card key={k.label} className="p-4 flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center">
              <k.icon className={`w-4 h-4 ${k.tone}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{k.label}</p>
              <p className="text-xl font-semibold tabular-nums">{k.value}</p>
            </div>
          </Card>
        ))}
      </div>

      {/* Category quick filters */}
      <Card className="p-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge
            variant={category === "all" ? "default" : "outline"}
            className="cursor-pointer"
            onClick={() => setCategory("all")}
          >
            <Folder className="w-3 h-3 mr-1" /> All ({allDocs.length})
          </Badge>
          {CATEGORIES.map((c) => {
            const count = stats.byCat.get(c) ?? 0;
            if (count === 0) return null;
            return (
              <Badge
                key={c}
                variant={category === c ? "default" : "outline"}
                className="cursor-pointer"
                onClick={() => setCategory(c)}
              >
                {DOC_CATEGORY_LABELS[c]} ({count})
              </Badge>
            );
          })}
        </div>
      </Card>

      {/* Filters + Table */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by file, customer, or ticket…"
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={ticket} onValueChange={setTicket}>
            <SelectTrigger className="w-full md:w-[260px]">
              <SelectValue placeholder="Customer ticket" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All customers</SelectItem>
              {uniqueTickets.map(([id, name]) => (
                <SelectItem key={id} value={id}>
                  {name} — {id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Document</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Customer / Ticket</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-sm text-muted-foreground py-10">
                    No documents found. Upload documents via the Onboarding Workflow Manager to populate this repository.
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-sm font-medium">{d.label}</p>
                        <p className="text-xs text-muted-foreground truncate max-w-[260px]">
                          {d.fileName} · {formatSize(d.fileSize)}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {DOC_CATEGORY_LABELS[d.category]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{d.customerName}</p>
                    <p className="text-xs text-muted-foreground">{d.ticketId}</p>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {format(new Date(d.uploadedAt), "MMM d, yyyy · h:mm a")}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs capitalize">
                      {d.uploadedBy}
                    </Badge>
                  </TableCell>
                  <TableCell>{statusBadge(d.status)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toast.success(`Downloading ${d.fileName} (mock)`)}
                    >
                      <Download className="w-3.5 h-3.5 mr-1" /> Download
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
