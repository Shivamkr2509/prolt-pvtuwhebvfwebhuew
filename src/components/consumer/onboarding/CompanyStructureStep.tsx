import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowRight, ArrowLeft, Building2, Building } from "lucide-react";

interface CompanyStructureStepProps {
  data: {
    has_parent_company: boolean;
    parent_company_name: string;
  };
  onUpdate: (data: Partial<CompanyStructureStepProps['data']>) => void;
  onNext: () => void;
  onBack: () => void;
}

const CompanyStructureStep = ({ data, onUpdate, onNext, onBack }: CompanyStructureStepProps) => {
  return (
    <div className="max-w-xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium">2</span>
            <span>Step 2 of 7</span>
          </div>
          <CardTitle>Company Structure</CardTitle>
          <CardDescription>
            Help us understand your organization structure
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Parent Company Toggle */}
          <div className="space-y-4">
            <div className="flex items-start space-x-3 p-4 rounded-lg border bg-muted/30">
              <Checkbox
                id="has_parent_company"
                checked={data.has_parent_company}
                onCheckedChange={(checked) => {
                  onUpdate({ 
                    has_parent_company: checked as boolean,
                    parent_company_name: checked ? data.parent_company_name : ''
                  });
                }}
              />
              <div className="space-y-1">
                <Label 
                  htmlFor="has_parent_company" 
                  className="text-sm font-medium cursor-pointer flex items-center gap-2"
                >
                  <Building2 className="w-4 h-4 text-primary" />
                  I have a parent company with multiple industries/factories
                </Label>
                <p className="text-sm text-muted-foreground">
                  Check this if you manage multiple industrial units under one parent organization
                </p>
              </div>
            </div>

            {data.has_parent_company && (
              <div className="space-y-2 pl-7 animate-in fade-in slide-in-from-top-2 duration-200">
                <Label htmlFor="parent_company_name">
                  Parent Company Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="parent_company_name"
                  placeholder="Enter parent company name"
                  value={data.parent_company_name}
                  onChange={(e) => onUpdate({ parent_company_name: e.target.value })}
                />
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-start gap-3">
              <Building className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm font-medium">
                  {data.has_parent_company 
                    ? "You can add multiple industries in the next step" 
                    : "You'll add your single industry/factory details next"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {data.has_parent_company
                    ? "Each industry will have its own energy profile and billing details"
                    : "We'll set up your industry profile with all necessary details"}
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button 
              variant="ghost" 
              onClick={onBack}
              className="sm:w-auto"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div className="flex-1" />
            <Button 
              onClick={onNext}
              disabled={data.has_parent_company && !data.parent_company_name.trim()}
              className="sm:w-auto gap-2"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CompanyStructureStep;
