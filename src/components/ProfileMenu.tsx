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
import { clearAuth, getUserType } from "@/lib/auth";

const ProfileMenu = () => {
  const navigate = useNavigate();
  const userType = getUserType();

  const handleLogout = () => {
    clearAuth();
    navigate("/");
  };

  const handleLogs = () => {
    navigate("/logs");
  };

  const handleSettings = () => {
    navigate("/settings");
  };

  const handleProfile = () => {
    if (userType === 'consumer') {
      navigate("/consumer-profile");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full">
          <User className="w-5 h-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>My Account</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {userType === 'consumer' && (
          <DropdownMenuItem onSelect={handleProfile} className="cursor-pointer">
            <UserCircle className="mr-2 w-4 h-4" />
            My Profile
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={handleSettings} className="cursor-pointer">
          <Settings className="mr-2 w-4 h-4" />
          Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleLogs} className="cursor-pointer">
          <FileText className="mr-2 w-4 h-4" />
          Logs
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={handleLogout} className="cursor-pointer">
          <LogOut className="mr-2 w-4 h-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ProfileMenu;
