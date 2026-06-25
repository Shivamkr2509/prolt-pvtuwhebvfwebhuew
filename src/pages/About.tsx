import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Zap, Target, Cpu, Shield, TrendingUp, Users, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ProfileMenu from "@/components/ProfileMenu";
import Breadcrumb from "@/components/Breadcrumb";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import probusLogo from "@/assets/probus-logo.png";
import { isAuthenticated } from "@/lib/auth";

const About = () => {
  const navigate = useNavigate();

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
            <ProltLogo size="lg" onClick={() => navigate("/")} />
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm">Help</Button>
            <ThemeToggle />
            <ProfileMenu />
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary via-primary/95 to-secondary/30 text-primary-foreground py-16">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Zap className="w-16 h-16 text-secondary" />
              <h1 className="text-5xl font-bold">Prolt</h1>
            </div>
            <p className="text-2xl font-semibold mb-4">Probus + Volt = Prolt</p>
            <p className="text-xl opacity-90">
              Get Best Energy at Cheapest Price
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-6 py-12">
        <Breadcrumb items={[{ label: "About" }]} />
        <div className="max-w-5xl mx-auto space-y-12">
          {/* Mission Section */}
          <Card className="p-8 bg-card border-border/40">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 rounded-lg bg-secondary/10">
                <Target className="w-8 h-8 text-secondary" />
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-4">Our Mission</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  Prolt empowers industrial energy consumers to achieve the lowest possible electricity costs 
                  through intelligent, predictive trading in the open access market. We combine cutting-edge 
                  AI technology with deep domain expertise to deliver transparent, data-driven energy 
                  procurement solutions.
                </p>
              </div>
            </div>
            
            <div className="grid md:grid-cols-3 gap-6 mt-8">
              <div className="text-center p-6 rounded-lg bg-muted">
                <Shield className="w-12 h-12 mx-auto mb-3 text-secondary" />
                <h3 className="font-semibold mb-2">Best Energy</h3>
                <p className="text-sm text-muted-foreground">
                  Optimized procurement from the most cost-effective sources
                </p>
              </div>
              <div className="text-center p-6 rounded-lg bg-muted">
                <TrendingUp className="w-12 h-12 mx-auto mb-3 text-secondary" />
                <h3 className="font-semibold mb-2">Best Rates</h3>
                <p className="text-sm text-muted-foreground">
                  90% prediction accuracy for maximum savings
                </p>
              </div>
              <div className="text-center p-6 rounded-lg bg-muted">
                <Users className="w-12 h-12 mx-auto mb-3 text-secondary" />
                <h3 className="font-semibold mb-2">Utmost Transparency</h3>
                <p className="text-sm text-muted-foreground">
                  Every calculation visible and traceable
                </p>
              </div>
            </div>
          </Card>

          {/* Technology Section */}
          <Card className="p-8 bg-card border-border/40">
            <div className="flex items-start gap-4 mb-6">
              <div className="p-3 rounded-lg bg-secondary/10">
                <Cpu className="w-8 h-8 text-secondary" />
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-4">Our Technology</h2>
                <p className="text-lg text-muted-foreground leading-relaxed mb-6">
                  Prolt leverages advanced neural networks and machine learning algorithms to predict 
                  energy consumption patterns with unprecedented accuracy. Our platform reconstructs 
                  15-minute load profiles from Time-of-Day (ToD) meter data and matches them against 
                  real-time IEX market prices.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="border-l-4 border-secondary pl-6 py-2">
                <h3 className="text-xl font-semibold mb-2">Predictive Trading Model</h3>
                <p className="text-muted-foreground">
                  Our AI-powered trading model achieves 90% prediction accuracy by analyzing historical 
                  consumption patterns, market trends, and regulatory constraints. This enables proactive 
                  bid placement in day-ahead markets for optimal cost savings.
                </p>
              </div>

              <div className="border-l-4 border-accent pl-6 py-2">
                <h3 className="text-xl font-semibold mb-2">Load Profile Reconstruction</h3>
                <p className="text-muted-foreground">
                  We transform coarse ToD billing data into granular 15-minute slot profiles, enabling 
                  precise matching with IEX clearing prices. This reconstruction accounts for seasonal 
                  variations, operational patterns, and demand characteristics unique to each facility.
                </p>
              </div>

              <div className="border-l-4 border-primary pl-6 py-2">
                <h3 className="text-xl font-semibold mb-2">Transparent Cost Modeling</h3>
                <p className="text-muted-foreground">
                  Every rupee of savings is fully explained. Our platform breaks down DISCOM rates, 
                  IEX market prices, regulatory charges (SLDC, STU, CTU), transmission losses, and 
                  banking adjustments—giving you complete visibility into cost components.
                </p>
              </div>
            </div>
          </Card>

          {/* Name Origin Section */}
          <Card className="p-8 bg-card border-secondary/30">
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-lg bg-secondary/10">
                <Zap className="w-8 h-8 text-secondary" />
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-4">The Prolt Name</h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  <p className="text-lg">
                    <strong className="text-foreground">Prolt</strong> is a fusion of two powerful concepts:
                  </p>
                  
                  <div className="grid md:grid-cols-2 gap-6 my-6">
                    <div className="p-6 rounded-lg bg-muted border border-border/40">
                      <div className="flex items-center gap-3 mb-3">
                        <img src={probusLogo} alt="Probus" className="h-8" />
                        <h3 className="text-xl font-bold text-foreground">Probus</h3>
                      </div>
                      <p className="text-sm">
                        Our parent company, Probus SmartThings, brings decades of expertise in 
                        energy management, IoT solutions, and industrial automation. Probus represents 
                        trust, innovation, and proven technology.
                      </p>
                    </div>
                    
                    <div className="p-6 rounded-lg bg-secondary/10 border border-secondary/30">
                      <div className="flex items-center gap-3 mb-3">
                        <Zap className="w-8 h-8 text-secondary" />
                        <h3 className="text-xl font-bold text-foreground">Volt</h3>
                      </div>
                      <p className="text-sm">
                        The fundamental unit of electrical potential. Volt symbolizes energy, power, 
                        and the electrical grid itself—the very domain where we help our customers 
                        optimize costs and maximize efficiency.
                      </p>
                    </div>
                  </div>

                  <p className="text-lg">
                    Together, <strong className="text-foreground">Prolt</strong> represents our commitment 
                    to bringing intelligent, proven technology to the world of energy procurement. Like 
                    a lightning bolt—fast, powerful, and transformative—we deliver immediate impact to 
                    your bottom line.
                  </p>
                </div>
              </div>
            </div>
          </Card>

          {/* CTA Section */}
          <div className="text-center py-8">
            <h2 className="text-2xl font-bold mb-4">Ready to Optimize Your Energy Costs?</h2>
            <p className="text-muted-foreground mb-6">
              Join leading industrial consumers who trust Prolt for transparent, intelligent energy trading.
            </p>
            <div className="flex gap-4 justify-center">
              <Button 
                size="lg" 
                variant="secondary"
                onClick={() => {
                  if (isAuthenticated()) {
                    navigate("/calculator");
                  } else {
                    navigate("/login?redirect=/calculator");
                  }
                }}
              >
                Try Savings Calculator
              </Button>
              <Button 
                size="lg" 
                variant="outline"
                onClick={() => {
                  if (isAuthenticated()) {
                    navigate("/consumer-home");
                  } else {
                    navigate("/login?redirect=/consumer-home");
                  }
                }}
              >
                View Dashboard
              </Button>
            </div>
          </div>
        </div>
      </div>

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

export default About;
