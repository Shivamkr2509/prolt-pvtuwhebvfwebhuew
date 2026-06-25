import { useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ArrowLeft, ArrowRight, Check, Upload, X, FileText, MapPin, ImageIcon, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  OWNERSHIP_TYPES,
  SUPPLY_VOLTAGES,
  INDIAN_STATES,
  INDIAN_STATES_DISTRICTS,
  STATE_DISCOM_MAP,
  OA_STATUS_OPTIONS,
  REGULATORY_DOCUMENTS,
} from "@/lib/onboardingConfig";

const STEPS = [
  { label: "Company Details", key: "factory" },
  { label: "Company Identity", key: "identity" },
  { label: "Company Contact Details", key: "contact" },
  { label: "Documents & Site Images", key: "docs" },
];

const gstPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const panPattern = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

// ─── File upload section component ───
interface UploadSectionProps {
  title: string;
  description: string;
  files: File[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
}

const UploadSection = ({ title, description, files, onAdd, onRemove }: UploadSectionProps) => {
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    onAdd(Array.from(e.dataTransfer.files));
  };
  const handleClick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.onchange = (e) => {
      const picked = Array.from((e.target as HTMLInputElement).files || []);
      onAdd(picked);
    };
    input.click();
  };

  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-foreground">{title}</h4>
      <p className="text-xs text-muted-foreground">{description}</p>
      <div
        className="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-secondary/50 transition-colors"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <Upload className="w-6 h-6 mx-auto text-muted-foreground mb-1" />
        <p className="text-xs text-muted-foreground">Drag & drop or click to browse</p>
      </div>
      {files.length > 0 && (
        <div className="space-y-1.5">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30 text-xs">
              <FileText className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="flex-1 truncate">{f.name}</span>
              <span className="text-muted-foreground shrink-0">{(f.size / 1024).toFixed(0)} KB</span>
              <Button variant="ghost" size="icon" className="w-5 h-5" onClick={(e) => { e.stopPropagation(); onRemove(i); }}>
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
          <Progress value={100} className="h-1" />
        </div>
      )}
    </div>
  );
};


// ─── Site image upload component ───
const SITE_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const SITE_IMAGE_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

interface SiteImageUploadProps {
  label: string;
  file: File | null;
  onFile: (f: File) => void;
  onClear: () => void;
}

const SiteImageUpload = ({ label, file, onFile, onClear }: SiteImageUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (!SITE_IMAGE_TYPES.includes(f.type)) {
      toast.error("Only JPG/PNG images allowed");
      return;
    }
    if (f.size > SITE_IMAGE_MAX_BYTES) {
      toast.error("Image must be under 10 MB");
      return;
    }
    onFile(f);
  };

  const previewUrl = file ? URL.createObjectURL(file) : null;

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-foreground">{label}</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      {file ? (
        <div className="relative rounded-lg overflow-hidden border border-border aspect-video bg-muted/30 group">
          <img src={previewUrl!} alt={label} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              className="text-xs h-7"
              onClick={() => { inputRef.current?.click(); }}
            >
              <Upload className="w-3 h-3 mr-1" /> Replace
            </Button>
            <Button size="sm" variant="destructive" className="text-xs h-7" onClick={onClear}>
              <X className="w-3 h-3 mr-1" /> Remove
            </Button>
          </div>
          <p className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] truncate px-2 py-0.5">{file.name}</p>
        </div>
      ) : (
        <div
          className="border-2 border-dashed border-border rounded-lg aspect-video flex flex-col items-center justify-center cursor-pointer hover:border-secondary/50 hover:bg-secondary/5 transition-colors"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
          onClick={() => inputRef.current?.click()}
        >
          <ImageIcon className="w-7 h-7 text-muted-foreground mb-1.5" />
          <p className="text-xs text-muted-foreground text-center px-2">Drag & drop or click</p>
          <p className="text-[10px] text-muted-foreground/60 mt-0.5">JPG / PNG · Max 10 MB</p>
        </div>
      )}
    </div>
  );
};

// ─── Address fields component ───
interface AddressFieldsProps {
  prefix: string;
  addr1: string; setAddr1: (v: string) => void;
  addr2: string; setAddr2: (v: string) => void;
  state: string; setState: (v: string) => void;
  city: string; setCity: (v: string) => void;
  district: string; setDistrict: (v: string) => void;
  pin: string; setPin: (v: string) => void;
}

const AddressFields = ({ prefix, addr1, setAddr1, addr2, setAddr2, state, setState, city, setCity, district, setDistrict, pin, setPin }: AddressFieldsProps) => {
  const districts = state ? (INDIAN_STATES_DISTRICTS[state] || []) : [];

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Address Line 1 *</Label>
        <Input value={addr1} onChange={(e) => setAddr1(e.target.value)} placeholder="Street address" />
      </div>
      <div className="space-y-1.5">
        <Label>Address Line 2</Label>
        <Input value={addr2} onChange={(e) => setAddr2(e.target.value)} placeholder="Optional" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label>State *</Label>
          <Select value={state} onValueChange={(v) => { setState(v); setDistrict(""); }}>
            <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
            <SelectContent>{INDIAN_STATES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>District *</Label>
          <Select value={district} onValueChange={setDistrict} disabled={!state}>
            <SelectTrigger><SelectValue placeholder={state ? "Select district" : "Select state first"} /></SelectTrigger>
            <SelectContent>{districts.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>City/Town *</Label>
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City or town" />
        </div>
        <div className="space-y-1.5">
          <Label>PIN Code *</Label>
          <Input value={pin} onChange={(e) => { if (/^\d{0,6}$/.test(e.target.value)) setPin(e.target.value); }} placeholder="6-digit PIN" maxLength={6} />
          {pin && pin.length !== 6 && <p className="text-xs text-destructive">Must be 6 digits</p>}
        </div>
      </div>
    </div>
  );
};

// ─── Main component ───
const SalesNewCustomer = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  // Step 1 – Company Information
  const [factoryName, setFactoryName] = useState("");
  const [ownership, setOwnership] = useState("");

  // Step 1 – Company Address
  const [addr1, setAddr1] = useState("");
  const [addr2, setAddr2] = useState("");
  const [factoryState, setFactoryState] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [pin, setPin] = useState("");
  const [billingSame, setBillingSame] = useState(true);
  const [bAddr1, setBAddr1] = useState("");
  const [bAddr2, setBAddr2] = useState("");
  const [bState, setBState] = useState("");
  const [bCity, setBCity] = useState("");
  const [bDistrict, setBDistrict] = useState("");
  const [bPin, setBPin] = useState("");

  // Step 1 – DISCOM & Connection
  const [discom, setDiscom] = useState("");
  const [discomAccount, setDiscomAccount] = useState("");
  const [discomMeter, setDiscomMeter] = useState("");
  const [voltage, setVoltage] = useState("");
  const [load, setLoad] = useState("");
  const [installationVoltage, setInstallationVoltage] = useState("");
  const [meterPhase, setMeterPhase] = useState("");
  const [coordinates, setCoordinates] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [mapLat, setMapLat] = useState("");
  const [mapLng, setMapLng] = useState("");

  // Step 2 – Business Identity
  const [gst, setGst] = useState("");
  const [pan, setPan] = useState("");
  const [factoryLicense, setFactoryLicense] = useState("");

  // Step 3 – Contact
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  // Step 4 – OA & Documents
  const [oaStatus, setOaStatus] = useState("");
  const [regDocs, setRegDocs] = useState<Record<string, File | null>>({});
  const [discomBills, setDiscomBills] = useState<File[]>([]);
  const [oaBills, setOaBills] = useState<File[]>([]);
  const [dailyReports, setDailyReports] = useState<File[]>([]);
  const [nocFiles, setNocFiles] = useState<File[]>([]);

  // Step 4 – Site Images
  const [imgMeterBox, setImgMeterBox] = useState<File | null>(null);
  const [imgMainGate, setImgMainGate] = useState<File | null>(null);
  const [imgControlPanel, setImgControlPanel] = useState<File | null>(null);
  const [imgTransformer, setImgTransformer] = useState<File | null>(null);
  const [otherImages, setOtherImages] = useState<File[]>([]);

  const discoms = factoryState ? (STATE_DISCOM_MAP[factoryState] || []) : [];

  // Reset DISCOM when state changes
  const handleStateChange = useCallback((v: string) => {
    setFactoryState(v);
    setDistrict("");
    setDiscom("");
  }, []);

  const canProceed = () => {
    // Validation relaxed for testing – allows clicking through all steps without filling fields
    return true;
  };

  const handleMapConfirm = () => {
    if (mapLat && mapLng) {
      setCoordinates(`${mapLat}, ${mapLng}`);
    }
    setMapOpen(false);
  };

  const handleFinish = () => {
    const existing = JSON.parse(localStorage.getItem("sales_new_customers") || "[]");
    const newCustomer = {
      id: `NEW-${Date.now()}`,
      requestId: `PROLT-REQ-${String(existing.length + 17).padStart(3, "0")}`,
      name: factoryName,
      location: `${city}, ${factoryState}`,
      status: "submitted",
      capacity: load ? `${load} kVA` : "—",
      joinedDate: new Date().toISOString().split("T")[0],
      email: contactEmail || "—",
      phone: contactPhone,
      utilityName: discom,
      ownership,
      gst,
      pan,
      factoryLicense,
      voltage,
      discomAccount,
      discomMeter,
      coordinates,
      oaStatus,
      contactName,
      files: [...discomBills, ...oaBills, ...dailyReports, ...nocFiles].map((f) => f.name),
    };
    existing.push(newCustomer);
    localStorage.setItem("sales_new_customers", JSON.stringify(existing));
    toast.success("Customer onboarded successfully!");
    navigate("/employee/sales/listings");
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/employee/sales/listings")} className="text-muted-foreground">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <h1 className="text-xl font-bold text-foreground">Add New Customer</h1>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-1">
        {STEPS.map((s, i) => (
          <div key={s.key} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2",
                i < step && "bg-accent/20 border-accent text-accent",
                i === step && "bg-secondary border-secondary text-secondary-foreground",
                i > step && "bg-muted border-border text-muted-foreground"
              )}>
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={cn("text-[10px] mt-1 text-center leading-tight", i === step ? "text-foreground font-bold" : "text-muted-foreground")}>{s.label}</span>
            </div>
            {i < STEPS.length - 1 && <div className={cn("h-0.5 flex-1 mx-1 rounded-full", i < step ? "bg-accent" : "bg-border")} />}
          </div>
        ))}
      </div>

      {/* ═══ STEP 1: Company Details ═══ */}
      {step === 0 && (
        <div className="space-y-4">
          {/* Section 1: Company Information */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Company Information</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Company Name *</Label>
                  <Input value={factoryName} onChange={(e) => setFactoryName(e.target.value)} placeholder="e.g. Tata Steel Works" />
                </div>
                <div className="space-y-1.5">
                  <Label>Ownership Type *</Label>
                  <Select value={ownership} onValueChange={setOwnership}>
                    <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                    <SelectContent>{OWNERSHIP_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Company Address */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Company Address</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <AddressFields
                prefix="Company"
                addr1={addr1} setAddr1={setAddr1}
                addr2={addr2} setAddr2={setAddr2}
                state={factoryState} setState={handleStateChange}
                city={city} setCity={setCity}
                district={district} setDistrict={setDistrict}
                pin={pin} setPin={setPin}
              />
              <div className="flex items-center gap-2 pt-1">
                <Checkbox id="billingSame" checked={billingSame} onCheckedChange={(v) => setBillingSame(!!v)} />
                <Label htmlFor="billingSame" className="text-sm cursor-pointer">Billing address same as company address</Label>
              </div>
              {!billingSame && (
                <div className="pt-2 border-t border-border">
                  <p className="text-xs font-medium text-muted-foreground mb-3">Billing Address</p>
                  <AddressFields
                    prefix="Billing"
                    addr1={bAddr1} setAddr1={setBAddr1}
                    addr2={bAddr2} setAddr2={setBAddr2}
                    state={bState} setState={setBState}
                    city={bCity} setCity={setBCity}
                    district={bDistrict} setDistrict={setBDistrict}
                    pin={bPin} setPin={setBPin}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 3: DISCOM & Connection */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">DISCOM & Connection Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>DISCOM *</Label>
                  <Select value={discom} onValueChange={setDiscom} disabled={!factoryState}>
                    <SelectTrigger><SelectValue placeholder={factoryState ? "Select DISCOM" : "Select state first"} /></SelectTrigger>
                    <SelectContent>{discoms.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Supply Voltage *</Label>
                  <Select value={voltage} onValueChange={setVoltage}>
                    <SelectTrigger><SelectValue placeholder="Select voltage" /></SelectTrigger>
                    <SelectContent>{SUPPLY_VOLTAGES.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Account Number *</Label>
                  <Input value={discomAccount} onChange={(e) => setDiscomAccount(e.target.value)} placeholder="Account number" />
                </div>
                <div className="space-y-1.5">
                  <Label>Meter Number *</Label>
                  <Input value={discomMeter} onChange={(e) => setDiscomMeter(e.target.value)} placeholder="Meter number" />
                </div>
                <div className="space-y-1.5">
                  <Label>Sanctioned Load</Label>
                  <div className="relative">
                    <Input value={load} onChange={(e) => setLoad(e.target.value)} type="number" placeholder="e.g. 5000" className="pr-10 text-sm" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">kVA</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Installation Voltage</Label>
                  <Input value={installationVoltage} onChange={(e) => setInstallationVoltage(e.target.value)} placeholder="e.g. 11 kV / 33 kV" />
                </div>
                <div className="space-y-1.5">
                  <Label>Meter Phase</Label>
                  <Select value={meterPhase} onValueChange={setMeterPhase}>
                    <SelectTrigger><SelectValue placeholder="Select phase" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Single">Single Phase</SelectItem>
                      <SelectItem value="Three">Three Phase</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Latitude</Label>
                  <Input value={mapLat} onChange={(e) => setMapLat(e.target.value)} placeholder="e.g. 19.0760" />
                </div>
                <div className="space-y-1.5">
                  <Label>Longitude</Label>
                  <div className="flex gap-2">
                    <Input value={mapLng} onChange={(e) => setMapLng(e.target.value)} placeholder="e.g. 72.8777" className="flex-1" />
                    <Button type="button" variant="outline" size="sm" onClick={() => setMapOpen(true)} className="shrink-0">
                      <MapPin className="w-4 h-4 mr-1" /> Map
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ═══ STEP 2: Business Identity ═══ */}
      {step === 1 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Company Identity</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>GSTIN *</Label>
                <Input value={gst} onChange={(e) => setGst(e.target.value.toUpperCase())} placeholder="22AAAAA0000A1Z5" maxLength={15} />
                {gst && !gstPattern.test(gst) && <p className="text-xs text-destructive">Invalid GST format</p>}
              </div>
              <div className="space-y-1.5">
                <Label>PAN Number *</Label>
                <Input value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} placeholder="AAAAA0000A" maxLength={10} />
                {pan && !panPattern.test(pan) && <p className="text-xs text-destructive">Invalid PAN format</p>}
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>Company License Number *</Label>
                <Input value={factoryLicense} onChange={(e) => setFactoryLicense(e.target.value)} placeholder="License number" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ═══ STEP 3: Company Contact Details ═══ */}
      {step === 2 && (
        <Card>
          <CardHeader><CardTitle className="text-sm">Company Contact Details</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Contact Person Name *</Label>
                <Input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Full name" />
              </div>
              <div className="space-y-1.5">
                <Label>Email *</Label>
                <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} type="email" placeholder="email@example.com" />
                {contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) && <p className="text-xs text-destructive">Invalid email</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Phone Number *</Label>
                <Input value={contactPhone} onChange={(e) => { if (/^\d{0,10}$/.test(e.target.value)) setContactPhone(e.target.value); }} placeholder="10-digit number" maxLength={10} />
                {contactPhone && contactPhone.length !== 10 && <p className="text-xs text-destructive">Must be 10 digits</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Alternate Phone</Label>
                <Input value={altPhone} onChange={(e) => { if (/^\d{0,10}$/.test(e.target.value)) setAltPhone(e.target.value); }} placeholder="Optional" maxLength={10} />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>WhatsApp Number</Label>
                <Input value={whatsapp} onChange={(e) => { if (/^\d{0,10}$/.test(e.target.value)) setWhatsapp(e.target.value); }} placeholder="Optional" maxLength={10} />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ═══ STEP 4: Bills & Documents Upload ═══ */}
      {step === 3 && (
        <div className="space-y-4">
          {/* OA Status */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">OA Status</CardTitle></CardHeader>
            <CardContent>
              <RadioGroup value={oaStatus} onValueChange={setOaStatus} className="space-y-2">
                {OA_STATUS_OPTIONS.map((opt) => (
                  <div key={opt.value} className="flex items-center gap-2">
                    <RadioGroupItem value={opt.value} id={opt.value} />
                    <Label htmlFor={opt.value} className="cursor-pointer text-sm">{opt.label}</Label>
                  </div>
                ))}
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Regulatory Documents (shown when Want to Join OA) */}
          {oaStatus === "want_to_join" && (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm">Regulatory Documents</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {REGULATORY_DOCUMENTS.map((doc) => {
                  const uploaded = regDocs[doc.id];
                  return (
                    <div key={doc.id} className="flex items-center gap-3 p-3 rounded-lg border border-border">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">{doc.name}</span>
                          {doc.mandatory && <Badge variant="outline" className="text-[10px] px-1.5">Mandatory</Badge>}
                        </div>
                        {uploaded && <p className="text-xs text-muted-foreground truncate mt-0.5">{uploaded.name}</p>}
                      </div>
                      <Badge variant={uploaded ? "default" : "secondary"} className="text-[10px] shrink-0">
                        {uploaded ? "Uploaded" : "Pending"}
                      </Badge>
                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0 text-xs"
                        onClick={() => {
                          const input = document.createElement("input");
                          input.type = "file";
                          input.onchange = (e) => {
                            const file = (e.target as HTMLInputElement).files?.[0];
                            if (file) setRegDocs((prev) => ({ ...prev, [doc.id]: file }));
                          };
                          input.click();
                        }}
                      >
                        <Upload className="w-3 h-3 mr-1" /> {uploaded ? "Re-upload" : "Upload"}
                      </Button>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Bill Upload Modules */}
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-sm">Bill Uploads</CardTitle></CardHeader>
            <CardContent className="space-y-6">
              <UploadSection
                title="Last 12 Months DISCOM Bills"
                description="Upload monthly DISCOM electricity bills for the past year"
                files={discomBills}
                onAdd={(f) => setDiscomBills((p) => [...p, ...f])}
                onRemove={(i) => setDiscomBills((p) => p.filter((_, j) => j !== i))}
              />

              {(oaStatus === "currently_using" || oaStatus === "want_to_join") && (
                <UploadSection
                  title="OA Settlement Bills"
                  description="Upload Open Access settlement bills"
                  files={oaBills}
                  onAdd={(f) => setOaBills((p) => [...p, ...f])}
                  onRemove={(i) => setOaBills((p) => p.filter((_, j) => j !== i))}
                />
              )}

              <UploadSection
                title="Daily Obligation Reports (DAM / GDAM / RTM)"
                description="Upload daily obligation and scheduling reports"
                files={dailyReports}
                onAdd={(f) => setDailyReports((p) => [...p, ...f])}
                onRemove={(i) => setDailyReports((p) => p.filter((_, j) => j !== i))}
              />

              <UploadSection
                title="Upload NOC"
                description="Upload No Objection Certificate"
                files={nocFiles}
                onAdd={(f) => setNocFiles((p) => [...p, ...f])}
                onRemove={(i) => setNocFiles((p) => p.filter((_, j) => j !== i))}
              />
            </CardContent>
          </Card>

          {/* Site Images — 2×2 grid */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm">Site Images</CardTitle>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-3.5 h-3.5 text-muted-foreground cursor-default" />
                    </TooltipTrigger>
                    <TooltipContent side="right" className="text-xs max-w-[220px]">
                      Infrastructure photos help verify site conditions during technical review. Recommended but not required to proceed.
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <p className="text-xs text-muted-foreground">Upload site photos for site verification</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <SiteImageUpload label="Meter Box" file={imgMeterBox} onFile={setImgMeterBox} onClear={() => setImgMeterBox(null)} />
                <SiteImageUpload label="Main Gate" file={imgMainGate} onFile={setImgMainGate} onClear={() => setImgMainGate(null)} />
                <SiteImageUpload label="Control Panel" file={imgControlPanel} onFile={setImgControlPanel} onClear={() => setImgControlPanel(null)} />
                <SiteImageUpload label="Transformer" file={imgTransformer} onFile={setImgTransformer} onClear={() => setImgTransformer(null)} />
              </div>

              {/* Other Images — Bulk Upload */}
              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-xs font-medium text-foreground">Other Images</p>
                  <Badge variant="outline" className="text-[10px]">Optional</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground mb-3">Upload additional site photos (bulk). These will appear in the Site Photos carousel on the meter insights page.</p>
                <div
                  className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-secondary/50 hover:bg-muted/20 transition-colors"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const files = Array.from(e.dataTransfer.files).filter(f => SITE_IMAGE_TYPES.includes(f.type) && f.size <= SITE_IMAGE_MAX_BYTES);
                    if (files.length > 0) setOtherImages(prev => [...prev, ...files]);
                  }}
                  onClick={() => {
                    const input = document.createElement("input");
                    input.type = "file";
                    input.accept = "image/jpeg,image/jpg,image/png";
                    input.multiple = true;
                    input.onchange = (e) => {
                      const files = Array.from((e.target as HTMLInputElement).files || []).filter(f => SITE_IMAGE_TYPES.includes(f.type) && f.size <= SITE_IMAGE_MAX_BYTES);
                      if (files.length > 0) setOtherImages(prev => [...prev, ...files]);
                    };
                    input.click();
                  }}
                >
                  <ImageIcon className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xs text-muted-foreground">Drag & drop or click to upload multiple images</p>
                  <p className="text-[10px] text-muted-foreground/60 mt-0.5">JPG / PNG · Max 10 MB each</p>
                </div>
                {otherImages.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {otherImages.map((file, idx) => (
                      <div key={idx} className="relative rounded-lg overflow-hidden border border-border aspect-video bg-muted/30 group">
                        <img src={URL.createObjectURL(file)} alt={`Other ${idx + 1}`} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <Button size="sm" variant="destructive" className="h-6 text-[10px] px-2" onClick={(e) => { e.stopPropagation(); setOtherImages(prev => prev.filter((_, i) => i !== idx)); }}>
                            <X className="w-3 h-3 mr-1" /> Remove
                          </Button>
                        </div>
                        <p className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[9px] px-1.5 py-0.5 truncate">{file.name}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => step === 0 ? navigate("/employee/sales/listings") : setStep((s) => s - 1)}>
          <ArrowLeft className="w-4 h-4 mr-2" /> {step === 0 ? "Cancel" : "Back"}
        </Button>
        {step < 3 ? (
          <Button onClick={() => setStep((s) => s + 1)} disabled={!canProceed()}>
            Save & Continue <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        ) : (
          <Button onClick={handleFinish} variant="secondary">
            <Check className="w-4 h-4 mr-2" /> Complete Onboarding
          </Button>
        )}
      </div>

      {/* Map Modal */}
      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm">Mark Location on Map</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="h-48 rounded-lg bg-muted/50 border border-border flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <MapPin className="w-8 h-8 mx-auto mb-2 text-secondary" />
                <p className="text-xs">Map placeholder — enter coordinates below</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Latitude</Label>
                <Input value={mapLat} onChange={(e) => setMapLat(e.target.value)} placeholder="e.g. 19.0760" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Longitude</Label>
                <Input value={mapLng} onChange={(e) => setMapLng(e.target.value)} placeholder="e.g. 72.8777" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setMapOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleMapConfirm} disabled={!mapLat || !mapLng}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SalesNewCustomer;
