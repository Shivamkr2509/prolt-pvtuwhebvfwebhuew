import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Building2, 
  MapPin, 
  Phone, 
  Mail, 
  Pencil, 
  Globe,
  CheckCircle2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ProfilePrimaryCardProps {
  companyName: string;
  contactPersonName: string;
  designation: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
  phoneVerified?: boolean;
  alternatePhone?: string;
  email: string;
  emailVerified?: boolean;
  alternateEmail?: string;
  landline?: string;
  websiteUrl?: string;
  facebookUrl?: string;
  googleBusinessUrl?: string;
  companyLogoUrl?: string;
  onEdit: () => void;
  className?: string;
}

export const ProfilePrimaryCard = ({
  companyName,
  contactPersonName,
  designation,
  address,
  city,
  state,
  pinCode,
  phone,
  phoneVerified = false,
  email,
  emailVerified = false,
  websiteUrl,
  companyLogoUrl,
  onEdit,
  className,
}: ProfilePrimaryCardProps) => {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const formatAddress = () => {
    return [address, city, state, pinCode].filter(Boolean).join(", ") || "—";
  };

  return (
    <Card className={cn("relative", className)}>
      {/* Edit Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onEdit}
        className="absolute top-3 right-3 text-primary hover:text-primary/80 hover:bg-primary/10 gap-1.5 h-7 text-xs z-10"
      >
        <Pencil className="w-3 h-3" />
        Edit
      </Button>

      <CardContent className="pt-5 pb-4">
        {/* Company Logo & Name Section - Compact */}
        <div className="flex items-center gap-3 mb-4">
          <Avatar className="w-12 h-12 border-2 border-primary/20">
            <AvatarImage src={companyLogoUrl} alt={companyName} />
            <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
              {getInitials(companyName || contactPersonName || "C")}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h2 className="text-base font-semibold text-foreground truncate">
              {companyName || "Company Name"}
            </h2>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-sm text-muted-foreground">{contactPersonName}</span>
              {designation && (
                <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-xs rounded font-medium">
                  {designation}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Info Rows - Compact */}
        <div className="space-y-2.5">
          {/* Address */}
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
            <p className="text-sm text-foreground leading-snug flex-1">
              {formatAddress()}
            </p>
          </div>

          {/* Phone */}
          <div className="flex items-center gap-2.5">
            <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="flex items-center gap-1.5 flex-1">
              <span className="text-sm font-medium text-foreground">
                {phone || "—"}
              </span>
              {phoneVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-success" />
              )}
            </div>
          </div>

          {/* Email */}
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <span className="text-sm font-medium text-foreground truncate">
                {email || "—"}
              </span>
              {emailVerified && (
                <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
              )}
            </div>
          </div>

          {/* Website (if available) */}
          {websiteUrl && (
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-primary hover:text-primary/80 truncate"
              >
                {websiteUrl.replace(/^https?:\/\//, "")}
              </a>
            </div>
          )}

          {/* Factory/Company indicator */}
          <div className="flex items-center gap-2.5 pt-1">
            <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="text-sm text-muted-foreground">
              {companyName ? "Registered Business" : "Add company details"}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
