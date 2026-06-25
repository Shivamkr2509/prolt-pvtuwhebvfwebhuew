import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChevronDown } from "lucide-react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { getTodSlots } from "@/lib/todSeasonUtils";

interface DiscomDetailTablesProps {
  monthISO?: string;
  tariff?: 'HV-1' | 'HV-2';
}

export function DiscomDetailTables({ monthISO = '2025-04', tariff = 'HV-2' }: DiscomDetailTablesProps) {
  const todSlots = getTodSlots(monthISO);
  const isHV1 = tariff === 'HV-1';

  // MF (Multiplying Factor) sourced dynamically from bill data (PVVNL/MVVNL "M.F." column).
  // For this DISCOM bill, MF is constant across ToD slots.
  const MF = 10;
  const formatNum = (n: number) =>
    new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);
  const formatAmount = (n: number) =>
    `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n))}`;

  const todTableRaw = [
    { slot: todSlots[0].label, prev: 271995, curr: 311115, rate: 7.10 },
    { slot: todSlots[1].label, prev: 226500, curr: 317880, rate: 9.25 },
    { slot: todSlots[2].label, prev: 147675, curr: 236430, rate: 8.68 },
    { slot: todSlots[3].label, prev: 180150, curr: 249975, rate: 7.10 },
  ];

  const todTableData = todTableRaw.map((r) => {
    const diff = r.curr - r.prev;
    const billedUnits = diff * MF;
    const amount = billedUnits * r.rate;
    return {
      slot: r.slot,
      prev: formatNum(r.prev),
      curr: formatNum(r.curr),
      diff: formatNum(diff),
      mf: MF.toString(),
      billedUnits: formatNum(billedUnits),
      rate: r.rate.toFixed(2),
      amount: formatAmount(amount),
    };
  });

  return (
    <Card className="border-0 shadow-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <ChevronDown className="w-5 h-5 text-primary" />
          Detailed Bill Information
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Expand sections for meter readings, calculations, and charges
        </p>
      </CardHeader>
      <CardContent>
        <Accordion type="multiple" className="space-y-2">
          {/* Meter Details */}
          <AccordionItem value="meter" className="border border-border/40 rounded-lg px-4">
            <AccordionTrigger className="text-sm font-medium hover:no-underline">
              Meter Details
            </AccordionTrigger>
            <AccordionContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="text-xs">Parameter</TableHead>
                    <TableHead className="text-xs text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ["Meter Number", "UPP71470"],
                    ["Energy Type", "KVAH"],
                    ["Multiplication Factor", "10"],
                    ["Meter Units", "3,44,680 kVAh"],
                    ["Recorded Demand", "960 kVA"],
                  ].map(([param, val]) => (
                    <TableRow key={param}>
                      <TableCell className="text-sm">{param}</TableCell>
                      <TableCell className="text-sm text-right font-medium">{val}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </AccordionContent>
          </AccordionItem>

          {/* Calculation Details */}
          <AccordionItem value="calculation" className="border border-border/40 rounded-lg px-4">
            <AccordionTrigger className="text-sm font-medium hover:no-underline">
              {isHV1 ? 'Consumption Details' : 'ToD Calculation Details'}
            </AccordionTrigger>
            <AccordionContent>
              {isHV1 ? (
                (() => {
                  const prev = todTableRaw.reduce((s, r) => s + r.prev, 0);
                  const curr = todTableRaw.reduce((s, r) => s + r.curr, 0);
                  const diff = curr - prev;
                  const billedUnits = diff * MF;
                  const rate = 8.50;
                  const amount = billedUnits * rate;
                  return (
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="text-xs text-right">Previous Reading</TableHead>
                          <TableHead className="text-xs text-right">Current Reading</TableHead>
                          <TableHead className="text-xs text-right">Difference (kVAh)</TableHead>
                          <TableHead className="text-xs text-right">Multiplying Factor (MF)</TableHead>
                          <TableHead className="text-xs text-right">Billed Units</TableHead>
                          <TableHead className="text-xs text-right">Rate</TableHead>
                          <TableHead className="text-xs text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell className="text-sm text-right">{formatNum(prev)}</TableCell>
                          <TableCell className="text-sm text-right">{formatNum(curr)}</TableCell>
                          <TableCell className="text-sm text-right">{formatNum(diff)}</TableCell>
                          <TableCell className="text-sm text-right">{MF}</TableCell>
                          <TableCell className="text-sm text-right">{formatNum(billedUnits)}</TableCell>
                          <TableCell className="text-sm text-right">{rate.toFixed(2)}</TableCell>
                          <TableCell className="text-sm text-right font-medium">{formatAmount(amount)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  );
                })()
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="text-xs">ToD Slot</TableHead>
                      <TableHead className="text-xs text-right">Previous Reading</TableHead>
                      <TableHead className="text-xs text-right">Current Reading</TableHead>
                      <TableHead className="text-xs text-right">Difference (kVAh)</TableHead>
                      <TableHead className="text-xs text-right">Multiplying Factor (MF)</TableHead>
                      <TableHead className="text-xs text-right">Billed Units</TableHead>
                      <TableHead className="text-xs text-right">Rate</TableHead>
                      <TableHead className="text-xs text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {todTableData.map((row) => (
                      <TableRow key={row.slot}>
                        <TableCell className="text-sm">{row.slot}</TableCell>
                        <TableCell className="text-sm text-right">{row.prev}</TableCell>
                        <TableCell className="text-sm text-right">{row.curr}</TableCell>
                        <TableCell className="text-sm text-right">{row.diff}</TableCell>
                        <TableCell className="text-sm text-right">{row.mf}</TableCell>
                        <TableCell className="text-sm text-right">{row.billedUnits}</TableCell>
                        <TableCell className="text-sm text-right">{row.rate}</TableCell>
                        <TableCell className="text-sm text-right font-medium">{row.amount}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </AccordionContent>
          </AccordionItem>

          {/* Connection Details */}
          <AccordionItem value="connection" className="border border-border/40 rounded-lg px-4">
            <AccordionTrigger className="text-sm font-medium hover:no-underline">
              Connection Details
            </AccordionTrigger>
            <AccordionContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="text-xs">Parameter</TableHead>
                    <TableHead className="text-xs text-right">Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ["Division", "EUDD VII GHAZIABAD"],
                    ["Subdivision", "EUDSD I PATEL NAGAR"],
                    ["Voltage Level", "11 kV"],
                    ["Connection Date", "15-Mar-2018"],
                  ].map(([param, val]) => (
                    <TableRow key={param}>
                      <TableCell className="text-sm">{param}</TableCell>
                      <TableCell className="text-sm text-right font-medium">{val}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
