import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, XCircle, AlertTriangle, ChevronDown, ChevronUp, ClipboardCheck } from "lucide-react";
import { ValidationResult } from "./types";

interface ValidationPreviewProps {
  validationResults: ValidationResult[];
}

export function ValidationPreview({ validationResults }: ValidationPreviewProps) {
  const [showAll, setShowAll] = useState(false);
  
  const displayedResults = showAll ? validationResults : validationResults.slice(0, 10);
  const passedCount = validationResults.filter(r => r.status === 'passed').length;
  const errorCount = validationResults.filter(r => r.status === 'error').length;
  const warningCount = validationResults.filter(r => r.status === 'warning').length;

  const StatusIcon = ({ status }: { status: 'passed' | 'error' | 'warning' }) => {
    if (status === 'passed') return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    if (status === 'error') return <XCircle className="w-4 h-4 text-destructive" />;
    return <AlertTriangle className="w-4 h-4 text-amber-500" />;
  };

  const ValidIcon = ({ valid }: { valid: boolean }) => (
    valid ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-destructive" />
  );

  if (validationResults.length === 0) return null;

  return (
    <Card className="bg-card border-border/40">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-lg">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-secondary" />
            <span>Validation Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/30">
              {passedCount} Passed
            </Badge>
            {warningCount > 0 && (
              <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/30">
                {warningCount} Warnings
              </Badge>
            )}
            {errorCount > 0 && (
              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">
                {errorCount} Errors
              </Badge>
            )}
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="font-semibold">Consumer Name</TableHead>
                <TableHead className="font-semibold">State</TableHead>
                <TableHead className="font-semibold">DISCOM</TableHead>
                <TableHead className="font-semibold">Bill Month</TableHead>
                <TableHead className="font-semibold text-center">DISCOM Bill?</TableHead>
                <TableHead className="font-semibold text-center">OA Bill?</TableHead>
                <TableHead className="font-semibold text-center">TOD Data?</TableHead>
                <TableHead className="font-semibold text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayedResults.map((result, index) => (
                <TableRow key={index} className={result.status === 'error' ? 'bg-destructive/5' : ''}>
                  <TableCell className="font-medium">{result.row.consumer_name || '—'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {result.row.state || '—'}
                      {!result.stateValid && <XCircle className="w-3 h-3 text-destructive" />}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {result.row.discom || '—'}
                      {!result.discomValid && <XCircle className="w-3 h-3 text-destructive" />}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {result.row.bill_month || '—'}
                      {!result.billMonthValid && <XCircle className="w-3 h-3 text-destructive" />}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <ValidIcon valid={result.discomBillAttached} />
                  </TableCell>
                  <TableCell className="text-center">
                    <ValidIcon valid={result.oaBillAttached} />
                  </TableCell>
                  <TableCell className="text-center">
                    <ValidIcon valid={result.todDataAvailable} />
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge 
                      variant="outline" 
                      className={
                        result.status === 'passed' ? 'bg-green-500/10 text-green-600 border-green-500/30' :
                        result.status === 'error' ? 'bg-destructive/10 text-destructive border-destructive/30' :
                        'bg-amber-500/10 text-amber-600 border-amber-500/30'
                      }
                    >
                      <StatusIcon status={result.status} />
                      <span className="ml-1 capitalize">{result.status}</span>
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Inline Errors */}
        {errorCount > 0 && (
          <div className="mt-4 space-y-2">
            {validationResults
              .filter(r => r.errors.length > 0)
              .slice(0, showAll ? undefined : 3)
              .map((result, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-destructive bg-destructive/5 rounded-lg p-3">
                  <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-medium">Row {result.rowIndex + 1} ({result.row.consumer_name}):</span>
                    <span className="ml-1">{result.errors.join(', ')}</span>
                  </div>
                </div>
              ))}
          </div>
        )}

        {validationResults.length > 10 && (
          <div className="mt-4 text-center">
            <Button variant="outline" onClick={() => setShowAll(!showAll)}>
              {showAll ? (
                <>
                  <ChevronUp className="w-4 h-4 mr-2" />
                  Show Less
                </>
              ) : (
                <>
                  <ChevronDown className="w-4 h-4 mr-2" />
                  Show All ({validationResults.length} rows)
                </>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
