import { useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Upload, 
  Download, 
  FileSpreadsheet, 
  Info,
  Building2,
  Zap,
  CheckCircle2,
  AlertCircle,
  Users,
  Calendar,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConsumerRow, OARow, CsvValidationError, OAMatchResult } from "./types";

interface BulkUploadProps {
  onDiscomCsvUpload: (rows: ConsumerRow[], errors: CsvValidationError[]) => void;
  onOaCsvUpload: (rows: OARow[], matchResult: OAMatchResult) => void;
  discomRows: ConsumerRow[];
  oaRows: OARow[];
  discomErrors: CsvValidationError[];
  oaMatchResult: OAMatchResult | null;
}

export function BulkUpload({ 
  onDiscomCsvUpload, 
  onOaCsvUpload, 
  discomRows, 
  oaRows,
  discomErrors,
  oaMatchResult
}: BulkUploadProps) {
  const [discomFile, setDiscomFile] = useState<File | null>(null);
  const [oaFile, setOaFile] = useState<File | null>(null);
  const [isDraggingDiscom, setIsDraggingDiscom] = useState(false);
  const [isDraggingOa, setIsDraggingOa] = useState(false);

  const handleDownloadDiscomTemplate = () => {
    const link = document.createElement('a');
    link.href = '/sample_discom_billing.csv';
    link.download = 'sample_discom_billing.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("DISCOM template downloaded");
  };

  const handleDownloadOaTemplate = () => {
    const link = document.createElement('a');
    link.href = '/sample_oa_charges.csv';
    link.download = 'sample_oa_charges.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("OA template downloaded");
  };

  const parseDiscomCsv = (content: string): { rows: ConsumerRow[]; errors: CsvValidationError[] } => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) return { rows: [], errors: [] };

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const rows: ConsumerRow[] = [];
    const errors: CsvValidationError[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length < 5) continue;

      const rowNumber = i + 1;
      const consumerId = values[headers.indexOf('consumer_id')] || '';
      const billMonth = values[headers.indexOf('bill_month')] || '';
      const totalBillAmount = parseFloat(values[headers.indexOf('total_bill_amount')]) || 0;
      const tod1 = parseFloat(values[headers.indexOf('tod1_kwh')]) || 0;
      const tod2 = parseFloat(values[headers.indexOf('tod2_kwh')]) || 0;
      const tod3 = parseFloat(values[headers.indexOf('tod3_kwh')]) || 0;
      const tod4 = parseFloat(values[headers.indexOf('tod4_kwh')]) || 0;

      // Validation
      if (!consumerId) {
        errors.push({ csvType: 'discom', rowNumber, field: 'consumer_id', message: 'Missing consumer_id' });
        continue;
      }
      if (!billMonth) {
        errors.push({ csvType: 'discom', rowNumber, field: 'bill_month', message: 'Missing bill_month' });
        continue;
      }
      if (!/^\d{4}-\d{2}$/.test(billMonth)) {
        errors.push({ csvType: 'discom', rowNumber, field: 'bill_month', message: `Invalid bill_month format: ${billMonth} (expected YYYY-MM)` });
        continue;
      }
      if (isNaN(totalBillAmount) || totalBillAmount <= 0) {
        errors.push({ csvType: 'discom', rowNumber, field: 'total_bill_amount', message: 'total_bill_amount must be a positive number' });
        continue;
      }
      if (tod1 === 0 && tod2 === 0 && tod3 === 0 && tod4 === 0) {
        errors.push({ csvType: 'discom', rowNumber, message: 'All TOD values are zero or missing' });
        continue;
      }

      const row: ConsumerRow = {
        consumer_id: consumerId,
        consumer_name: values[headers.indexOf('consumer_name')] || '',
        state: values[headers.indexOf('state')] || '',
        discom: values[headers.indexOf('discom')] || '',
        consumer_category: values[headers.indexOf('consumer_category')] || '',
        voltage_level_kv: parseFloat(values[headers.indexOf('voltage_level_kv')]) || 0,
        sanctioned_load_mw: parseFloat(values[headers.indexOf('sanctioned_load_mw')]) || 0,
        bill_month: billMonth,
        total_bill_amount: totalBillAmount,
        tod1_kwh: tod1,
        tod2_kwh: tod2,
        tod3_kwh: tod3,
        tod4_kwh: tod4,
        oa_bill_uploaded: values[headers.indexOf('discom_bill_uploaded')]?.toLowerCase() === 'yes',
        oa_bill_path: '',
        discom_bill_path: '',
      };
      rows.push(row);
    }

    return { rows, errors };
  };

  const parseOaCsv = (content: string, discomData: ConsumerRow[]): { rows: OARow[]; matchResult: OAMatchResult } => {
    const lines = content.trim().split('\n');
    if (lines.length < 2) return { rows: [], matchResult: { matchedRows: [], unmatchedRows: [] } };

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
    const rows: OARow[] = [];
    const matchedRows: OARow[] = [];
    const unmatchedRows: { row: OARow; rowNumber: number; reason: string }[] = [];

    // Create lookup set for DISCOM data
    const discomLookup = new Set(discomData.map(d => `${d.consumer_id}_${d.bill_month}`));

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length < 5) continue;

      const rowNumber = i + 1;
      const consumerId = values[headers.indexOf('consumer_id')] || '';
      const billMonth = values[headers.indexOf('bill_month')] || '';

      const row: OARow = {
        trader_id: values[headers.indexOf('trader_id')] || '',
        consumer_id: consumerId,
        bill_month: billMonth,
        iex_energy_kwh: parseFloat(values[headers.indexOf('iex_energy_kwh')]) || 0,
        iex_amount: parseFloat(values[headers.indexOf('iex_amount')]) || 0,
        stu_charges: parseFloat(values[headers.indexOf('stu_charges')]) || 0,
        sldc_charges: parseFloat(values[headers.indexOf('sldc_charges')]) || 0,
        transmission_charges: parseFloat(values[headers.indexOf('transmission_charges')]) || 0,
        other_oa_charges: parseFloat(values[headers.indexOf('other_oa_charges')]) || 0,
        total_oa_amount: parseFloat(values[headers.indexOf('total_oa_amount')]) || 0,
      };
      rows.push(row);

      // Check if matching DISCOM row exists
      const key = `${consumerId}_${billMonth}`;
      if (discomLookup.has(key)) {
        matchedRows.push(row);
      } else {
        unmatchedRows.push({ row, rowNumber, reason: `No matching DISCOM row for ${consumerId} / ${billMonth}` });
      }
    }

    return { rows, matchResult: { matchedRows, unmatchedRows } };
  };

  const handleDiscomDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingDiscom(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      setDiscomFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const { rows, errors } = parseDiscomCsv(content);
        if (rows.length > 500) {
          toast.error("Maximum 500 rows allowed");
          return;
        }
        onDiscomCsvUpload(rows, errors);
        toast.success(`Loaded ${rows.length} DISCOM rows${errors.length > 0 ? ` (${errors.length} errors)` : ''}`);
      };
      reader.readAsText(file);
    } else {
      toast.error("Please upload a CSV file");
    }
  }, [onDiscomCsvUpload]);

  const handleDiscomSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.endsWith('.csv')) {
      setDiscomFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const { rows, errors } = parseDiscomCsv(content);
        if (rows.length > 500) {
          toast.error("Maximum 500 rows allowed");
          return;
        }
        onDiscomCsvUpload(rows, errors);
        toast.success(`Loaded ${rows.length} DISCOM rows${errors.length > 0 ? ` (${errors.length} errors)` : ''}`);
      };
      reader.readAsText(file);
    }
  };

  const handleOaDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOa(false);
    
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith('.csv')) {
      setOaFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const { rows, matchResult } = parseOaCsv(content, discomRows);
        onOaCsvUpload(rows, matchResult);
        toast.success(`Loaded ${rows.length} OA rows (${matchResult.matchedRows.length} matched)`);
      };
      reader.readAsText(file);
    } else {
      toast.error("Please upload a CSV file");
    }
  }, [discomRows, onOaCsvUpload]);

  const handleOaSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.endsWith('.csv')) {
      setOaFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const { rows, matchResult } = parseOaCsv(content, discomRows);
        onOaCsvUpload(rows, matchResult);
        toast.success(`Loaded ${rows.length} OA rows (${matchResult.matchedRows.length} matched)`);
      };
      reader.readAsText(file);
    }
  };

  // Summary calculations
  const summary = useMemo(() => {
    const consumers = new Set(discomRows.map(r => r.consumer_id)).size;
    const months = new Set(discomRows.map(r => r.bill_month)).size;
    const skippedRows = discomErrors.length;
    const oaMatched = oaMatchResult?.matchedRows.length || 0;
    const oaTotal = oaRows.length;
    return { consumers, months, skippedRows, oaMatched, oaTotal };
  }, [discomRows, discomErrors, oaRows, oaMatchResult]);

  return (
    <Card className="bg-card border-border/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Upload className="w-5 h-5 text-secondary" />
          Upload Consumer Data (Bulk)
        </CardTitle>
        <CardDescription>
          Upload DISCOM billing CSV (mandatory) and OA charges CSV (optional)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Template Downloads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between bg-muted/30 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <Building2 className="w-8 h-8 text-blue-500" />
              <div>
                <p className="font-medium text-sm">DISCOM Template</p>
                <p className="text-xs text-muted-foreground">Consumer billing data</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handleDownloadDiscomTemplate}>
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
          <div className="flex items-center justify-between bg-muted/30 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <Zap className="w-8 h-8 text-amber-500" />
              <div>
                <p className="font-medium text-sm">OA Charges Template</p>
                <p className="text-xs text-muted-foreground">Open Access billing</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handleDownloadOaTemplate}>
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
          </div>
        </div>

        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/20 rounded-lg p-3">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Each row = one consumer × one month. DISCOM CSV is required. OA CSV is optional but must match consumer_id + bill_month.</span>
        </div>

        {/* Dual CSV Upload Zones */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* DISCOM CSV Upload */}
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-500" />
              DISCOM Billing CSV 
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Required</Badge>
            </Label>
            <div
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                isDraggingDiscom ? 'border-blue-500 bg-blue-500/10' : 
                discomFile ? 'border-blue-500/60 bg-blue-500/5' : 'border-border/60 hover:border-blue-500/60'
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDraggingDiscom(true); }}
              onDragLeave={() => setIsDraggingDiscom(false)}
              onDrop={handleDiscomDrop}
              onClick={() => document.getElementById('discom-csv-input')?.click()}
            >
              <input
                id="discom-csv-input"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleDiscomSelect}
              />
              {discomFile ? (
                <div className="flex items-center justify-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-blue-500" />
                  <div className="text-left">
                    <p className="font-medium text-sm">{discomFile.name}</p>
                    <p className="text-xs text-muted-foreground">{discomRows.length} rows loaded</p>
                  </div>
                </div>
              ) : (
                <>
                  <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 text-blue-500/60" />
                  <p className="text-sm font-medium mb-1">Drop DISCOM CSV here</p>
                  <p className="text-xs text-muted-foreground">or click to browse</p>
                </>
              )}
            </div>
          </div>

          {/* OA CSV Upload */}
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              OA Charges CSV
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Optional</Badge>
            </Label>
            <div
              className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                isDraggingOa ? 'border-amber-500 bg-amber-500/10' : 
                oaFile ? 'border-amber-500/60 bg-amber-500/5' : 'border-border/60 hover:border-amber-500/60'
              } ${discomRows.length === 0 ? 'opacity-50 pointer-events-none' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setIsDraggingOa(true); }}
              onDragLeave={() => setIsDraggingOa(false)}
              onDrop={handleOaDrop}
              onClick={() => discomRows.length > 0 && document.getElementById('oa-csv-input')?.click()}
            >
              <input
                id="oa-csv-input"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleOaSelect}
              />
              {oaFile ? (
                <div className="flex items-center justify-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-amber-500" />
                  <div className="text-left">
                    <p className="font-medium text-sm">{oaFile.name}</p>
                    <p className="text-xs text-muted-foreground">{oaRows.length} rows loaded</p>
                  </div>
                </div>
              ) : (
                <>
                  <FileSpreadsheet className="w-8 h-8 mx-auto mb-2 text-amber-500/60" />
                  <p className="text-sm font-medium mb-1">Drop OA CSV here</p>
                  <p className="text-xs text-muted-foreground">
                    {discomRows.length === 0 ? 'Upload DISCOM CSV first' : 'or click to browse'}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Summary Badges */}
        {discomRows.length > 0 && (
          <div className="flex flex-wrap gap-3 pt-2">
            <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1.5">
              <Users className="w-3.5 h-3.5" />
              Consumers: {summary.consumers}
            </Badge>
            <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5" />
              Months: {summary.months}
            </Badge>
            {summary.skippedRows > 0 && (
              <Badge variant="destructive" className="flex items-center gap-1.5 px-3 py-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                Rows Skipped: {summary.skippedRows}
              </Badge>
            )}
            {oaRows.length > 0 && (
              <Badge variant="secondary" className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 text-amber-600 border-amber-500/30">
                <Zap className="w-3.5 h-3.5" />
                OA Matched: {summary.oaMatched} / {summary.oaTotal}
              </Badge>
            )}
          </div>
        )}

        {/* DISCOM Preview Table */}
        {discomRows.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-500" />
              DISCOM CSV Preview (first 10 rows)
            </Label>
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-xs">Consumer</TableHead>
                      <TableHead className="text-xs">State</TableHead>
                      <TableHead className="text-xs">DISCOM</TableHead>
                      <TableHead className="text-xs">Month</TableHead>
                      <TableHead className="text-xs text-right">Bill (₹)</TableHead>
                      <TableHead className="text-xs text-right">Total kWh</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discomRows.slice(0, 10).map((row, idx) => (
                      <TableRow key={idx} className="text-xs">
                        <TableCell className="font-medium">{row.consumer_name || row.consumer_id}</TableCell>
                        <TableCell>{row.state}</TableCell>
                        <TableCell>{row.discom}</TableCell>
                        <TableCell>{row.bill_month}</TableCell>
                        <TableCell className="text-right">₹{row.total_bill_amount.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{(row.tod1_kwh + row.tod2_kwh + row.tod3_kwh + row.tod4_kwh).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {discomRows.length > 10 && (
                <div className="px-4 py-2 bg-muted/20 text-xs text-muted-foreground text-center">
                  + {discomRows.length - 10} more rows
                </div>
              )}
            </div>
          </div>
        )}

        {/* OA Preview Table */}
        {oaRows.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              OA CSV Preview (first 10 rows)
            </Label>
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-xs">Consumer ID</TableHead>
                      <TableHead className="text-xs">Month</TableHead>
                      <TableHead className="text-xs text-right">IEX kWh</TableHead>
                      <TableHead className="text-xs text-right">IEX Amount</TableHead>
                      <TableHead className="text-xs text-right">Total OA (₹)</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {oaRows.slice(0, 10).map((row, idx) => {
                      const isMatched = oaMatchResult?.matchedRows.some(
                        m => m.consumer_id === row.consumer_id && m.bill_month === row.bill_month
                      );
                      return (
                        <TableRow key={idx} className="text-xs">
                          <TableCell className="font-medium">{row.consumer_id}</TableCell>
                          <TableCell>{row.bill_month}</TableCell>
                          <TableCell className="text-right">{row.iex_energy_kwh.toLocaleString()}</TableCell>
                          <TableCell className="text-right">₹{row.iex_amount.toLocaleString()}</TableCell>
                          <TableCell className="text-right">₹{row.total_oa_amount.toLocaleString()}</TableCell>
                          <TableCell>
                            {isMatched ? (
                              <Badge variant="secondary" className="text-[10px] bg-green-500/10 text-green-600">Matched</Badge>
                            ) : (
                              <Badge variant="destructive" className="text-[10px]">Unmatched</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              {oaRows.length > 10 && (
                <div className="px-4 py-2 bg-muted/20 text-xs text-muted-foreground text-center">
                  + {oaRows.length - 10} more rows
                </div>
              )}
            </div>
          </div>
        )}

        {/* Validation Errors */}
        {discomErrors.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2 text-destructive">
              <AlertCircle className="w-4 h-4" />
              DISCOM CSV Errors ({discomErrors.length})
            </Label>
            <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3 max-h-32 overflow-y-auto space-y-1">
              {discomErrors.slice(0, 5).map((err, idx) => (
                <p key={idx} className="text-xs text-destructive">
                  Row {err.rowNumber}: {err.message}
                </p>
              ))}
              {discomErrors.length > 5 && (
                <p className="text-xs text-muted-foreground">+ {discomErrors.length - 5} more errors</p>
              )}
            </div>
          </div>
        )}

        {/* Unmatched OA Rows */}
        {oaMatchResult && oaMatchResult.unmatchedRows.length > 0 && (
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2 text-amber-600">
              <AlertTriangle className="w-4 h-4" />
              Unmatched OA Rows ({oaMatchResult.unmatchedRows.length})
            </Label>
            <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-3 max-h-32 overflow-y-auto space-y-1">
              {oaMatchResult.unmatchedRows.slice(0, 5).map((item, idx) => (
                <p key={idx} className="text-xs text-amber-600">
                  Row {item.rowNumber}: {item.reason}
                </p>
              ))}
              {oaMatchResult.unmatchedRows.length > 5 && (
                <p className="text-xs text-muted-foreground">+ {oaMatchResult.unmatchedRows.length - 5} more unmatched</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
