import { useState } from "react";
import { Bell, ExternalLink, FileText, Scale, Building2, Zap, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useNavigate } from "react-router-dom";

export interface GovernmentAnnouncement {
  id: string;
  category: 'CEA' | 'CERC' | 'SERC' | 'Tariff' | 'State Regulation';
  title: string;
  description: string;
  source: string;
  publishedAt: string;
  state?: string;
  documentUrl?: string;
  isNew: boolean;
}

const categoryConfig = {
  CEA: { color: "bg-blue-500/15 text-blue-600 border-blue-500/30", icon: Building2 },
  CERC: { color: "bg-purple-500/15 text-purple-600 border-purple-500/30", icon: Scale },
  SERC: { color: "bg-secondary/15 text-secondary border-secondary/30", icon: MapPin },
  Tariff: { color: "bg-amber-500/15 text-amber-600 border-amber-500/30", icon: Zap },
  "State Regulation": { color: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30", icon: FileText },
};

// Mock data for recent announcements
const recentAnnouncements: GovernmentAnnouncement[] = [
  {
    id: "1",
    category: "CERC",
    title: "Revised Transmission Charges for Inter-State Open Access",
    description: "CERC issues new guidelines for transmission charges applicable to inter-state open access consumers effective from January 2025.",
    source: "CERC Circular No. 12/2024",
    publishedAt: "2024-12-15",
    isNew: true,
  },
  {
    id: "2",
    category: "CEA",
    title: "Guidelines for Solar-Wind Hybrid Power Projects",
    description: "Updated technical standards and grid connectivity norms for hybrid renewable energy projects.",
    source: "CEA Notification",
    publishedAt: "2024-12-10",
    isNew: true,
  },
  {
    id: "3",
    category: "SERC",
    title: "UPERC Order on Cross Subsidy Surcharge for FY 2024-25",
    description: "Uttar Pradesh Electricity Regulatory Commission announces revised CSS rates for industrial consumers.",
    source: "UPERC Order No. 45/2024",
    publishedAt: "2024-12-05",
    state: "Uttar Pradesh",
    isNew: false,
  },
  {
    id: "4",
    category: "Tariff",
    title: "IEX Monthly Average Prices Report - November 2024",
    description: "Exchange publishes monthly price trends and trading volume analysis for DAM and RTM segments.",
    source: "IEX Market Report",
    publishedAt: "2024-12-01",
    isNew: false,
  },
  {
    id: "5",
    category: "State Regulation",
    title: "Revised OA Wheeling Charges for Uttar Pradesh",
    description: "UPPCL notifies updated wheeling and banking charges for open access consumers in the state.",
    source: "UPPCL Circular",
    publishedAt: "2024-11-28",
    state: "Uttar Pradesh",
    isNew: false,
  },
];

const GovernmentAnnouncements = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  
  const unreadCount = recentAnnouncements.filter(a => a.isNew).length;

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] p-0" align="end">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Government Announcements</h3>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {unreadCount} new
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Latest regulatory updates on CEA, CERC, SERC & tariffs
          </p>
        </div>

        <ScrollArea className="h-[350px]">
          <div className="p-2 space-y-2">
            {recentAnnouncements.map((announcement) => {
              const CategoryIcon = categoryConfig[announcement.category].icon;
              return (
                <div
                  key={announcement.id}
                  className="p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group"
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${categoryConfig[announcement.category].color} shrink-0`}>
                      <CategoryIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge 
                          variant="outline" 
                          className={`text-[10px] px-1.5 py-0 ${categoryConfig[announcement.category].color}`}
                        >
                          {announcement.category}
                        </Badge>
                        {announcement.state && (
                          <span className="text-[10px] text-muted-foreground">
                            {announcement.state}
                          </span>
                        )}
                        {announcement.isNew && (
                          <Badge className="bg-destructive/15 text-destructive text-[10px] px-1.5 py-0 border-0">
                            NEW
                          </Badge>
                        )}
                      </div>
                      <h4 className="text-sm font-medium text-foreground line-clamp-2 group-hover:text-secondary transition-colors">
                        {announcement.title}
                      </h4>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {announcement.description}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-muted-foreground">
                          {announcement.source}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {formatDate(announcement.publishedAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>

        <div className="p-3 border-t border-border">
          <Button 
            variant="ghost" 
            className="w-full justify-center gap-2 text-sm text-secondary hover:text-secondary"
            onClick={() => {
              setIsOpen(false);
              navigate("/announcements");
            }}
          >
            View All Announcements
            <ExternalLink className="w-4 h-4" />
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default GovernmentAnnouncements;
