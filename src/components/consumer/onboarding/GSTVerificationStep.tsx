import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, ArrowLeft, FileCheck, CheckCircle2, XCircle, Loader2, Building2 } from "lucide-react";
import { validateGSTNumber } from "@/lib/profileUtils";
import { supabase } from "@/integrations/supabase/client";

interface GSTVerificationStepProps {
  data: {
    gst_number: string;
    gst_verified: boolean;
    gst_legal_name: string;
    gst_principal_address: string;
  };
  onUpdate: (data: Partial<GSTVerificationStepProps['data']>) => void;
  onNext: () => void;
  onBack: () => void;
}

const GSTVerificationStep = ({ data, onUpdate, onNext, onBack }: GSTVerificationStepProps) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [formatError, setFormatError] = useState<string | null>(null);

  const handleGSTChange = (value: string) => {
    const upperValue = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15);
    onUpdate({ 
      gst_number: upperValue,
      gst_verified: false,
      gst_legal_name: '',
      gst_principal_address: ''
    });
    setVerificationError(null);
    setFormatError(null);
  };

  const verifyGST = async () => {
    if (!data.gst_number) {
      setFormatError("Please enter a GST number");
      return;
    }

    if (!validateGSTNumber(data.gst_number)) {
      setFormatError("Invalid GST number format");
      return;
    }

    setIsVerifying(true);
    setVerificationError(null);

    try {
      const { data: result, error } = await supabase.functions.invoke('verify-gst', {
        body: { gst_number: data.gst_number }
      });

      if (error) throw error;

      if (result.success) {
        onUpdate({
          gst_verified: true,
          gst_legal_name: result.legal_name,
          gst_principal_address: result.principal_address
        });
      } else {
        setVerificationError(result.message || "GST verification failed");
      }
    } catch (error) {
      console.error('GST verification error:', error);
      setVerificationError("Unable to verify GST. Please try again later.");
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <span className="w-6 h-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-medium">5</span>
            <span>Step 5 of 7</span>
          </div>
          <CardTitle className="flex items-center gap-2">
            <FileCheck className="w-5 h-5" />
            GST Verification
          </CardTitle>
          <CardDescription>
            Verify your business with GST number for enhanced trust and compliance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* GST Input */}
          <div className="space-y-2">
            <Label htmlFor="gst_number">
              GST Number (GSTIN)
            </Label>
            <div className="flex gap-2">
              <Input
                id="gst_number"
                placeholder="22AAAAA0000A1Z5"
                value={data.gst_number}
                onChange={(e) => handleGSTChange(e.target.value)}
                className={`font-mono uppercase ${formatError || verificationError ? "border-destructive" : ""} ${data.gst_verified ? "border-green-500" : ""}`}
                maxLength={15}
              />
              <Button
                onClick={verifyGST}
                disabled={isVerifying || !data.gst_number || data.gst_verified}
                variant={data.gst_verified ? "secondary" : "default"}
              >
                {isVerifying ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : data.gst_verified ? (
                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                ) : (
                  "Verify"
                )}
              </Button>
            </div>
            {formatError && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <XCircle className="w-4 h-4" />
                {formatError}
              </p>
            )}
            {verificationError && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <XCircle className="w-4 h-4" />
                {verificationError}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              15-character GST Identification Number
            </p>
          </div>

          {/* Verified Details */}
          {data.gst_verified && (
            <div className="space-y-4 p-4 rounded-lg bg-green-500/10 border border-green-500/30 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-medium">GST Verified Successfully</span>
              </div>
              
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Legal Name</p>
                  <p className="font-medium flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    {data.gst_legal_name}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Principal Place of Business</p>
                  <p className="text-sm">{data.gst_principal_address}</p>
                </div>
              </div>
            </div>
          )}

          {/* Info Box */}
          {!data.gst_verified && (
            <div className="p-4 rounded-lg bg-muted/50 border">
              <p className="text-sm text-muted-foreground">
                <strong>Why verify GST?</strong>
                <br />
                GST verification helps us confirm your business identity and provides:
              </p>
              <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                <li>• Enhanced trust with trading partners</li>
                <li>• Faster onboarding for OA contracts</li>
                <li>• Compliance-ready documentation</li>
              </ul>
            </div>
          )}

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

export default GSTVerificationStep;
