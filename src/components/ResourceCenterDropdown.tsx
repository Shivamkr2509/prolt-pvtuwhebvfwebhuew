import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BookOpen, ChevronDown, FileText, Scale, Scroll, BarChart3 } from "lucide-react";

export const ResourceCenterDropdown = () => {
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <BookOpen className="w-4 h-4" />
          <span className="hidden md:inline">Resource Center</span>
          <ChevronDown className="w-3 h-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-52 bg-popover border border-border shadow-lg z-50"
      >
        <DropdownMenuItem 
          onClick={() => navigate('/circulars')}
          className="cursor-pointer flex items-center gap-2 py-2.5"
        >
          <FileText className="w-4 h-4 text-muted-foreground" />
          <span>Circulars</span>
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => navigate('/regulations')}
          className="cursor-pointer flex items-center gap-2 py-2.5"
        >
          <Scale className="w-4 h-4 text-muted-foreground" />
          <span>Regulation & Procedure</span>
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => navigate('/business-rules')}
          className="cursor-pointer flex items-center gap-2 py-2.5"
        >
          <Scroll className="w-4 h-4 text-muted-foreground" />
          <span>Business Rules</span>
        </DropdownMenuItem>
        <DropdownMenuItem 
          onClick={() => navigate('/reports')}
          className="cursor-pointer flex items-center gap-2 py-2.5"
        >
          <BarChart3 className="w-4 h-4 text-muted-foreground" />
          <span>Reports</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ResourceCenterDropdown;
