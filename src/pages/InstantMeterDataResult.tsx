import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import { ArrowLeft, Zap } from "lucide-react";

// Mock data matching reference image exactly
interface InstantMeterRecord {
  id: string;
  tor: string;
  meterReadDateTime: string;
  serverTime: string;
  mdVA: number;
  frequency: number;
  neutralCurrent: number;
  mdVADateTime: string;
  activePower: number;
  cumEnergyVAh: number;
  cumEnergyWh: number;
  voltage: number;
  signedPowerFactor: number;
  mdWDateTime: string;
  phaseCurrent: number;
  cumProgrammingCount: number;
  cumEnergyVAhExport: number;
  cumTamperCount: number;
  cumPowerOnDuration: number;
  apparentPower: number;
  rtcDateTime: string;
  cumEnergyWhExport: number;
  loadLimitValue: number;
  loadLimitStatus: boolean;
  mdW: number;
  cumBillingCount: number;
}

const mockInstantData: Record<string, InstantMeterRecord> = {
  "IMD-001": {
    id: "IMD-001",
    tor: "2026-01-21T10:48:00",
    meterReadDateTime: "2026-01-21T10:45:01",
    serverTime: "2026-01-21T10:47:44",
    mdVA: 483.0,
    frequency: 50.0,
    neutralCurrent: 1.45,
    mdVADateTime: "2026-01-17 11:30:00",
    activePower: 204.0,
    cumEnergyVAh: 312092.0,
    cumEnergyWh: 214883.0,
    voltage: 241.89,
    signedPowerFactor: 0.58,
    mdWDateTime: "2026-01-12 15:00:00",
    phaseCurrent: 1.45,
    cumProgrammingCount: 4,
    cumEnergyVAhExport: 0.0,
    cumTamperCount: 17,
    cumPowerOnDuration: 111946.0,
    apparentPower: 351.0,
    rtcDateTime: "2026-01-21 10:45:01",
    cumEnergyWhExport: 0.0,
    loadLimitValue: 8640,
    loadLimitStatus: true,
    mdW: 402.0,
    cumBillingCount: 7,
  },
  "IMD-002": {
    id: "IMD-002",
    tor: "2026-01-21T10:33:00",
    meterReadDateTime: "2026-01-21T10:30:01",
    serverTime: "2026-01-21T10:32:44",
    mdVA: 478.0,
    frequency: 50.02,
    neutralCurrent: 1.42,
    mdVADateTime: "2026-01-17 11:30:00",
    activePower: 198.0,
    cumEnergyVAh: 311890.0,
    cumEnergyWh: 214720.0,
    voltage: 241.45,
    signedPowerFactor: 0.57,
    mdWDateTime: "2026-01-12 15:00:00",
    phaseCurrent: 1.42,
    cumProgrammingCount: 4,
    cumEnergyVAhExport: 0.0,
    cumTamperCount: 17,
    cumPowerOnDuration: 111931.0,
    apparentPower: 347.0,
    rtcDateTime: "2026-01-21 10:30:01",
    cumEnergyWhExport: 0.0,
    loadLimitValue: 8640,
    loadLimitStatus: true,
    mdW: 402.0,
    cumBillingCount: 7,
  },
  "IMD-003": {
    id: "IMD-003",
    tor: "2026-01-21T10:18:00",
    meterReadDateTime: "2026-01-21T10:15:01",
    serverTime: "2026-01-21T10:17:44",
    mdVA: 485.0,
    frequency: 49.98,
    neutralCurrent: 1.48,
    mdVADateTime: "2026-01-17 11:30:00",
    activePower: 210.0,
    cumEnergyVAh: 311680.0,
    cumEnergyWh: 214550.0,
    voltage: 242.12,
    signedPowerFactor: 0.59,
    mdWDateTime: "2026-01-12 15:00:00",
    phaseCurrent: 1.48,
    cumProgrammingCount: 4,
    cumEnergyVAhExport: 0.0,
    cumTamperCount: 17,
    cumPowerOnDuration: 111916.0,
    apparentPower: 355.0,
    rtcDateTime: "2026-01-21 10:15:01",
    cumEnergyWhExport: 0.0,
    loadLimitValue: 8640,
    loadLimitStatus: true,
    mdW: 402.0,
    cumBillingCount: 7,
  },
};

// Default record for any ID not in mock data
const defaultRecord: InstantMeterRecord = {
  id: "default",
  tor: "2026-01-21T10:48:00",
  meterReadDateTime: "2026-01-21T10:45:01",
  serverTime: "2026-01-21T10:47:44",
  mdVA: 483.0,
  frequency: 50.0,
  neutralCurrent: 1.45,
  mdVADateTime: "2026-01-17 11:30:00",
  activePower: 204.0,
  cumEnergyVAh: 312092.0,
  cumEnergyWh: 214883.0,
  voltage: 241.89,
  signedPowerFactor: 0.58,
  mdWDateTime: "2026-01-12 15:00:00",
  phaseCurrent: 1.45,
  cumProgrammingCount: 4,
  cumEnergyVAhExport: 0.0,
  cumTamperCount: 17,
  cumPowerOnDuration: 111946.0,
  apparentPower: 351.0,
  rtcDateTime: "2026-01-21 10:45:01",
  cumEnergyWhExport: 0.0,
  loadLimitValue: 8640,
  loadLimitStatus: true,
  mdW: 402.0,
  cumBillingCount: 7,
};

const InstantMeterDataResult = () => {
  const navigate = useNavigate();
  const { recordId } = useParams<{ recordId: string }>();

  // Get record data - use default if not found to avoid 404-like experience
  const data = recordId ? (mockInstantData[recordId] || defaultRecord) : defaultRecord;

  // Build fields array matching reference image exactly
  const fields = [
    { label: "tor", value: data.tor, isDate: true },
    { label: "METER_READ_DATE_TIME", value: data.meterReadDateTime, isDate: true },
    { label: "serverTime", value: data.serverTime, isDate: true },
    { label: "MD VA (VA)", value: data.mdVA.toFixed(1) },
    { label: "Frequency (Hz)", value: data.frequency.toFixed(1) },
    { label: "Neutral Current (A)", value: data.neutralCurrent.toFixed(2) },
    { label: "MD VA - Date & Time", value: data.mdVADateTime, isDate: true },
    { label: "Active Power- W (W)", value: data.activePower.toFixed(1) },
    { label: "Cum. Energy - VAh (VAh)", value: data.cumEnergyVAh.toFixed(1) },
    { label: "Cum. Energy - Wh (Wh)", value: data.cumEnergyWh.toFixed(1) },
    { label: "Voltage (V)", value: data.voltage.toFixed(2) },
    { label: "Signed Power Factor", value: data.signedPowerFactor.toFixed(2) },
    { label: "MD W - Date & Time", value: data.mdWDateTime, isDate: true },
    { label: "Phase Current (A)", value: data.phaseCurrent.toFixed(2) },
    { label: "Cum. Programming Count", value: data.cumProgrammingCount.toString() },
    { label: "Cum. Energy - VAh(Export) (VAh)", value: data.cumEnergyVAhExport.toFixed(1) },
    { label: "Cum. Tamper Count", value: data.cumTamperCount.toString() },
    { label: "Cum. Power On Duration (minutes)", value: data.cumPowerOnDuration.toFixed(1) },
    { label: "Apparent Power - VA (VA)", value: data.apparentPower.toFixed(1) },
    { label: "RTC - Date & Time", value: data.rtcDateTime, isDate: true },
    { label: "Cum. Energy - Wh(Export) (Wh)", value: data.cumEnergyWhExport.toFixed(1) },
    { label: "Load Limit value- W", value: data.loadLimitValue.toString() },
    { label: "Load Limit Function Status", value: data.loadLimitStatus.toString() },
    { label: "MD W (W)", value: data.mdW.toFixed(1) },
    { label: "Cum. Billing Count", value: data.cumBillingCount.toString() },
  ];

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Header */}
      <header className="bg-background/95 backdrop-blur-sm border-b border-border px-4 lg:px-6 h-14 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/prolt-meter-insights")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Meter Profile Data</span>
            <span className="sm:hidden">Back</span>
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <ProltLogo size="sm" onClick={() => navigate("/")} />
          <ThemeToggle />
        </div>
      </header>

      <main className="p-4 lg:p-6 max-w-4xl mx-auto">
        {/* Page Title */}
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-primary/10">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">Instant Meter Data Result</h1>
        </div>

        {/* Result Table - Compact full-width rows like reference */}
        <Card className="border-border/40 overflow-hidden">
          <div className="divide-y divide-border/30">
            {fields.map((field, index) => (
              <div 
                key={index}
                className={`flex justify-between items-center px-4 py-2 ${
                  index % 2 === 0 ? "bg-muted/40" : "bg-background"
                }`}
              >
                <span className="text-sm font-medium text-foreground">{field.label} :</span>
                <span className={`text-sm ${
                  field.isDate ? "text-primary font-medium" : "text-foreground"
                }`}>
                  {field.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </main>
    </div>
  );
};

export default InstantMeterDataResult;
