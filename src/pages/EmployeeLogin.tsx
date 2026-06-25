import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { RefreshCw, Eye, EyeOff, ArrowLeft, Lock, Mail, ShieldCheck, Briefcase } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import { setEmployeeAuth, isEmployeeAuthenticated, setEmployeeRole, logEmployeeAction } from "@/lib/employeeAuth";
import { setSalesRoleData, MOCK_EMPLOYEES, SALES_ROLE_LABELS, type SalesRole } from "@/lib/salesRBACData";
import { setOpsRoleData, OPS_MOCK_EMPLOYEES, OPS_ROLE_LABELS, type OpsRole } from "@/lib/opsRBACData";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import authHeroVisual from "@/assets/auth-hero-visual.jpg";

function generateCaptcha() {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

const ROLES = [
  { value: "sales", label: "Sales & CRM", description: "Fleet monitoring, MCP & customer ops" },
  { value: "operations", label: "Operations", description: "OA applications, trade ops & field" },
  { value: "document-repository", label: "Document Repository", description: "Regulatory documents, compliance records & repository management" },
  { value: "finance", label: "Finance", description: "Reconciliation, invoices & collections" },
];

const OPS_SUB_ROLES: { value: OpsRole; label: string; desc: string }[] = [
  { value: "ops_head", label: "Operations Head", desc: "National command center" },
  { value: "ptp_state_head", label: "PTP / State Head", desc: "State-level trade & ops management" },
  { value: "ops_crm", label: "Ops CRM", desc: "OA application fulfillment" },
  { value: "field_maintenance", label: "Field Maintenance", desc: "Site visits & installations" },
];

const SALES_SUB_ROLES: { value: SalesRole; label: string; desc: string }[] = [
  { value: "sales_crm", label: "Sales CRM", desc: "Frontline onboarding & tickets" },
  { value: "state_head", label: "Sales State Head", desc: "State-level team management" },
  { value: "regional_head", label: "Sales Region Head", desc: "Multi-state oversight" },
  { value: "sales_head", label: "Sales Head", desc: "National sales visibility" },
];

const EmployeeLogin = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("sales");
  const [salesSubRole, setSalesSubRole] = useState<SalesRole>("sales_crm");
  const [opsSubRole, setOpsSubRole] = useState<OpsRole>("ops_crm");
  const [showPassword, setShowPassword] = useState(false);
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isEmployeeAuthenticated()) {
      const existingRole = localStorage.getItem("employeeRole") || "sales";
      const landingPaths: Record<string, string> = { sales: "/employee/sales", "document-repository": "/employee/document-repository", finance: "/employee/finance", operations: "/employee/ops" };
      navigate(landingPaths[existingRole] || "/employee/sales", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePos({ x: (e.clientX - rect.left) / rect.width - 0.5, y: (e.clientY - rect.top) / rect.height - 0.5 });
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error("Please fill all fields"); return; }
    if (captchaInput !== captcha) { toast.error("Invalid captcha"); setCaptcha(generateCaptcha()); setCaptchaInput(""); return; }

    // Find matching mock employee for sales roles
    const matchedEmp = role === "sales"
      ? MOCK_EMPLOYEES.find(e => e.salesRole === salesSubRole) || MOCK_EMPLOYEES[0]
      : null;

    // Find matching mock employee for ops roles
    const matchedOpsEmp = role === "operations"
      ? OPS_MOCK_EMPLOYEES.find(e => e.opsRole === opsSubRole) || OPS_MOCK_EMPLOYEES[0]
      : null;

    setEmployeeAuth({
      id: matchedEmp?.id || matchedOpsEmp?.id || "EMP-001",
      name: matchedEmp?.name || matchedOpsEmp?.name || "Nidhi Sharma",
      email,
      role,
      doj: "2023-06-15",
      phone: "9876543210",
    });
    setEmployeeRole(role);

    // Set sales-specific RBAC data
    if (role === "sales" && matchedEmp) {
      setSalesRoleData(salesSubRole, matchedEmp.assignedState, matchedEmp.assignedRegion, matchedEmp.id);
    }

    // Set ops-specific RBAC data
    if (role === "operations" && matchedOpsEmp) {
      setOpsRoleData(opsSubRole, matchedOpsEmp.assignedState, matchedOpsEmp.id);
    }

    const roleLabel = role === "sales" ? ` (${SALES_ROLE_LABELS[salesSubRole]})` : role === "operations" ? ` (${OPS_ROLE_LABELS[opsSubRole]})` : "";
    logEmployeeAction("Login", `Employee Portal Login as ${role}${roleLabel}`, "success", { category: "Login" });
    toast.success("Login successful");

    // Route based on role
    let targetPath = "/employee/sales";
    if (role === "sales") {
      targetPath = "/employee/sales";
    } else if (role === "operations") {
      targetPath = "/employee/ops";
    } else {
      const landingPaths: Record<string, string> = { "document-repository": "/employee/document-repository", finance: "/employee/finance" };
      targetPath = landingPaths[role] || `/employee/${role}`;
    }
    navigate(targetPath);
  };

  return (
    <div ref={containerRef} className="min-h-screen h-screen flex flex-col lg:flex-row overflow-hidden font-outfit w-full">
      {/* Left visual panel */}
      <div className="relative w-full lg:w-[60%] h-[25vh] lg:h-full overflow-hidden">
        <motion.img
          src={authHeroVisual}
          alt="Employee Portal"
          className="absolute inset-0 w-full h-full object-cover"
          animate={{ scale: [1, 1.05, 1], x: mousePos.x * 8, y: mousePos.y * 8 }}
          transition={{ scale: { duration: 20, repeat: Infinity, ease: "easeInOut" }, x: { duration: 0.5 }, y: { duration: 0.5 } }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <div className="relative z-10 h-full flex flex-col items-center justify-center px-8 lg:px-16">
          <motion.div className="relative mb-6 hidden lg:flex items-center justify-center" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.6 }}>
            <motion.div className="absolute w-24 h-24 rounded-full bg-secondary/30 blur-xl" animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }} transition={{ duration: 2, repeat: Infinity }} />
            <ProltLogo size="xl" colorMode="light" />
          </motion.div>
          <motion.p className="text-white text-2xl font-medium text-center mt-4 hidden lg:block drop-shadow-lg" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            Employee Command Center
          </motion.p>
          <motion.p className="text-white/80 text-base mt-2 hidden lg:block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
            Internal Operations Portal
          </motion.p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="relative flex-1 lg:w-[40%] min-h-[75vh] lg:min-h-full bg-background flex items-center justify-center p-6 lg:p-12 overflow-y-auto">
        <div className="absolute top-4 right-4"><ThemeToggle /></div>

        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <div className="lg:hidden mb-4"><ProltLogo size="md" /></div>
            <div className="flex items-center justify-center gap-2 mb-2">
              <ShieldCheck className="w-5 h-5 text-secondary" />
              <span className="text-xs font-medium text-secondary uppercase tracking-wider">Staff Access Only</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground">Employee Login</h1>
            <p className="text-sm text-muted-foreground">Select your role and sign in to access the command center</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Role Selector */}
            <div className="space-y-2">
              <Label className="text-sm font-medium flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" /> Select Role
              </Label>
              <RadioGroup value={role} onValueChange={setRole} className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ROLES.map((r) => (
                  <Label
                    key={r.value}
                    htmlFor={`role-${r.value}`}
                    className={`flex flex-col items-center gap-1 rounded-lg border-2 p-3 cursor-pointer transition-all text-center ${
                      role === r.value
                        ? "border-secondary bg-secondary/10"
                        : "border-border hover:border-muted-foreground/30"
                    }`}
                  >
                    <RadioGroupItem value={r.value} id={`role-${r.value}`} className="sr-only" />
                    <span className="text-sm font-semibold">{r.label}</span>
                    <span className="text-[10px] text-muted-foreground leading-tight">{r.description}</span>
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {/* Sales Sub-Role Selector */}
            {role === "sales" && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Sales Hierarchy Role</Label>
                <Select value={salesSubRole} onValueChange={(v) => setSalesSubRole(v as SalesRole)}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SALES_SUB_ROLES.map(sr => (
                      <SelectItem key={sr.value} value={sr.value}>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{sr.label}</span>
                          <span className="text-[10px] text-muted-foreground">{sr.desc}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Operations Sub-Role Selector */}
            {role === "operations" && (
              <div className="space-y-2">
                <Label className="text-sm font-medium">Operations Hierarchy Role</Label>
                <Select value={opsSubRole} onValueChange={(v) => setOpsSubRole(v as OpsRole)}>
                  <SelectTrigger className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPS_SUB_ROLES.map(sr => (
                      <SelectItem key={sr.value} value={sr.value}>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{sr.label}</span>
                          <span className="text-[10px] text-muted-foreground">{sr.desc}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="emp-email" className="text-sm font-medium">Employee Email / ID</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input id="emp-email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="employee@probus.com" className="pl-10" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="emp-pwd" className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input id="emp-pwd" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="pl-10 pr-10" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Captcha */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Security Captcha</Label>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-muted rounded-lg px-4 py-2.5 font-mono text-lg tracking-[0.3em] text-foreground select-none text-center line-through decoration-muted-foreground/30">{captcha}</div>
                <Button type="button" variant="outline" size="icon" onClick={() => { setCaptcha(generateCaptcha()); setCaptchaInput(""); }}><RefreshCw className="w-4 h-4" /></Button>
              </div>
              <Input value={captchaInput} onChange={(e) => setCaptchaInput(e.target.value)} placeholder="Enter captcha" className="font-mono tracking-wider" />
            </div>

            <Button type="submit" className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold h-11">
              Sign In
            </Button>
          </form>

          <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="w-full text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Main Site
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeLogin;
