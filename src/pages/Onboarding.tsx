import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Upload, FileText, CheckCircle, ArrowRight, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Breadcrumb from "@/components/Breadcrumb";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";

const Onboarding = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const totalSteps = 4;

  const nextStep = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      navigate('/calculator');
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary/30 to-accent/10 flex flex-col p-6 font-outfit">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <ProltLogo size="lg" onClick={() => navigate("/")} />
        <ThemeToggle />
      </div>

      <div className="flex-1 flex items-center justify-center">
        <Card className="w-full max-w-2xl p-8 bg-card/95 backdrop-blur-sm border-border/50 shadow-lg">
          <Breadcrumb items={[{ label: "Onboarding" }]} />
          
          {/* Progress Bar */}
          <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-foreground">Step {step} of {totalSteps}</span>
            <span className="text-sm text-muted-foreground">{Math.round((step / totalSteps) * 100)}% Complete</span>
          </div>
          <Progress value={(step / totalSteps) * 100} className="h-2 bg-secondary" />
        </div>

        {/* Step 1: Upload Bills */}
        {step === 1 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold mb-2 text-foreground font-display">Upload Your Energy Bills</h2>
            <p className="text-muted-foreground mb-6 font-body">
              Upload your PDF bills, CSV files, or enter data manually to get started.
            </p>

            <div className="border-2 border-dashed border-border rounded-xl p-12 text-center hover:border-accent transition-colors cursor-pointer bg-secondary/30">
              <Upload className="w-12 h-12 mx-auto mb-4 text-accent" />
              <p className="font-medium mb-2 text-foreground">Drag and drop your bills here</p>
              <p className="text-sm text-muted-foreground mb-4">or click to browse</p>
              <Button variant="outline" size="sm" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                <FileText className="w-4 h-4 mr-2" />
                Choose Files
              </Button>
            </div>

            <div className="mt-6 p-4 rounded-lg bg-secondary/40">
              <p className="text-sm font-medium mb-2 text-foreground">Sample Bills Available</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="text-foreground hover:text-accent">Sumod Flour Mills - Oct 2024</Button>
                <Button variant="outline" size="sm" className="text-foreground hover:text-accent">Sample Industrial Bill</Button>
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Confirm Tariff */}
        {step === 2 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold mb-2 text-foreground font-display">Confirm State & Tariff</h2>
            <p className="text-muted-foreground mb-6 font-body">
              We've auto-detected your location and tariff from the bill. Please confirm.
            </p>

            <div className="space-y-4">
              <div>
                <Label className="text-foreground">State</Label>
                <Select defaultValue="up">
                  <SelectTrigger className="mt-2 bg-card border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="up">Uttar Pradesh</SelectItem>
                    <SelectItem value="mh">Maharashtra</SelectItem>
                    <SelectItem value="gj">Gujarat</SelectItem>
                    <SelectItem value="tn">Tamil Nadu</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-foreground">Tariff Category</Label>
                <Select defaultValue="hv2">
                  <SelectTrigger className="mt-2 bg-card border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hv2">HV-2 (High Voltage Industrial)</SelectItem>
                    <SelectItem value="hv1">HV-1 (High Voltage Commercial)</SelectItem>
                    <SelectItem value="lv">LV (Low Voltage)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Card className="p-4 bg-secondary/40 border-border/50">
                <p className="text-sm font-medium mb-3 text-foreground">Time of Day (ToD) Slabs Detected</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 rounded bg-card border border-border/30">
                    <p className="text-muted-foreground">TOD1 (6hrs)</p>
                    <p className="font-medium text-foreground">₹5.78/kWh</p>
                  </div>
                  <div className="p-2 rounded bg-card border border-border/30">
                    <p className="text-muted-foreground">TOD2 (6hrs)</p>
                    <p className="font-medium text-foreground">₹6.80/kWh</p>
                  </div>
                  <div className="p-2 rounded bg-card border border-border/30">
                    <p className="text-muted-foreground">TOD3 (6hrs)</p>
                    <p className="font-medium text-foreground">₹7.82/kWh</p>
                  </div>
                  <div className="p-2 rounded bg-card border border-border/30">
                    <p className="text-muted-foreground">TOD4 (6hrs)</p>
                    <p className="font-medium text-foreground">₹6.80/kWh</p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* Step 3: Contract Details */}
        {step === 3 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold mb-2 text-foreground font-display">Contract Details</h2>
            <p className="text-muted-foreground mb-6 font-body">
              Enter your contracted capacity and connection details.
            </p>

            <div className="space-y-4">
              <div>
                <Label className="text-foreground">Contracted Demand (kVA)</Label>
                <Input type="number" defaultValue="510" className="mt-2 bg-card border-border text-foreground" />
              </div>

              <div>
                <Label className="text-foreground">Voltage Level</Label>
                <Select defaultValue="33kv">
                  <SelectTrigger className="mt-2 bg-card border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="11kv">11 kV</SelectItem>
                    <SelectItem value="33kv">33 kV</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-foreground">Average Monthly Consumption (MWh)</Label>
                  <Input type="number" defaultValue="2007.3" className="mt-2 bg-card border-border text-foreground" />
                </div>
                <div>
                  <Label className="text-foreground">Average Load Factor (%)</Label>
                  <Input type="number" defaultValue="75" className="mt-2 bg-card border-border text-foreground" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Simulation Options */}
        {step === 4 && (
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold mb-2 text-foreground font-display">Simulation Options</h2>
            <p className="text-muted-foreground mb-6 font-body">
              Configure how we calculate your potential savings.
            </p>

            <div className="space-y-4">
              <div>
                <Label className="text-foreground">Date Range</Label>
                <Select defaultValue="12">
                  <SelectTrigger className="mt-2 bg-card border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Last 1 month</SelectItem>
                    <SelectItem value="3">Last 3 months</SelectItem>
                    <SelectItem value="6">Last 6 months</SelectItem>
                    <SelectItem value="12">Last 12 months (recommended)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Card className="p-4 space-y-3 bg-secondary/40 border-border/50">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-foreground">Include Regulatory Charges</p>
                    <p className="text-xs text-muted-foreground">SLDC, STU, CTU charges</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-foreground">Banking & Line Loss Correction</p>
                    <p className="text-xs text-muted-foreground">Apply state-specific adjustments</p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-success" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm text-foreground">Prediction Model</p>
                    <p className="text-xs text-muted-foreground">90% forecast accuracy</p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-1 rounded-full bg-accent/20 text-accent">Active</span>
                </div>
              </Card>

              <Card className="p-4 bg-accent/10 border-accent/40">
                <p className="text-sm mb-2 text-foreground">
                  <strong className="text-accent">Ready to calculate!</strong> We'll reconstruct your 15-minute consumption profile from ToD data and compare costs with historical IEX prices.
                </p>
                <p className="text-xs text-muted-foreground">
                  This simulation assumes 90% prediction accuracy and includes all applicable charges.
                </p>
              </Card>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex gap-4 mt-8">
          {step > 1 && (
            <Button variant="outline" onClick={prevStep} className="border-border text-foreground hover:bg-secondary hover:text-foreground">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          <Button 
            variant="accent"
            className="flex-1" 
            onClick={nextStep}
          >
            {step === totalSteps ? 'Generate Savings Simulation' : 'Continue'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;
