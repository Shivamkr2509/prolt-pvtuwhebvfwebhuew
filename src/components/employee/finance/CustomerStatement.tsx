import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Zap, IndianRupee, TrendingUp } from "lucide-react";
import { getTransactionsForMonth, getSavingsForMonth } from "@/lib/employeeMockData";
import { format } from "date-fns";

interface Props {
  customerId: string;
  customerName: string;
}

const months = [
  { value: "2026-01", label: "January 2026" },
  { value: "2025-12", label: "December 2025" },
  { value: "2025-11", label: "November 2025" },
  { value: "2025-10", label: "October 2025" },
];

const CustomerStatement = ({ customerId, customerName }: Props) => {
  const [month, setMonth] = useState(months[0].value);
  const txns = useMemo(() => getTransactionsForMonth(customerId, month), [customerId, month]);
  const savings = getSavingsForMonth(customerId, month);

  const totalMU = txns.reduce((s, t) => s + t.energyUnitsMU, 0);
  const totalAmount = txns.reduce((s, t) => s + t.totalAmount, 0);

  const kpis = [
    { label: "Total Energy", value: `${totalMU.toFixed(3)} MU`, icon: Zap, color: "text-secondary" },
    { label: "Total Amount", value: `₹${totalAmount.toLocaleString()}`, icon: IndianRupee, color: "text-foreground" },
    { label: "Total Savings", value: `₹${savings.toLocaleString()}`, icon: TrendingUp, color: "text-green-500" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h3 className="text-lg font-semibold text-foreground">Monthly Statement</h3>
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            {months.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {kpis.map(k => (
          <Card key={k.label} className="p-4 flex items-center gap-3">
            <k.icon className={`w-5 h-5 ${k.color}`} />
            <div>
              <div className="text-xs text-muted-foreground">{k.label}</div>
              <div className="text-lg font-bold tabular-nums">{k.value}</div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>IEX Transaction ID</TableHead>
              <TableHead className="text-right">Energy (MU)</TableHead>
              <TableHead className="text-right">Amount (₹)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {txns.map(t => (
              <TableRow key={t.id}>
                <TableCell className="tabular-nums text-sm">{format(new Date(t.date), "dd MMM yyyy")}</TableCell>
                <TableCell className="font-mono text-xs">{t.iexTransactionId}</TableCell>
                <TableCell className="text-right tabular-nums">{t.energyUnitsMU.toFixed(4)}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">₹{t.totalAmount.toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
};

export default CustomerStatement;
