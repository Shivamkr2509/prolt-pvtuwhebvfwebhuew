import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { 
  Search, 
  Filter, 
  Calendar, 
  FileText, 
  Scale, 
  Building2, 
  Zap, 
  MapPin,
  ExternalLink,
  ArrowLeft,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProltLogo } from "@/components/ProltLogo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { GovernmentAnnouncement } from "@/components/GovernmentAnnouncements";

const categoryConfig = {
  CEA: { color: "bg-blue-500/15 text-blue-600 border-blue-500/30", icon: Building2, label: "CEA" },
  CERC: { color: "bg-purple-500/15 text-purple-600 border-purple-500/30", icon: Scale, label: "CERC" },
  SERC: { color: "bg-secondary/15 text-secondary border-secondary/30", icon: MapPin, label: "SERC" },
  Tariff: { color: "bg-amber-500/15 text-amber-600 border-amber-500/30", icon: Zap, label: "Tariff" },
  "State Regulation": { color: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30", icon: FileText, label: "State Regulation" },
};

const states = [
  "All States",
  "Uttar Pradesh",
  "Maharashtra",
  "Gujarat",
  "Tamil Nadu",
  "Karnataka",
  "Rajasthan",
  "Madhya Pradesh",
  "Andhra Pradesh",
  "Telangana",
  "West Bengal",
];

// Comprehensive mock archive data
const archiveData: GovernmentAnnouncement[] = [
  {
    id: "1",
    category: "CERC",
    title: "Revised Transmission Charges for Inter-State Open Access",
    description: "CERC issues new guidelines for transmission charges applicable to inter-state open access consumers effective from January 2025. The order revises PoC charges and introduces new methodology for loss calculation.",
    source: "CERC Circular No. 12/2024",
    publishedAt: "2024-12-15",
    isNew: true,
    documentUrl: "#",
  },
  {
    id: "2",
    category: "CEA",
    title: "Guidelines for Solar-Wind Hybrid Power Projects",
    description: "Updated technical standards and grid connectivity norms for hybrid renewable energy projects. Includes provisions for battery storage integration and DC coupling requirements.",
    source: "CEA Notification",
    publishedAt: "2024-12-10",
    isNew: true,
  },
  {
    id: "3",
    category: "SERC",
    title: "UPERC Order on Cross Subsidy Surcharge for FY 2024-25",
    description: "Uttar Pradesh Electricity Regulatory Commission announces revised CSS rates for industrial consumers. Applicable to HT and EHT consumers availing open access.",
    source: "UPERC Order No. 45/2024",
    publishedAt: "2024-12-05",
    state: "Uttar Pradesh",
    isNew: false,
  },
  {
    id: "4",
    category: "Tariff",
    title: "IEX Monthly Average Prices Report - November 2024",
    description: "Exchange publishes monthly price trends and trading volume analysis for DAM and RTM segments. Includes state-wise consumption patterns and peak hour analysis.",
    source: "IEX Market Report",
    publishedAt: "2024-12-01",
    isNew: false,
  },
  {
    id: "5",
    category: "State Regulation",
    title: "Revised OA Wheeling Charges for Uttar Pradesh",
    description: "UPPCL notifies updated wheeling and banking charges for open access consumers in the state. Effective from 1st December 2024.",
    source: "UPPCL Circular",
    publishedAt: "2024-11-28",
    state: "Uttar Pradesh",
    isNew: false,
  },
  {
    id: "6",
    category: "CERC",
    title: "Ancillary Services Regulations Amendment",
    description: "CERC amends regulations for ancillary services market operation. New provisions for frequency control and reserves procurement.",
    source: "CERC Regulation No. 8/2024",
    publishedAt: "2024-11-20",
    isNew: false,
  },
  {
    id: "7",
    category: "SERC",
    title: "MERC Tariff Order for FY 2024-25",
    description: "Maharashtra Electricity Regulatory Commission releases retail supply tariff order for FY 2024-25. Includes revised ToD multipliers and demand charges.",
    source: "MERC Order",
    publishedAt: "2024-11-15",
    state: "Maharashtra",
    isNew: false,
  },
  {
    id: "8",
    category: "CEA",
    title: "Technical Standards for Grid-Scale Battery Storage",
    description: "CEA notifies technical standards for grid-connected battery energy storage systems. Covers safety, testing, and commissioning requirements.",
    source: "CEA Technical Standards",
    publishedAt: "2024-11-10",
    isNew: false,
  },
  {
    id: "9",
    category: "State Regulation",
    title: "Gujarat OA Banking Policy Update",
    description: "GUVNL revises banking policy for renewable energy open access consumers. Introduces monthly banking with carry-forward provisions.",
    source: "GUVNL Notification",
    publishedAt: "2024-11-05",
    state: "Gujarat",
    isNew: false,
  },
  {
    id: "10",
    category: "Tariff",
    title: "Power Exchange Price Cap Revision",
    description: "CERC revises price cap for power exchanges. New ceiling prices effective from November 2024 for DAM and RTM segments.",
    source: "CERC Order",
    publishedAt: "2024-10-28",
    isNew: false,
  },
  {
    id: "11",
    category: "SERC",
    title: "TNERC Green Energy Open Access Regulations",
    description: "Tamil Nadu Electricity Regulatory Commission issues new regulations for green energy open access. Simplified procedure for RE procurement.",
    source: "TNERC Regulations",
    publishedAt: "2024-10-20",
    state: "Tamil Nadu",
    isNew: false,
  },
  {
    id: "12",
    category: "CERC",
    title: "Deviation Settlement Mechanism Amendments",
    description: "CERC modifies deviation settlement mechanism for grid discipline. New penalty structure for over-drawal during peak hours.",
    source: "CERC DSM Regulations",
    publishedAt: "2024-10-15",
    isNew: false,
  },
  {
    id: "13",
    category: "State Regulation",
    title: "Karnataka DISCOM Wheeling Charges Revision",
    description: "KERC approves revised wheeling charges for BESCOM, MESCOM, and other distribution utilities in Karnataka.",
    source: "KERC Order",
    publishedAt: "2024-10-08",
    state: "Karnataka",
    isNew: false,
  },
  {
    id: "14",
    category: "CEA",
    title: "Grid Code Amendment for RE Integration",
    description: "CEA amends Indian Electricity Grid Code for better integration of variable renewable energy. New forecasting and scheduling requirements.",
    source: "CEA Grid Code",
    publishedAt: "2024-10-01",
    isNew: false,
  },
  {
    id: "15",
    category: "Tariff",
    title: "GDAM Trading Session Extension",
    description: "Power exchanges extend Green Day-Ahead Market trading sessions. New timelines for bid submission and market clearing.",
    source: "Exchange Circular",
    publishedAt: "2024-09-25",
    isNew: false,
  },
  {
    id: "16",
    category: "SERC",
    title: "RERC Open Access Charges Order",
    description: "Rajasthan Electricity Regulatory Commission issues comprehensive order on open access charges including CSS, wheeling, and transmission.",
    source: "RERC Order",
    publishedAt: "2024-09-18",
    state: "Rajasthan",
    isNew: false,
  },
  {
    id: "17",
    category: "CERC",
    title: "Real Time Market Volume Enhancement",
    description: "CERC approves enhancement in RTM trading volumes and introduces 15-minute block delivery for better real-time balancing.",
    source: "CERC RTM Order",
    publishedAt: "2024-09-10",
    isNew: false,
  },
  {
    id: "18",
    category: "State Regulation",
    title: "Andhra Pradesh RE Policy 2024",
    description: "APERC notifies new renewable energy policy with incentives for solar and wind projects. Includes provisions for hybrid projects.",
    source: "APERC Policy Document",
    publishedAt: "2024-09-01",
    state: "Andhra Pradesh",
    isNew: false,
  },
];

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const AnnouncementsArchive = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("All States");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const filteredAnnouncements = useMemo(() => {
    let results = [...archiveData];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      results = results.filter(
        (a) =>
          a.title.toLowerCase().includes(query) ||
          a.description.toLowerCase().includes(query) ||
          a.source.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (categoryFilter !== "all") {
      results = results.filter((a) => a.category === categoryFilter);
    }

    // State filter
    if (stateFilter !== "All States") {
      results = results.filter((a) => a.state === stateFilter);
    }

    // Sort
    results.sort((a, b) => {
      const dateA = new Date(a.publishedAt).getTime();
      const dateB = new Date(b.publishedAt).getTime();
      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

    return results;
  }, [searchQuery, categoryFilter, stateFilter, sortOrder]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  const clearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setStateFilter("All States");
    setSortOrder("newest");
  };

  const hasActiveFilters = searchQuery || categoryFilter !== "all" || stateFilter !== "All States";

  return (
    <div className="min-h-screen bg-background text-foreground font-outfit">
      {/* Navigation */}
      <nav className="border-b border-border/30 bg-background/95 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => navigate("/")}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-16 bg-gradient-to-b from-secondary/5 to-transparent">
        <div className="container mx-auto px-6">
          <motion.div 
            className="text-center max-w-3xl mx-auto"
            initial="hidden"
            animate="visible"
            variants={fadeInUp}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary/10 border border-secondary/20 text-secondary mb-6">
              <FileText className="w-4 h-4" />
              <span className="text-sm font-medium">Regulatory Updates</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              Regulatory Announcements Archive
            </h1>
            <p className="text-muted-foreground text-lg">
              Browse all government notices on electricity tariffs, regulations, and policy updates 
              from CEA, CERC, SERCs, and state utilities.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Filters Section */}
      <section className="py-6 border-b border-border/30 sticky top-[73px] bg-background/95 backdrop-blur-sm z-40">
        <div className="container mx-auto px-6">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            {/* Search */}
            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search announcements..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap gap-3 items-center">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[160px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  <SelectItem value="CEA">CEA</SelectItem>
                  <SelectItem value="CERC">CERC</SelectItem>
                  <SelectItem value="SERC">SERC</SelectItem>
                  <SelectItem value="Tariff">Tariff</SelectItem>
                  <SelectItem value="State Regulation">State Regulation</SelectItem>
                </SelectContent>
              </Select>

              <Select value={stateFilter} onValueChange={setStateFilter}>
                <SelectTrigger className="w-[160px]">
                  <MapPin className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  {states.map((state) => (
                    <SelectItem key={state} value={state}>
                      {state}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as "newest" | "oldest")}>
                <SelectTrigger className="w-[140px]">
                  <Calendar className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Sort" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Most Recent</SelectItem>
                  <SelectItem value="oldest">Oldest First</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1">
                  <X className="w-4 h-4" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {/* Results count */}
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredAnnouncements.length} of {archiveData.length} announcements
          </div>
        </div>
      </section>

      {/* Announcements Grid */}
      <section className="py-12">
        <div className="container mx-auto px-6">
          {filteredAnnouncements.length === 0 ? (
            <div className="text-center py-16">
              <FileText className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No announcements found</h3>
              <p className="text-muted-foreground mb-4">
                Try adjusting your search or filter criteria
              </p>
              <Button variant="outline" onClick={clearFilters}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <motion.div 
              className="grid gap-4"
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
            >
              {filteredAnnouncements.map((announcement) => {
                const CategoryIcon = categoryConfig[announcement.category].icon;
                return (
                  <motion.div key={announcement.id} variants={fadeInUp}>
                    <Card className="p-5 hover:border-secondary/40 transition-colors group">
                      <div className="flex gap-4">
                        <div className={`p-3 rounded-xl ${categoryConfig[announcement.category].color} shrink-0 h-fit`}>
                          <CategoryIcon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <Badge 
                              variant="outline" 
                              className={`${categoryConfig[announcement.category].color}`}
                            >
                              {announcement.category}
                            </Badge>
                            {announcement.state && (
                              <Badge variant="outline" className="text-muted-foreground">
                                {announcement.state}
                              </Badge>
                            )}
                            {announcement.isNew && (
                              <Badge className="bg-destructive/15 text-destructive border-0">
                                NEW
                              </Badge>
                            )}
                          </div>
                          <h3 className="text-lg font-semibold text-foreground group-hover:text-secondary transition-colors mb-2">
                            {announcement.title}
                          </h3>
                          <p className="text-muted-foreground mb-3">
                            {announcement.description}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <FileText className="w-4 h-4" />
                                {announcement.source}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-4 h-4" />
                                {formatDate(announcement.publishedAt)}
                              </span>
                            </div>
                            {announcement.documentUrl && (
                              <Button variant="ghost" size="sm" className="gap-2 text-secondary">
                                View Document
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/30">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          <p>
            Announcements are sourced from official government publications. 
            For official documents, please visit the respective regulatory authority websites.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default AnnouncementsArchive;
