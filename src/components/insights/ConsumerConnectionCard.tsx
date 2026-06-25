import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Hash, User, MapPin, FileText, Zap, Globe, Gauge, Activity } from "lucide-react";

interface ConsumerConnectionCardProps {
  accountNumber?: string;
  consumerName?: string;
  address?: string;
  tariff?: string;
  supplyType?: string;
  meterType?: string;
  meterNumber?: string;
  sanctionedLoad?: string;
  billedDemand?: string;
  powerFactor?: string;
}

function MiniCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-start gap-1.5 px-4 py-3 rounded-xl bg-card border border-border/40 min-w-[140px]">
      <div className="flex items-center gap-1.5">
        <span className="text-primary">{icon}</span>
        <span className="text-[11px] font-medium text-primary tracking-wide">{label}</span>
      </div>
      <p className="text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

export function ConsumerConnectionCard({
  accountNumber = "7802-986-000",
  consumerName = "Bhawani Roller Flour Mills Pvt. Ltd.",
  address = "Patel Nagar, Ghaziabad, UP",
  tariff = "HV2 Industrial",
  supplyType = "H21T",
  meterType = "Postpaid",
  meterNumber = "UPP71470",
  sanctionedLoad = "1150 kVA",
  billedDemand = "960 kVA",
  powerFactor = "0.98",
}: ConsumerConnectionCardProps) {
  return (
    <Card className="border-0 shadow-lg bg-muted/20">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <User className="w-5 h-5 text-primary" />
          Consumer & Connection Details
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Who is this consumer and what is their connection?
        </p>
      </CardHeader>
      <CardContent className="pb-4">
        <div className="flex flex-wrap items-stretch gap-3">
          {/* Identity */}
          <MiniCard icon={<Hash className="w-3.5 h-3.5" />} label="Account Number" value={accountNumber} />
          <MiniCard icon={<User className="w-3.5 h-3.5" />} label="Consumer Name" value={consumerName} />
          <MiniCard icon={<MapPin className="w-3.5 h-3.5" />} label="Address" value={address} />
          {/* Connection Details */}
          <MiniCard icon={<FileText className="w-3.5 h-3.5" />} label="Tariff" value={tariff} />
          <MiniCard icon={<Zap className="w-3.5 h-3.5" />} label="Supply Type" value={supplyType} />
          <MiniCard icon={<Globe className="w-3.5 h-3.5" />} label="Meter Type" value={meterType} />
          <MiniCard icon={<Hash className="w-3.5 h-3.5" />} label="Meter Number" value={meterNumber} />
          {/* Electrical Details */}
          <MiniCard icon={<Gauge className="w-3.5 h-3.5" />} label="Sanctioned Load" value={sanctionedLoad} />
          <MiniCard icon={<Gauge className="w-3.5 h-3.5" />} label="Billed Demand" value={billedDemand} />
          <MiniCard icon={<Activity className="w-3.5 h-3.5" />} label="Power Factor" value={powerFactor} />
        </div>
      </CardContent>
    </Card>
  );
}
