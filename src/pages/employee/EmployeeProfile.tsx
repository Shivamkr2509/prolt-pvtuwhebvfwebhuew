import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Pencil, Check, X, Shield } from "lucide-react";
import { getEmployeeAuth, getEmployeeRole, setEmployeeAuth, logEmployeeAction } from "@/lib/employeeAuth";
import { toast } from "sonner";

const EmployeeProfile = () => {
  const auth = getEmployeeAuth();
  const role = getEmployeeRole();
  const [editingPhone, setEditingPhone] = useState(false);
  const [phone, setPhone] = useState(auth?.phone || "");

  const savePhone = () => {
    if (auth) {
      setEmployeeAuth({ ...auth, phone });
      logEmployeeAction("Profile Update", "Updated personal phone number", "success");
      toast.success("Phone updated");
    }
    setEditingPhone(false);
  };

  const initials = auth?.name?.split(" ").map(n => n[0]).join("").toUpperCase() || "E";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">My Profile</h1>

      <Card className="p-6">
        <div className="flex items-center gap-5 mb-6">
          <Avatar className="w-16 h-16 bg-secondary/20">
            <AvatarFallback className="text-xl font-bold text-secondary">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-semibold text-foreground">{auth?.name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="text-xs">{auth?.id}</Badge>
              <Badge className="bg-secondary/15 text-secondary border-secondary/30 text-xs capitalize">{role}</Badge>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Shield className="w-4 h-4" />
            <span>Non-editable fields are protected by admin policy</span>
          </div>

          {/* Non-editable */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Date of Joining</Label>
              <div className="text-sm font-medium text-foreground bg-muted/50 rounded-md px-3 py-2">{auth?.doj || "N/A"}</div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Assigned Role</Label>
              <div className="text-sm font-medium text-foreground bg-muted/50 rounded-md px-3 py-2 capitalize">{role}</div>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs text-muted-foreground">Official Email</Label>
              <div className="text-sm font-medium text-foreground bg-muted/50 rounded-md px-3 py-2">{auth?.email}</div>
            </div>
          </div>

          {/* Editable phone */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Personal Mobile</Label>
            {editingPhone ? (
              <div className="flex items-center gap-2">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="max-w-xs" />
                <Button size="icon" variant="ghost" onClick={savePhone}><Check className="w-4 h-4 text-secondary" /></Button>
                <Button size="icon" variant="ghost" onClick={() => setEditingPhone(false)}><X className="w-4 h-4" /></Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{phone || "Not set"}</span>
                <Button size="icon" variant="ghost" onClick={() => setEditingPhone(true)}><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></Button>
              </div>
            )}
          </div>

          {/* Password */}
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Password</Label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-foreground">••••••••</span>
              <Button size="sm" variant="outline" onClick={() => toast.info("Password change flow — coming soon")}>Change Password</Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default EmployeeProfile;
