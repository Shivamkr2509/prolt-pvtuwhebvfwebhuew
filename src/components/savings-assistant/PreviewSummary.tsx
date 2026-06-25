import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileCheck, ArrowLeft, Calculator } from "lucide-react";
import { PreviewItem, ConsumerMetadata } from "./types";
import { formatCurrency } from "@/lib/calculatorUtils";

interface PreviewSummaryProps {
  items: PreviewItem[];
  onBack: () => void;
  onConfirm: () => void;
  usesOA?: boolean;
  metadata?: ConsumerMetadata;
}

const HV1_CATEGORY_LABEL: Record<string, string> = {
  a: "Commercial / Private Institutions / Non-Domestic Bulk Power",
  b: "Public Institutions / Societies / Residential Colonies",
};

export function PreviewSummary({ items, onBack, onConfirm, usesOA = false, metadata }: PreviewSummaryProps) {
  const tariff = metadata?.tariff || 'hv2';
  const isHv1 = tariff === 'hv1';

  const totalKwh = items.reduce((sum, item) => sum + item.totalKwh, 0);
  const totalBill = items.reduce((sum, item) => sum + (item.totalBill || 0), 0);
  const totalOaKwh = items.reduce((sum, item) => sum + item.oaTotalKwh, 0);
  const totalOaBill = items.reduce((sum, item) => sum + (item.oaBill || 0), 0);

  const totalMbu = items.reduce((sum, item) => sum + (item.monthlyBilledUnits || 0), 0);
  const totalEstimated = items.reduce((sum, item) => sum + (item.estimatedBill || 0), 0);

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        onClick={onBack}
        className="gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" />
        Edit Inputs
      </Button>

      <Card className="border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-accent" />
            Preview Summary
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Review your data before running the savings analysis
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {isHv1 && metadata && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 bg-muted/30 rounded-lg text-xs">
              <div>
                <p className="text-muted-foreground">Tariff</p>
                <p className="font-semibold">HV-1</p>
              </div>
              <div>
                <p className="text-muted-foreground">Consumer Category</p>
                <p className="font-semibold">
                  {metadata.hv1Category ? `Category ${metadata.hv1Category.toUpperCase()}` : '—'}
                </p>
                {metadata.hv1Category && (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {HV1_CATEGORY_LABEL[metadata.hv1Category]}
                  </p>
                )}
              </div>
              <div>
                <p className="text-muted-foreground">Voltage Level</p>
                <p className="font-semibold">{metadata.voltageLevel} kV</p>
              </div>
              <div>
                <p className="text-muted-foreground">Sanctioned Load</p>
                <p className="font-semibold">{metadata.sanctionedLoad} MW</p>
              </div>
            </div>
          )}

          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Month</TableHead>
                  {isHv1 ? (
                    <>
                      <TableHead className="text-right">Monthly Billed Units (kVAh)</TableHead>
                      <TableHead className="text-right">Peak Demand</TableHead>
                      <TableHead className="text-right">Total Bill</TableHead>
                      <TableHead className="text-right">Estimated Bill</TableHead>
                    </>
                  ) : (
                    <>
                      <TableHead className="text-right">DISCOM kWh</TableHead>
                      {usesOA && <TableHead className="text-right">OA kWh</TableHead>}
                      <TableHead className="text-right">DISCOM Bill</TableHead>
                      {usesOA && <TableHead className="text-right">OA Bill</TableHead>}
                      <TableHead className="text-right">Peak Demand</TableHead>
                    </>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{item.month}</TableCell>
                    {isHv1 ? (
                      <>
                        <TableCell className="text-right font-mono">
                          {(item.monthlyBilledUnits || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {item.peakDemand ? `${item.peakDemand.toLocaleString()} ${item.peakDemandUnit.toUpperCase()}` : '—'}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {item.totalBill ? formatCurrency(item.totalBill) : '—'}
                        </TableCell>
                        <TableCell className="text-right font-mono">
                          {item.estimatedBill ? formatCurrency(item.estimatedBill) : '—'}
                        </TableCell>
                      </>

                    ) : (
                      <>
                        <TableCell className="text-right font-mono">
                          {item.totalKwh.toLocaleString()}
                        </TableCell>
                        {usesOA && (
                          <TableCell className="text-right font-mono">
                            {item.oaTotalKwh.toLocaleString()}
                          </TableCell>
                        )}
                        <TableCell className="text-right font-mono">
                          {item.totalBill ? formatCurrency(item.totalBill) : '—'}
                        </TableCell>
                        {usesOA && (
                          <TableCell className="text-right font-mono">
                            {item.oaBill ? formatCurrency(item.oaBill) : '—'}
                          </TableCell>
                        )}
                        <TableCell className="text-right font-mono">
                          {item.peakDemand ? `${item.peakDemand.toLocaleString()} ${item.peakDemandUnit.toUpperCase()}` : '—'}
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Totals */}
          <div className="flex flex-wrap justify-between items-center gap-4 p-4 bg-muted/30 rounded-lg">
            {isHv1 ? (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">Total Monthly Billed Units</p>
                  <p className="text-xl font-semibold font-mono">{totalMbu.toLocaleString()} kVAh</p>
                </div>
                {totalBill > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground">Total Bill Amount</p>
                    <p className="text-xl font-semibold font-mono">{formatCurrency(totalBill)}</p>
                  </div>
                )}
                {totalEstimated > 0 && (
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">Total Estimated Bill</p>
                    <p className="text-xl font-semibold font-mono">{formatCurrency(totalEstimated)}</p>
                  </div>
                )}
              </>

            ) : (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">DISCOM Consumption</p>
                  <p className="text-xl font-semibold font-mono">{totalKwh.toLocaleString()} kWh</p>
                </div>
                {usesOA && totalOaKwh > 0 && (
                  <div>
                    <p className="text-sm text-muted-foreground">OA Consumption</p>
                    <p className="text-xl font-semibold font-mono">{totalOaKwh.toLocaleString()} kWh</p>
                  </div>
                )}
                {totalBill > 0 && (
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">DISCOM Bills</p>
                    <p className="text-xl font-semibold font-mono">{formatCurrency(totalBill)}</p>
                  </div>
                )}
                {usesOA && totalOaBill > 0 && (
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">OA Bills</p>
                    <p className="text-xl font-semibold font-mono">{formatCurrency(totalOaBill)}</p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={onBack}
              className="flex-1"
            >
              Edit Inputs
            </Button>
            <Button
              onClick={onConfirm}
              className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground gap-2"
            >
              <Calculator className="w-4 h-4" />
              Confirm & Calculate
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
