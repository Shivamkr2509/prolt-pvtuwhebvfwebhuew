import { useState, MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useNavigate } from 'react-router-dom';
import { ProltLogo } from '@/components/ProltLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import ProfileMenu from '@/components/ProfileMenu';

import { AnimatedHeroBackground } from './AnimatedHeroBackground';
import { SecondaryNavMenu } from './SecondaryNavMenu';
import { MobileNav } from './MobileNav';
import { ScrollToTop } from './ScrollToTop';
import heroFirstTimeImage from '@/assets/landing/hero-first-time.jpg';
import {
  ArrowRight,
  Building2,
  Settings2,
  Upload,
  CheckCircle2,
  MessageSquare,
  FileText,
  Sparkles,
} from 'lucide-react';

const fadeInUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.15 }
  }
};

const pulseGlow = {
  initial: { boxShadow: '0 0 0 0 hsl(var(--secondary) / 0.4)' },
  animate: {
    boxShadow: [
      '0 0 0 0 hsl(var(--secondary) / 0.4)',
      '0 0 20px 10px hsl(var(--secondary) / 0.1)',
      '0 0 0 0 hsl(var(--secondary) / 0.4)',
    ],
    transition: { duration: 2, repeat: Infinity }
  }
};

// Onboarding steps
const onboardingSteps = [
  {
    id: 'connection',
    title: 'Connection Details',
    description: 'Add your factory location, DISCOM, and load details',
    icon: Building2,
    status: 'pending' as const,
  },
  {
    id: 'meter',
    title: 'Meter Setup',
    description: 'Configure your smart meter or DT parameters',
    icon: Settings2,
    status: 'pending' as const,
  },
  {
    id: 'bill',
    title: 'Bill Upload',
    description: 'Upload your first DISCOM bill for analysis',
    icon: Upload,
    status: 'pending' as const,
  },
];

export function FirstTimeUserLanding() {
  const navigate = useNavigate();
  const [profileCompletion] = useState(25);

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

      {/* Hero Section - Vertical Stack: Image on Top, Content Below */}
      <section className="h-screen max-h-screen flex flex-col pt-[120px]">
        {/* Hero Image - Top Section with FULL VISIBILITY */}
        <div className="relative h-[50vh] md:h-[55vh] w-full flex-shrink-0">
          <AnimatedHeroBackground
            imageSrc={heroFirstTimeImage}
            overlayColor="green"
            intensity="light"
            enableParticles={false}
            enableKenBurns={true}
          />
          {/* NO overlay - full image visibility */}
        </div>
        {/* Hero Content - Below Image on Solid Background */}
        <div className="flex-1 flex items-center justify-center bg-background py-4 lg:py-6 px-6">
          <motion.div
            className="max-w-4xl mx-auto text-center"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            {/* Welcome Badge */}
            <motion.div variants={fadeInUp} className="mb-4">
              <motion.div
                initial="initial"
                animate="animate"
                variants={pulseGlow}
                className="inline-block rounded-full"
              >
                <Badge variant="secondary" className="bg-secondary/20 text-secondary border-secondary/30 px-4 py-1.5">
                  <Sparkles className="w-3 h-3 mr-1.5 inline" />
                  Welcome to Prolt
                </Badge>
              </motion.div>
            </motion.div>

            {/* Main Banner Text */}
            <motion.h1 
              variants={fadeInUp}
              className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight mb-4"
            >
              Get Flexible Energy at <span className="text-secondary">Best Price</span>
            </motion.h1>

            <motion.p 
              variants={fadeInUp}
              className="text-base lg:text-lg text-muted-foreground max-w-2xl mx-auto mb-6"
            >
              Let's get your energy account live. Complete the setup to unlock savings insights.
            </motion.p>

            {/* Profile Completion Ring & CTA */}
            <motion.div 
              variants={fadeInUp} 
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <div className="inline-flex items-center gap-4 bg-card/80 backdrop-blur-xl border border-border/50 rounded-2xl p-4 shadow-lg">
                <div className="relative w-14 h-14 lg:w-16 lg:h-16">
                  <svg className="w-full h-full -rotate-90">
                    <circle
                      cx="50%"
                      cy="50%"
                      r="45%"
                      className="fill-none stroke-muted"
                      strokeWidth="4"
                    />
                    <motion.circle
                      cx="50%"
                      cy="50%"
                      r="45%"
                      className="fill-none stroke-secondary"
                      strokeWidth="4"
                      strokeLinecap="round"
                      initial={{ strokeDasharray: '0 176' }}
                      animate={{ strokeDasharray: `${profileCompletion * 1.76} 176` }}
                      transition={{ duration: 1.5, ease: 'easeOut' }}
                    />
                  </svg>
                  <motion.span 
                    className="absolute inset-0 flex items-center justify-center text-base lg:text-lg font-bold"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    {profileCompletion}%
                  </motion.span>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-sm lg:text-base">Profile Completion</p>
                  <p className="text-xs lg:text-sm text-muted-foreground">Complete all steps to start saving</p>
                </div>
              </div>
              
              <Button 
                size="lg"
                className="bg-secondary hover:bg-secondary/90 text-secondary-foreground px-6 py-5 rounded-full shadow-lg"
                onClick={() => navigate('/consumer-onboarding')}
              >
                Continue Setup
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Onboarding Stepper Section */}
      <section className="py-10 bg-muted/20">
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-3xl mx-auto"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.h2 variants={fadeInUp} className="text-2xl font-bold mb-6 text-center">
              Complete Your Setup
            </motion.h2>

            {/* Horizontal Stepper */}
            <motion.div variants={fadeInUp} className="relative mb-8">
              {/* Progress Line */}
              <div className="absolute top-8 left-0 right-0 h-0.5 bg-border hidden md:block" />
              <motion.div 
                className="absolute top-8 left-0 h-0.5 bg-secondary hidden md:block"
                initial={{ width: '0%' }}
                whileInView={{ width: `${(profileCompletion / 100) * 100}%` }}
                transition={{ duration: 1, delay: 0.5 }}
              />

              <div className="grid md:grid-cols-3 gap-6">
                {onboardingSteps.map((step, index) => {
                  const Icon = step.icon;
                  const isCompleted = index < Math.floor(profileCompletion / 33);
                  const isCurrent = index === Math.floor(profileCompletion / 33);

                  return (
                    <motion.div
                      key={step.id}
                      variants={fadeInUp}
                      className="relative"
                      whileHover={{ y: -5 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      <Card 
                        className={`p-6 text-center cursor-pointer transition-all hover:shadow-xl ${
                          isCurrent 
                            ? 'border-secondary/50 bg-secondary/5 shadow-lg shadow-secondary/10' 
                            : isCompleted 
                            ? 'border-secondary/30 bg-secondary/10' 
                            : 'border-border/50'
                        }`}
                        onClick={() => navigate('/consumer-onboarding')}
                      >
                        {/* Step Number/Status */}
                        <div className="flex justify-center mb-4">
                          <motion.div 
                            className={`w-16 h-16 rounded-full flex items-center justify-center ${
                              isCompleted 
                                ? 'bg-secondary text-secondary-foreground' 
                                : isCurrent 
                                ? 'bg-secondary/20 text-secondary border-2 border-secondary' 
                                : 'bg-muted text-muted-foreground'
                            }`}
                            whileHover={{ scale: 1.1 }}
                            transition={{ type: 'spring', stiffness: 400 }}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-8 h-8" />
                            ) : (
                              <Icon className="w-8 h-8" />
                            )}
                          </motion.div>
                        </div>

                        <h3 className="font-semibold mb-2">{step.title}</h3>
                        <p className="text-sm text-muted-foreground">{step.description}</p>

                        {isCurrent && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3 }}
                          >
                            <Button 
                              size="sm" 
                              className="mt-4 bg-secondary hover:bg-secondary/90"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate('/consumer-onboarding');
                              }}
                            >
                              Continue Setup
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                          </motion.div>
                        )}
                      </Card>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Guided Help Section */}
      <section className="py-10">
        <div className="container mx-auto px-6">
          <motion.div
            className="max-w-4xl mx-auto"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
          >
            <motion.div variants={fadeInUp} className="grid md:grid-cols-2 gap-6">
              {/* Quick Start Guide */}
              <motion.div whileHover={{ scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}>
                <Card className="p-6 bg-gradient-to-br from-secondary/10 to-transparent border-secondary/20 h-full">
                  <div className="flex items-start gap-4">
                    <motion.div 
                      className="p-3 rounded-xl bg-secondary/20"
                      whileHover={{ rotate: 5 }}
                    >
                      <FileText className="w-6 h-6 text-secondary" />
                    </motion.div>
                    <div>
                      <h3 className="font-semibold mb-2">Quick Start Guide</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Learn how to set up your account and start tracking savings in under 5 minutes.
                      </p>
                      <Button variant="link" className="p-0 h-auto text-secondary group">
                        View Guide 
                        <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>

              {/* Speak to Expert */}
              <motion.div whileHover={{ scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}>
                <Card className="p-6 bg-gradient-to-br from-accent/10 to-transparent border-accent/20 h-full">
                  <div className="flex items-start gap-4">
                    <motion.div 
                      className="p-3 rounded-xl bg-accent/20"
                      whileHover={{ rotate: -5 }}
                    >
                      <MessageSquare className="w-6 h-6 text-accent" />
                    </motion.div>
                    <div>
                      <h3 className="font-semibold mb-2">Speak to an Expert</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Need help? Our energy experts are available to guide you through the setup.
                      </p>
                      <Button variant="link" className="p-0 h-auto text-accent group">
                        Contact Support 
                        <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
