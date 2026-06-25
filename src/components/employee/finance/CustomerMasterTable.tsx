import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Eye } from "lucide-react";
import type { CustomerRecord } from "@/lib/employeeMockData";
import { cn } from "@/lib/utils";

interface Props {
  customers: CustomerRecord[];
}

const overdueColor = (days: number) => {
  if (days === 0) return "text-green-500";
  if (days <= 15) return "text-green-500";
  if (days <= 30) return "text-warning";
  return "text-destructive";
};

const CustomerMasterTable = ({ customers }: Props) => {
  const navigate = useNavigate();

  return (
    <Card className="overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Company Name</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Business Type</TableHead>
            <TableHead className="text-right">Load (kVA)</TableHead>
            <TableHead className="text-right">Balance (₹)</TableHead>
            <TableHead className="text-right">Overdue</TableHead>
            <TableHead className="w-[80px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {customers.map(c => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">{c.companyName}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{c.location}</TableCell>
              <TableCell><Badge variant="outline" className="text-xs">{c.businessType}</Badge></TableCell>
              <TableCell className="text-right tabular-nums">{c.sanctionedLoadKVA.toLocaleString()}</TableCell>
              <TableCell className={cn("text-right tabular-nums font-medium", c.balanceAmount < 0 ? "text-destructive" : "text-green-500")}>
                {c.balanceAmount < 0 ? `-₹${Math.abs(c.balanceAmount).toLocaleString()}` : c.balanceAmount === 0 ? "—" : `₹${c.balanceAmount.toLocaleString()}`}
              </TableCell>
              <TableCell className={cn("text-right tabular-nums font-medium", overdueColor(c.overdueDays))}>
                {c.overdueDays > 0 ? `${c.overdueDays}d` : "—"}
              </TableCell>
              <TableCell>
                <Button size="sm" variant="outline" onClick={() => navigate(`/employee/finance/customer/${c.id}`)} className="h-7 text-xs">
                  <Eye className="w-3 h-3 mr-1" /> View
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
};

export default CustomerMasterTable;
