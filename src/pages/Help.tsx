import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { 
  Search, 
  BookOpen, 
  PlayCircle, 
  Headphones, 
  Rocket, 
  Receipt, 
  BarChart3, 
  Shield,
  ArrowLeft,
  Mail,
  Phone,
  Copy,
  Check,
  FileText
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProfileMenu from "@/components/ProfileMenu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { toast } from "sonner";
import { ProltLogo } from "@/components/ProltLogo";
import probusLogo from "@/assets/probus-logo.png";

const Help = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const faqs = [
    {
      question: "What is Prolt and how does it work?",
      answer: "Prolt helps you get best energy at cheapest price. Our platform helps industrial consumers optimize their electricity costs through intelligent open access (OA) procurement. We analyze your consumption patterns, predict optimal procurement times, and provide transparent cost breakdowns showing potential savings of up to 69% vs. traditional DISCOM rates.",
    },
    {
      question: "How accurate is the savings calculator?",
      answer: "Our predictive model achieves 90% accuracy by analyzing historical consumption data, market trends, and regulatory factors. The calculator reconstructs 15-minute load profiles from your ToD meter data and matches them against real IEX clearing prices to provide realistic savings estimates.",
    },
    {
      question: "What data do I need to get started?",
      answer: "To use Prolt, you'll need: 1) Your electricity bills (PDF or CSV format) showing ToD consumption data, 2) State and voltage level information, 3) Contracted KVA and meter details. Our onboarding wizard guides you through uploading and verifying this information step-by-step.",
    },
    {
      question: "Which states and voltage levels are supported?",
      answer: "Currently, Prolt supports Uttar Pradesh for HV (High Voltage) and EHV (Extra High Voltage) consumers. We're actively expanding to more states including Maharashtra, Gujarat, Tamil Nadu, and Karnataka. Contact our sales team for updates on your specific state.",
    },
    {
      question: "How are regulatory charges calculated?",
      answer: "We include all applicable charges: SLDC (State Load Dispatch Center), STU (State Transmission Utility), CTU (Central Transmission Utility), distribution charges, line losses, and cross-subsidy surcharge. Each charge is itemized and can be viewed in detail using our transparent calculation breakdowns.",
    },
    {
      question: "Can I export reports for my management team?",
      answer: "Yes! Prolt offers multiple export formats: 1) CSV files with detailed slot-by-slot calculations, 2) One-page PDF sales summaries with key KPIs and charts, 3) PowerPoint slides for board presentations. All exports maintain full transparency with calculation methodologies included.",
    },
    {
      question: "What is the ToD tariff and why is it important?",
      answer: "Time-of-Day (ToD) tariff is a pricing structure where electricity rates vary based on the time of consumption. Peak hours have higher rates, while off-peak hours are cheaper. Understanding your ToD consumption pattern is crucial for OA trading, as it allows strategic procurement during low-price IEX slots.",
    },
    {
      question: "Is my data secure on the Prolt platform?",
      answer: "Absolutely. We implement enterprise-grade security with encrypted data storage, secure authentication, and role-based access controls. Your consumption data, financial information, and business details are protected with industry-standard encryption both in transit and at rest.",
    },
  ];

  const helpTopics = [
    { id: 'getting-started', title: 'Getting Started', description: 'New to Prolt? Start here.', icon: Rocket },
    { id: 'savings-billing', title: 'Savings & Billing', description: 'Understand your statements.', icon: Receipt },
    { id: 'load-forecasting', title: 'Load Profile & Forecasting', description: 'Manage your energy profile.', icon: BarChart3 },
    { id: 'account-security', title: 'Account & Security', description: 'Keep your account secure.', icon: Shield },
  ];

  const recommendedArticles = [
    { id: 1, title: 'Understanding Real-Time Energy Markets' },
    { id: 2, title: 'Optimizing Your Load Forecast Accuracy' },
    { id: 3, title: 'Setting Up Two-Factor Authentication (2FA)' },
  ];

  // Searchable items for suggestions
  const searchableItems = [
    ...helpTopics.map(topic => ({ type: 'topic', title: topic.title, id: topic.id })),
    ...faqs.map((faq, index) => ({ type: 'faq', title: faq.question, id: `faq-${index}` })),
    ...recommendedArticles.map(article => ({ type: 'article', title: article.title, id: `article-${article.id}` })),
  ];

  const suggestions = searchQuery.trim() 
    ? searchableItems.filter(item => 
        item.title.toLowerCase().includes(searchQuery.toLowerCase())
      ).slice(0, 6)
    : [];

  const filteredFaqs = faqs.filter(
    (faq) =>
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSuggestionClick = (item: typeof searchableItems[0]) => {
    setSearchQuery(item.title);
    setShowSuggestions(false);
    
    // Scroll to relevant section
    if (item.type === 'faq') {
      const faqSection = document.getElementById('faq-section');
      faqSection?.scrollIntoView({ behavior: 'smooth' });
    } else if (item.type === 'topic') {
      const topicsSection = document.getElementById('topics-section');
      topicsSection?.scrollIntoView({ behavior: 'smooth' });
    } else if (item.type === 'article') {
      const articlesSection = document.getElementById('articles-section');
      articlesSection?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleCopyPhone = () => {
    navigator.clipboard.writeText('+91 123 456 7890');
    setCopied(true);
    toast.success('Phone number copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background font-outfit">
      {/* Navigation */}
      <nav className="border-b border-border/30 bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="mr-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div onClick={() => navigate('/')} className="cursor-pointer">
              <ProltLogo size="lg" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Hero Section with Gradient - Matching Calculator page */}
      <div className="relative bg-gradient-to-br from-[hsl(159,67%,12%)] via-[hsl(159,60%,18%)] to-[hsl(178,80%,25%)] dark:from-[hsl(159,67%,8%)] dark:via-[hsl(159,60%,14%)] dark:to-[hsl(178,70%,20%)] py-16 overflow-hidden">
        {/* Wave Pattern Background */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 1440 320" preserveAspectRatio="none">
            <path fill="currentColor" d="M0,160L48,176C96,192,192,224,288,213.3C384,203,480,149,576,138.7C672,128,768,160,864,181.3C960,203,1056,213,1152,197.3C1248,181,1344,139,1392,117.3L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path>
          </svg>
        </div>
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-[hsl(60,62%,96%)] mb-4">
              Prolt Help Center
            </h1>
            <p className="text-xl text-[hsl(60,40%,80%)] mb-8">
              How can we help you today?
            </p>
            
            {/* Search Bar with Suggestions */}
            <div ref={searchRef} className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-3.5 w-5 h-5 text-muted-foreground" />
              <Input
                placeholder="Search for help..."
                className="pl-12 h-12 text-lg bg-background/95 border-0 shadow-lg"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
              />
              
              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-xl z-50 overflow-hidden">
                  {suggestions.map((item, index) => (
                    <button
                      key={index}
                      className="w-full px-4 py-3 text-left hover:bg-muted/50 flex items-center gap-3 transition-colors"
                      onClick={() => handleSuggestionClick(item)}
                    >
                      <span className="text-xs px-2 py-0.5 rounded bg-accent/20 text-accent capitalize">
                        {item.type}
                      </span>
                      <span className="text-foreground">{item.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-12">
        <div className="max-w-5xl mx-auto">
          
          {/* Quick Links */}
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <Card className="p-6 bg-card border-border/40 hover:border-secondary/50 hover:shadow-lg transition-all cursor-pointer group">
              <BookOpen className="w-10 h-10 text-secondary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold mb-2">User Guides</h3>
              <p className="text-sm text-muted-foreground">
                Step-by-step documentation.
              </p>
            </Card>

            <Card className="p-6 bg-card border-border/40 hover:border-secondary/50 hover:shadow-lg transition-all cursor-pointer group">
              <PlayCircle className="w-10 h-10 text-secondary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold mb-2">Video Tutorials</h3>
              <p className="text-sm text-muted-foreground">
                Watch and learn with our guides.
              </p>
            </Card>

            <Card 
              className="p-6 bg-card border-border/40 hover:border-secondary/50 hover:shadow-lg transition-all cursor-pointer group"
              onClick={() => navigate("/contact")}
            >
              <Headphones className="w-10 h-10 text-secondary mb-4 group-hover:scale-110 transition-transform" />
              <h3 className="font-semibold mb-2">Contact Support</h3>
              <p className="text-sm text-muted-foreground">
                Get in touch with our team.
              </p>
            </Card>
          </div>

          {/* Explore Help Topics */}
          <div id="topics-section" className="mb-12">
            <h2 className="text-2xl font-bold mb-6">Explore Help Topics</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {helpTopics.map((topic) => (
                <Card 
                  key={topic.id}
                  className="p-6 glass-card border-border/50 hover:border-accent/30 hover:shadow-md transition-all cursor-pointer group"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-lg bg-accent/10 group-hover:bg-accent/20 transition-colors">
                      <topic.icon className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{topic.title}</h3>
                      <p className="text-sm text-muted-foreground">{topic.description}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* FAQ + Recommended Articles */}
          <div className="grid lg:grid-cols-3 gap-8 mb-12">
            {/* FAQ Section */}
            <div id="faq-section" className="lg:col-span-2">
              <Card className="p-6 glass-card border-border/50">
                <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
                <Accordion type="single" collapsible className="w-full">
                  {filteredFaqs.map((faq, index) => (
                    <AccordionItem key={index} value={`item-${index}`}>
                      <AccordionTrigger className="text-left">
                        {faq.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-muted-foreground">
                        {faq.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                
                {filteredFaqs.length === 0 && (
                  <p className="text-center text-muted-foreground py-8">
                    No FAQs found matching your search.
                  </p>
                )}
              </Card>
            </div>

            {/* Recommended Articles */}
            <div id="articles-section">
              <Card className="p-6 glass-card border-border/50">
                <h3 className="font-semibold mb-4">Recommended Articles</h3>
                <div className="space-y-3">
                  {recommendedArticles.map((article) => (
                    <button
                      key={article.id}
                      className="w-full text-left p-3 rounded-lg hover:bg-muted/50 transition-colors flex items-start gap-3 group"
                    >
                      <FileText className="w-5 h-5 text-accent mt-0.5 shrink-0" />
                      <span className="text-sm group-hover:text-accent transition-colors">
                        {article.title}
                      </span>
                    </button>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* Still Need Help */}
          <Card className="p-8 glass-card border-accent/30 text-center">
            <h2 className="text-2xl font-bold mb-4">Still Need Help?</h2>
            <p className="text-muted-foreground mb-6">
              Our support team is ready to assist you with any questions or issues.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg" 
                className="gap-2"
                asChild
              >
                <a href="mailto:info@probus.com">
                  <Mail className="w-5 h-5" />
                  Email Support
                </a>
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                className="gap-2"
                onClick={() => setCallModalOpen(true)}
              >
                <Phone className="w-5 h-5" />
                Schedule a Call
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Call Us Modal */}
      <Dialog open={callModalOpen} onOpenChange={setCallModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Phone className="w-5 h-5 text-accent" />
              Call Us
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-muted-foreground">
              Our support team is available Monday - Friday, 9AM to 6PM IST.
            </p>
            <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
              <Phone className="w-5 h-5 text-accent" />
              <span className="text-lg font-semibold">+91 123 456 7890</span>
            </div>
            <div className="flex gap-3">
              <Button 
                className="flex-1 gap-2" 
                onClick={handleCopyPhone}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Number'}
              </Button>
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={() => setCallModalOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="border-t border-border/40 bg-card/30 mt-12">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <span>Powered by</span>
            <img src={probusLogo} alt="Probus" className="h-5" />
            <span className="font-medium text-foreground">Probus SmartThings</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Help;
