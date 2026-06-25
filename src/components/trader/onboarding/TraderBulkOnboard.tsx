import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ArrowLeft, Upload, FileSpreadsheet, AlertCircle, CheckCircle, FileText, Folder } from "lucide-react";
import { TraderCustomer, TraderCustomerMonth, BulkUploadValidationResult } from "../types";
import { toast } from "@/hooks/use-toast";

interface TraderBulkOnboardProps {
  onBack: () => void;
  onConfirm: (customers: TraderCustomer[]) => void;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

export function TraderBulkOnboard({ onBack, onConfirm }: TraderBulkOnboardProps) {
  const [customerMonthsCsv, setCustomerMonthsCsv] = useState<File | null>(null);
  const [discomBillFiles, setDiscomBillFiles] = useState<File[]>([]);
  const [oaBillFiles, setOaBillFiles] = useState<File[]>([]);
  const [oaDailyFiles, setOaDailyFiles] = useState<File[]>([]);
  const [validationResult, setValidationResult] = useState<BulkUploadValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const parseCustomerMonthsCsv = useCallback(async (file: File): Promise<BulkUploadValidationResult> => {
    const text = await file.text();
    const lines = text.trim().split('\n');
    
    if (lines.length < 2) {
      return {
        isValid: false,
        totalRows: 0,
        consumersDetected: 0,
        monthsDetected: 0,
        errors: [{ row: 0, message: "CSV file is empty or has no data rows" }],
        parsedData: [],
      };
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const requiredHeaders = ['trader_customer_id', 'month', 'month_total_bill_amount'];
    const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
    
    if (missingHeaders.length > 0) {
      return {
        isValid: false,
        totalRows: 0,
        consumersDetected: 0,
        monthsDetected: 0,
        errors: [{ row: 0, message: `Missing required headers: ${missingHeaders.join(', ')}` }],
        parsedData: [],
      };
    }

    const errors: { row: number; message: string }[] = [];
    const customersMap = new Map<string, TraderCustomer>();

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length < headers.length) {
        errors.push({ row: i + 1, message: "Incomplete row data" });
        continue;
      }

      const getValue = (header: string) => {
        const idx = headers.indexOf(header);
        return idx >= 0 ? values[idx] : '';
      };

      const customerId = getValue('trader_customer_id');
      const month = getValue('month');
      const billAmount = parseFloat(getValue('month_total_bill_amount')) || 0;

      if (!customerId) {
        errors.push({ row: i + 1, message: "Missing trader_customer_id" });
        continue;
      }

      if (!month || !/^\d{4}-\d{2}$/.test(month)) {
        errors.push({ row: i + 1, message: "Invalid month format (expected YYYY-MM)" });
        continue;
      }

      // Create month entry
      const monthEntry: TraderCustomerMonth = {
        id: generateId(),
        month,
        totalBillAmount: billAmount,
        billedUnitsKwh: parseFloat(getValue('billed_units_kwh')) || 0,
        tod1Kwh: parseFloat(getValue('tod1_kwh')) || 0,
        tod2Kwh: parseFloat(getValue('tod2_kwh')) || 0,
        tod3Kwh: parseFloat(getValue('tod3_kwh')) || 0,
        tod4Kwh: parseFloat(getValue('tod4_kwh')) || 0,
        avgDailyDemandKw: parseFloat(getValue('avg_daily_demand_kw')) || 0,
        discomBillFilename: getValue('discom_bill_filename'),
        oaBillFilename: getValue('oa_bill_filename'),
        oaDailyCsvFilename: getValue('oa_daily_csv_filename'),
      };

      // Add or update customer
      if (customersMap.has(customerId)) {
        const existing = customersMap.get(customerId)!;
        existing.months.push(monthEntry);
      } else {
        customersMap.set(customerId, {
          id: generateId(),
          customerId,
          consumerName: getValue('consumer_name') || customerId,
          state: getValue('state') || 'UP',
          discom: getValue('discom') || 'DVVNL',
          category: getValue('consumer_category') || 'Industrial',
          voltageLevel: getValue('voltage_level_kv') || '11',
          sanctionedLoadMw: parseFloat(getValue('sanctioned_load_mw')) || 0,
          months: [monthEntry],
        });
      }
    }

    const parsedData = Array.from(customersMap.values());
    const totalMonths = parsedData.reduce((sum, c) => sum + c.months.length, 0);

    return {
      isValid: errors.length === 0,
      totalRows: lines.length - 1,
      consumersDetected: parsedData.length,
      monthsDetected: totalMonths,
      errors,
      parsedData,
    };
  }, []);

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCustomerMonthsCsv(file);
    setIsValidating(true);

    try {
      const result = await parseCustomerMonthsCsv(file);
      setValidationResult(result);
      
      if (result.isValid) {
        toast({ title: "CSV Validated", description: `Found ${result.consumersDetected} customers with ${result.monthsDetected} months` });
      } else {
        toast({ title: "Validation Issues", description: `Found ${result.errors.length} errors`, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Parse Error", description: "Failed to parse CSV file", variant: "destructive" });
    } finally {
      setIsValidating(false);
    }
  };

  const handleMultiFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<File[]>>
  ) => {
    const files = Array.from(e.target.files || []);
    setter(prev => [...prev, ...files]);
  };

  const handleConfirm = () => {
    if (!validationResult || !validationResult.isValid || validationResult.parsedData.length === 0) {
      toast({ title: "Cannot proceed", description: "Please fix validation errors first", variant: "destructive" });
      return;
    }
    onConfirm(validationResult.parsedData);
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bulk Upload Customers</h1>
          <p className="text-muted-foreground">Upload your portfolio data via CSV files</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Primary CSV Upload */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-secondary" />
              Customer Months CSV
              <span className="text-xs bg-destructive/10 text-destructive px-2 py-0.5 rounded">Required</span>
            </CardTitle>
            <CardDescription>
              Upload the main CSV file with customer and monthly billing data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div 
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                customerMonthsCsv ? 'border-secondary bg-secondary/5' : 'border-border hover:border-secondary/50'
              }`}
            >
              <input
                type="file"
                accept=".csv"
                className="hidden"
                id="customer-months-csv"
                onChange={handleCsvUpload}
              />
              {customerMonthsCsv ? (
                <div className="flex items-center justify-center gap-3">
                  <CheckCircle className="w-8 h-8 text-secondary" />
                  <div className="text-left">
                    <p className="font-medium">{customerMonthsCsv.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(customerMonthsCsv.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => document.getElementById('customer-months-csv')?.click()}
                  >
                    Replace
                  </Button>
                </div>
              ) : (
                <label htmlFor="customer-months-csv" className="cursor-pointer">
                  <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                  <p className="font-medium">Drop customer_months.csv here or click to browse</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Contains: trader_customer_id, month, bill_amount, TOD values, etc.
                  </p>
                </label>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Supplementary Files */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Folder className="w-5 h-5 text-blue-500" />
              DISCOM Bills
            </CardTitle>
            <CardDescription>PDF or CSV files referenced in the main CSV</CardDescription>
          </CardHeader>
          <CardContent>
            <input
              type="file"
              accept=".pdf,.csv"
              multiple
              className="hidden"
              id="discom-files"
              onChange={(e) => handleMultiFileUpload(e, setDiscomBillFiles)}
            />
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => document.getElementById('discom-files')?.click()}
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload DISCOM Bills ({discomBillFiles.length} files)
            </Button>
            {discomBillFiles.length > 0 && (
              <div className="mt-3 max-h-32 overflow-y-auto space-y-1">
                {discomBillFiles.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-3 h-3" />
                    <span className="truncate">{f.name}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Folder className="w-5 h-5 text-amber-500" />
              OA Bills
            </CardTitle>
            <CardDescription>PDF or CSV files for OA billing</CardDescription>
          </CardHeader>
          <CardContent>
            <input
              type="file"
              accept=".pdf,.csv"
              multiple
              className="hidden"
              id="oa-files"
              onChange={(e) => handleMultiFileUpload(e, setOaBillFiles)}
            />
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => document.getElementById('oa-files')?.click()}
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload OA Bills ({oaBillFiles.length} files)
            </Button>
            {oaBillFiles.length > 0 && (
              <div className="mt-3 max-h-32 overflow-y-auto space-y-1">
                {oaBillFiles.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-3 h-3" />
                    <span className="truncate">{f.name}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Folder className="w-5 h-5 text-green-500" />
              OA Daily Obligation CSVs
            </CardTitle>
            <CardDescription>Daily obligation CSV files for detailed analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <input
              type="file"
              accept=".csv"
              multiple
              className="hidden"
              id="oa-daily-files"
              onChange={(e) => handleMultiFileUpload(e, setOaDailyFiles)}
            />
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => document.getElementById('oa-daily-files')?.click()}
            >
              <Upload className="w-4 h-4 mr-2" />
              Upload OA Daily CSVs ({oaDailyFiles.length} files)
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Validation Results */}
      {validationResult && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {validationResult.isValid ? (
                <CheckCircle className="w-5 h-5 text-green-500" />
              ) : (
                <AlertCircle className="w-5 h-5 text-destructive" />
              )}
              Validation Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-2xl font-bold">{validationResult.totalRows}</p>
                <p className="text-sm text-muted-foreground">Total Rows</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-2xl font-bold">{validationResult.consumersDetected}</p>
                <p className="text-sm text-muted-foreground">Consumers</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className="text-2xl font-bold">{validationResult.monthsDetected}</p>
                <p className="text-sm text-muted-foreground">Months</p>
              </div>
              <div className="text-center p-3 bg-muted/50 rounded-lg">
                <p className={`text-2xl font-bold ${validationResult.errors.length > 0 ? 'text-destructive' : 'text-green-500'}`}>
                  {validationResult.errors.length}
                </p>
                <p className="text-sm text-muted-foreground">Errors</p>
              </div>
            </div>

            {validationResult.errors.length > 0 && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  <ul className="list-disc list-inside">
                    {validationResult.errors.slice(0, 5).map((e, i) => (
                      <li key={i}>Row {e.row}: {e.message}</li>
                    ))}
                    {validationResult.errors.length > 5 && (
                      <li>...and {validationResult.errors.length - 5} more errors</li>
                    )}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* Preview Table */}
            {validationResult.parsedData.length > 0 && (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer ID</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>DISCOM</TableHead>
                      <TableHead>Months</TableHead>
                      <TableHead className="text-right">Total Bill</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {validationResult.parsedData.slice(0, 10).map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell className="font-medium">{customer.customerId}</TableCell>
                        <TableCell>{customer.consumerName}</TableCell>
                        <TableCell>{customer.discom}</TableCell>
                        <TableCell>{customer.months.length}</TableCell>
                        <TableCell className="text-right">
                          ₹{customer.months.reduce((sum, m) => sum + m.totalBillAmount, 0).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {validationResult.parsedData.length > 10 && (
                  <p className="text-center text-sm text-muted-foreground py-2 border-t">
                    Showing 10 of {validationResult.parsedData.length} customers
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 mt-6">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Button 
          onClick={handleConfirm}
          disabled={!validationResult || !validationResult.isValid || isValidating}
        >
          <CheckCircle className="w-4 h-4 mr-2" />
          Confirm Upload
        </Button>
      </div>
    </div>
  );
}
