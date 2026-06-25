import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserPlus, Upload, Download, Users, FileSpreadsheet, Zap } from "lucide-react";

interface TraderOnboardingWelcomeProps {
  onManualAdd: () => void;
  onBulkUpload: () => void;
}

export function TraderOnboardingWelcome({ onManualAdd, onBulkUpload }: TraderOnboardingWelcomeProps) {
  const handleDownloadTemplates = () => {
    // Download customer months template
    const customerMonthsLink = document.createElement('a');
    customerMonthsLink.href = '/templates/customer_months_template.csv';
    customerMonthsLink.download = 'customer_months_template.csv';
    customerMonthsLink.click();

    // Download OA daily obligation template after short delay
    setTimeout(() => {
      const oaDailyLink = document.createElement('a');
      oaDailyLink.href = '/templates/oa_daily_obligation_template.csv';
      oaDailyLink.download = 'oa_daily_obligation_template.csv';
      oaDailyLink.click();
    }, 500);
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-secondary/20 mb-6">
            <Users className="w-8 h-8 text-secondary" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
            Build Your Portfolio
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Add your customers to analyse their DISCOM and OA performance using Prolt's engine.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Manual Add Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer group border-border/50 hover:border-secondary/50" onClick={onManualAdd}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-lg bg-secondary/10 group-hover:bg-secondary/20 transition-colors">
                  <UserPlus className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Add Customer Manually</CardTitle>
                  <CardDescription>Add one customer at a time with detailed inputs</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-secondary" />
                  Enter customer metadata and billing details
                </li>
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-secondary" />
                  Upload individual bill PDFs/CSVs
                </li>
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-secondary" />
                  Add multiple months per customer
                </li>
              </ul>
              <Button className="w-full mt-4" variant="outline">
                <UserPlus className="w-4 h-4 mr-2" />
                Add Manually
              </Button>
            </CardContent>
          </Card>

          {/* Bulk Upload Card */}
          <Card className="hover:shadow-lg transition-shadow cursor-pointer group border-secondary/50 bg-secondary/5" onClick={onBulkUpload}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-lg bg-secondary/20 group-hover:bg-secondary/30 transition-colors">
                  <Upload className="w-6 h-6 text-secondary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg">Bulk Upload Customers</CardTitle>
                    <span className="text-xs bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full font-medium">
                      Recommended
                    </span>
                  </div>
                  <CardDescription>Upload multiple customers via CSV</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-muted-foreground space-y-2">
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-secondary" />
                  Upload customer_months.csv with all data
                </li>
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-secondary" />
                  Attach DISCOM & OA bill files
                </li>
                <li className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-secondary" />
                  Process up to 500 rows at once
                </li>
              </ul>
              <Button className="w-full mt-4 bg-secondary hover:bg-secondary/90">
                <Upload className="w-4 h-4 mr-2" />
                Bulk Upload
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Download Templates */}
        <div className="text-center">
          <Button variant="ghost" onClick={handleDownloadTemplates} className="text-muted-foreground hover:text-foreground">
            <Download className="w-4 h-4 mr-2" />
            Download CSV Templates
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            <FileSpreadsheet className="w-3 h-3 inline mr-1" />
            Includes customer_months.csv and oa_daily_obligation.csv templates
          </p>
        </div>
      </div>
    </div>
  );
}
