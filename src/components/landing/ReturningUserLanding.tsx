import { MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useNavigate } from 'react-router-dom';
import { ProltLogo } from '@/components/ProltLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import ProfileMenu from '@/components/ProfileMenu';
import GovernmentAnnouncements from '@/components/GovernmentAnnouncements';

import { AnimatedHeroBackground } from './AnimatedHeroBackground';
import { MarketPulseMarquee } from './MarketPulseMarquee';
import { SecondaryNavMenu } from './SecondaryNavMenu';
import { MobileNav } from './MobileNav';
import { ScrollToTop } from './ScrollToTop';
import { useReturningUserData } from '@/hooks/useReturningUserData';
import heroReturningImage from '@/assets/landing/hero-returning.jpg';
import {
  ArrowRight,
  TrendingUp,
  Zap,
  AlertTriangle,
  Clock,
  FileText,
  Calculator,
  Trash2,
  BarChart3,
  HeadphonesIcon,
  Activity,
  Bell,
  ChevronRight,
  PlayCircle,
  User,
  Loader2,
} from 'lucide-react';

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const glowPulse = {
  initial: { opacity: 0.5 },
  animate: {
    opacity: [0.5, 1, 0.5],
    transition: { duration: 2, repeat: Infinity }
  }
};

const quickAccessItems = [
  { icon: BarChart3, label: 'Audit Engine', href: '/consumer-home', color: 'text-secondary' },
  { icon: Activity, label: 'Bid Manager', href: '/energy-request', color: 'text-accent' },
  { icon: Calculator, label: 'Landed Cost Calc', href: '/savings-assistant', color: 'text-purple-500' },
  { icon: Trash2, label: 'Data Removal', href: '/settings', color: 'text-orange-500' },
  { icon: FileText, label: 'Reports', href: '/bills-documents', color: 'text-blue-500' },
  { icon: HeadphonesIcon, label: 'Support', href: '/contact', color: 'text-green-500' },
];

export function ReturningUserLanding() {
  const navigate = useNavigate();
  const { kpis, resumeAction, alerts, notifications, profileCompletion, isLoading } = useReturningUserData();

  const handleAnchorNav = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-outfit">
      {/* Navigation */}
      <nav className="glass-nav fixed top-0 left-0 right-0 z-50">
        <div className="container mx-auto px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
          <ProltLogo size="lg" onClick={() => navigate("/")} />
          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden md:flex items-center gap-3">
              <GovernmentAnnouncements />
              <ThemeToggle />
              <ProfileMenu />
            </div>
            <MobileNav onAnchorNav={handleAnchorNav} />
          </div>
        </div>
      </nav>

      {/* Secondary Navigation Menu */}
      <SecondaryNavMenu className="fixed top-[72px] left-0 right-0 z-40" />

      {/* Scroll to Top */}
      <ScrollToTop threshold={500} />

      {/* Market Pulse Marquee */}
      <MarketPulseMarquee className="mt-[52px]" />

      {/* Hero Section - Vertical Stack: Image on Top, Content Below */}
      <section className="h-screen max-h-screen flex flex-col pt-[140px]">
        {/* Hero Image - Top Section with FULL VISIBILITY */}
        <div className="relative h-[45vh] md:h-[50vh] w-full flex-shrink-0">
          <AnimatedHeroBackground
            imageSrc={heroReturningImage}
            overlayColor="blue"
            intensity="light"
            enableParticles={false}
            enableKenBurns={true}
            enableScanlines={false}
          />
          {/* NO overlay - full image visibility */}
        </div>
        {/* Hero Content - Below Image on Solid Background */}
        <div className="flex-1 flex items-center justify-center bg-background py-4 lg:py-6 px-6">
          <motion.div
            className="max-w-6xl mx-auto text-center"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            {/* Main Banner Text */}
            <motion.h1 
              variants={fadeInUp}
              className="text-2xl md:text-3xl lg:text-4xl font-bold leading-tight mb-6"
            >
              Get Best Energy at <span className="text-secondary">Best Price</span>
            </motion.h1>

            {/* KPI Ribbon */}
            <motion.div 
              variants={fadeInUp}
              className="flex flex-wrap items-center justify-center gap-3 md:gap-6"
            >
              {/* Daily Savings KPI */}
              <motion.div 
                className="flex items-center gap-3 bg-card/80 backdrop-blur-xl border border-secondary/30 rounded-xl px-4 py-3"
                whileHover={{ scale: 1.05, y: -2 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <div className="p-2 rounded-lg bg-secondary/20">
                  <TrendingUp className="w-4 h-4 lg:w-5 lg:h-5 text-secondary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Daily Savings</p>
                  {isLoading ? (
                    <Skeleton className="h-6 w-20" />
                  ) : (
                    <motion.p 
                      className="text-lg lg:text-xl font-bold text-secondary"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                    >
                      ₹{kpis.dailySavings.toLocaleString()}
                    </motion.p>
                  )}
                </div>
              </motion.div>

              {/* Load Factor KPI */}
              <motion.div 
                className="flex items-center gap-3 bg-card/80 backdrop-blur-xl border border-accent/30 rounded-xl px-4 py-3"
                whileHover={{ scale: 1.05, y: -2 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <div className="p-2 rounded-lg bg-accent/20">
                  <Zap className="w-4 h-4 lg:w-5 lg:h-5 text-accent" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Load Factor</p>
                  {isLoading ? (
                    <Skeleton className="h-6 w-14" />
                  ) : (
                    <motion.p 
                      className="text-lg lg:text-xl font-bold text-accent"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.3 }}
                    >
                      {kpis.loadFactor.toFixed(2)}
                    </motion.p>
                  )}
                </div>
              </motion.div>

              {/* Active Bids KPI */}
              <motion.div 
                className="flex items-center gap-3 bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl px-4 py-3"
                whileHover={{ scale: 1.05, y: -2 }}
                transition={{ type: 'spring', stiffness: 300 }}
              >
                <div className="p-2 rounded-lg bg-primary/20">
                  <Activity className="w-4 h-4 lg:w-5 lg:h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Active Bids</p>
                  {isLoading ? (
                    <Skeleton className="h-6 w-10" />
                  ) : (
                    <motion.p 
                      className="text-lg lg:text-xl font-bold"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.5, delay: 0.4 }}
                    >
                      {kpis.activeBids}
                    </motion.p>
                  )}
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Action Center Grid */}
      <section className="py-8 -mt-16 relative z-20">
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            {/* Resume Action Card - Glassmorphism */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
              <Card className="p-6 bg-card/60 backdrop-blur-xl border-secondary/30 h-full">
                <div className="flex items-center gap-2 mb-4">
                  <PlayCircle className="w-5 h-5 text-secondary" />
                  <h3 className="font-semibold">Resume Your Work</h3>
                </div>
                {isLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-2 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : resumeAction ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">You were working on:</p>
                      <p className="font-medium">{resumeAction.title}</p>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-sm mb-1">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{resumeAction.progress}%</span>
                      </div>
                      <Progress value={resumeAction.progress} className="h-2" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="w-3 h-3" />
                      <span>Last updated {resumeAction.lastUpdated}</span>
                    </div>
                    <Button 
                      className="w-full bg-secondary hover:bg-secondary/90 group"
                      onClick={() => navigate(resumeAction.href)}
                    >
                      Resume Now
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground mb-4">No pending tasks</p>
                    <Button 
                      variant="outline"
                      className="w-full"
                      onClick={() => navigate('/consumer-home')}
                    >
                      Go to Dashboard
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                )}
              </Card>
            </motion.div>

            {/* Profile Completion Banner */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
              <Card className="p-6 bg-card/60 backdrop-blur-xl border-border/50 h-full">
                <div className="flex items-center gap-2 mb-4">
                  <User className="w-5 h-5 text-accent" />
                  <h3 className="font-semibold">Profile Completion</h3>
                </div>
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative w-20 h-20">
                    <svg className="w-20 h-20 -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="35"
                        className="fill-none stroke-muted"
                        strokeWidth="5"
                      />
                      <motion.circle
                        cx="40"
                        cy="40"
                        r="35"
                        className="fill-none stroke-accent"
                        strokeWidth="5"
                        strokeLinecap="round"
                        initial={{ strokeDasharray: '0 220' }}
                        animate={{ strokeDasharray: `${profileCompletion * 2.2} 220` }}
                        transition={{ duration: 1.5, ease: 'easeOut' }}
                      />
                    </svg>
                    <motion.span 
                      className="absolute inset-0 flex items-center justify-center text-xl font-bold"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.5 }}
                    >
                      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : `${profileCompletion}%`}
                    </motion.span>
                  </div>
                  <div>
                    <p className="font-medium mb-1">
                      {profileCompletion >= 100 ? 'Profile Complete!' : 'Almost there!'}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {profileCompletion >= 100 
                        ? 'All features unlocked'
                        : 'Complete your profile for full access'
                      }
                    </p>
                  </div>
                </div>
                <Button 
                  variant="outline" 
                  className="w-full group"
                  onClick={() => navigate('/consumer-profile')}
                >
                  {profileCompletion >= 100 ? 'View Profile' : 'Complete Profile'}
                  <ChevronRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Card>
            </motion.div>

            {/* Important Alerts - Red Glow */}
            <motion.div variants={fadeInUp} whileHover={{ y: -5 }} transition={{ type: 'spring', stiffness: 300 }}>
              <Card className="p-6 bg-card/60 backdrop-blur-xl border-destructive/30 h-full relative overflow-hidden">
                {/* Red glow effect */}
                <motion.div 
                  className="absolute -top-20 -right-20 w-40 h-40 bg-destructive/20 rounded-full blur-3xl"
                  variants={glowPulse}
                  initial="initial"
                  animate="animate"
                />
                
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertTriangle className="w-5 h-5 text-destructive" />
                    <h3 className="font-semibold">Important Alerts</h3>
                    <Badge variant="destructive" className="ml-auto">
                      {isLoading ? '...' : alerts.length}
                    </Badge>
                  </div>
                  {isLoading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-48 overflow-y-auto">
                      {alerts.map((alert, index) => (
                        <motion.div 
                          key={alert.id}
                          className={`p-3 rounded-lg border ${
                            alert.type === 'critical' 
                              ? 'bg-destructive/10 border-destructive/30' 
                              : alert.type === 'warning'
                              ? 'bg-warning/10 border-warning/30'
                              : 'bg-muted/20 border-border/50'
                          }`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <div className="flex items-start justify-between mb-1">
                            <p className="font-medium text-sm">{alert.title}</p>
                            <span className="text-xs text-muted-foreground">{alert.time}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{alert.message}</p>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Announcements/Notifications Section */}
      <section className="py-8">
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-6xl mx-auto"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp}>
              <Card className="p-6 bg-card/60 backdrop-blur-xl border-border/50">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Bell className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Announcements & Updates</h3>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => navigate('/news-notifications')} className="group">
                    View All
                    <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
                {isLoading ? (
                  <div className="space-y-3">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {notifications.map((notif, index) => (
                      <motion.div 
                        key={notif.id}
                        className="py-3 flex items-start gap-4 cursor-pointer hover:bg-muted/30 -mx-2 px-2 rounded-lg transition-colors"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        whileHover={{ x: 5 }}
                      >
                        <motion.div 
                          className={`w-2 h-2 rounded-full mt-2 ${notif.isNew ? 'bg-secondary' : 'bg-muted'}`}
                          animate={notif.isNew ? { scale: [1, 1.2, 1] } : {}}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium text-sm">{notif.title}</p>
                            {notif.isNew && (
                              <Badge variant="secondary" className="text-xs bg-secondary/20 text-secondary border-0">
                                New
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">{notif.description}</p>
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">{notif.time}</span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </Card>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Quick Access Grid */}
      <section className="py-12">
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-6xl mx-auto"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h2 variants={fadeInUp} className="text-xl font-bold mb-6 text-center">
              Quick Access
            </motion.h2>
            <motion.div 
              variants={fadeInUp}
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
            >
              {quickAccessItems.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.label}
                    whileHover={{ scale: 1.05, y: -5 }}
                    transition={{ type: 'spring', stiffness: 400 }}
                  >
                    <Card
                      className="p-6 text-center cursor-pointer hover:shadow-lg hover:border-secondary/30 transition-all group"
                      onClick={() => navigate(item.href)}
                    >
                      <motion.div 
                        className={`mx-auto mb-3 p-3 rounded-xl bg-muted/50 w-fit group-hover:bg-secondary/20 transition-colors`}
                        whileHover={{ rotate: 5 }}
                      >
                        <Icon className={`w-6 h-6 ${item.color}`} />
                      </motion.div>
                      <p className="text-sm font-medium">{item.label}</p>
                    </Card>
                  </motion.div>
                );
              })}
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
