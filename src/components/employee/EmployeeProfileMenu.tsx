import { User, LogOut, FileText, Settings, UserCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate } from "react-router-dom";
import { clearEmployeeAuth, getEmployeeAuth } from "@/lib/employeeAuth";
import { toast } from "sonner";

const EmployeeProfileMenu = () => {
  const navigate = useNavigate();
  const auth = getEmployeeAuth();

  const handleLogout = () => {
    clearEmployeeAuth();
    toast.success("Logged out");
    navigate("/employee-login");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          <User className="w-5 h-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col">
            <span>My Account</span>
            {auth?.name && (
              <span className="text-xs font-normal text-muted-foreground">{auth.name}</span>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/employee/profile")} className="cursor-pointer">
          <UserCircle className="mr-2 w-4 h-4" />
          My Profile
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/settings")} className="cursor-pointer">
          <Settings className="mr-2 w-4 h-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate("/employee/audit-log")} className="cursor-pointer">
          <FileText className="mr-2 w-4 h-4" />
          Logs
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleLogout} className="cursor-pointer">
          <LogOut className="mr-2 w-4 h-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default EmployeeProfileMenu;
