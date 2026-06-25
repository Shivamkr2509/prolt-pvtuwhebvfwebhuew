import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { RefreshCw, Eye, EyeOff, Check, ArrowLeft, User, Briefcase, Mail, Phone, Lock, CheckCircle2 } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProltLogo } from "@/components/ProltLogo";
import { supabase } from "@/integrations/supabase/client";
import { setAuthenticated, setUserType, getUserType, UserType } from "@/lib/auth";
import { motion, AnimatePresence } from "framer-motion";
import authHeroConsumer from "@/assets/auth-hero-consumer.jpg";
import authHeroTrader from "@/assets/auth-hero-trader.jpg";

type AuthView = 'login' | 'signup' | 'reset';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const defaultTab = (searchParams.get('tab') as AuthView) || 'login';
  const fromCalculator = searchParams.get('from') === 'calculator';
  const redirectTo = searchParams.get('redirect');
  
  // View state
  const [currentView, setCurrentView] = useState<AuthView>(defaultTab);
  
  // Parallax state
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  
  // User type toggle
  const [userType, setUserTypeState] = useState<UserType>('consumer');
  
  // Login states
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  // Signup states
  const [signupData, setSignupData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [emailResendTimer, setEmailResendTimer] = useState(0);
  const [phoneResendTimer, setPhoneResendTimer] = useState(0);
  const [signupCaptcha, setSignupCaptcha] = useState(generateCaptcha());
  const [signupCaptchaInput, setSignupCaptchaInput] = useState("");

  // Reset Password states
  const [resetStep, setResetStep] = useState(1);
  const [resetData, setResetData] = useState({
    email: "",
    phone: "",
    otp: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtpVerified, setResetOtpVerified] = useState(false);
  const [resetResendTimer, setResetResendTimer] = useState(0);
  const [resetCaptcha, setResetCaptcha] = useState(generateCaptcha());
  const [resetCaptchaInput, setResetCaptchaInput] = useState("");
  
  // Mock previous passwords for demo
  const mockPreviousPasswords = ["password1", "password2", "password3"];

  // Mouse tracking for parallax
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePos({
          x: (e.clientX - rect.left) / rect.width - 0.5,
          y: (e.clientY - rect.top) / rect.height - 0.5,
        });
      }
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Redirect if already authenticated
  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;

      if (data.session?.user) {
        if (redirectTo) {
          navigate(redirectTo, { replace: true });
          return;
        }
        const storedUserType = getUserType();
        navigate(storedUserType === 'trader' ? '/trader-dashboard' : '/dashboard', { replace: true });
      }
    };

    check();
    return () => { cancelled = true; };
  }, [navigate, redirectTo]);

  // Auto-detect if input is phone number or email
  const detectInputType = (value: string): 'email' | 'phone' => {
    const isPhoneNumber = /^\d{10}$/.test(value);
    return isPhoneNumber ? 'phone' : 'email';
  };

  const detectedType = detectInputType(loginIdentifier);

  function generateCaptcha() {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  }

  const refreshCaptcha = () => { setCaptcha(generateCaptcha()); setCaptchaInput(""); };
  const refreshSignupCaptcha = () => { setSignupCaptcha(generateCaptcha()); setSignupCaptchaInput(""); };
  const refreshResetCaptcha = () => { setResetCaptcha(generateCaptcha()); setResetCaptchaInput(""); };

  // Timers for OTP resend
  useEffect(() => {
    if (emailResendTimer > 0) {
      const timer = setTimeout(() => setEmailResendTimer(emailResendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [emailResendTimer]);

  useEffect(() => {
    if (phoneResendTimer > 0) {
      const timer = setTimeout(() => setPhoneResendTimer(phoneResendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [phoneResendTimer]);

  useEffect(() => {
    if (resetResendTimer > 0) {
      const timer = setTimeout(() => setResetResendTimer(resetResendTimer - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resetResendTimer]);

  // Auto-verify reset OTP
  useEffect(() => {
    if (resetData.otp.length === 6 && resetData.otp === "123456") {
      setResetOtpVerified(true);
      setTimeout(() => setResetStep(3), 500);
    }
  }, [resetData.otp]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!loginIdentifier || !password) {
      toast.error("Please fill in all fields");
      return;
    }

    const inputType = detectInputType(loginIdentifier);
    
    if (inputType === 'phone' && loginIdentifier.length !== 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }
    
    if (inputType === 'email' && !loginIdentifier.includes('@')) {
      toast.error("Please enter a valid email address");
      return;
    }

    if (captchaInput !== captcha) {
      toast.error("Invalid captcha");
      refreshCaptcha();
      return;
    }
    
    setAuthenticated(true);
    setUserType(userType);
    
    if (redirectTo) {
      navigate(redirectTo);
      return;
    }
    
    const savedData = localStorage.getItem('landingCalculatorData');
    if (savedData && fromCalculator && userType === 'consumer') {
      navigate("/calculator");
    } else if (userType === 'trader') {
      navigate("/trader-dashboard");
    } else {
      // Consumer: check if initial setup is already completed
      navigate("/dashboard");
    }
  };

  const handleSendEmailOtp = () => {
    if (!signupData.email) { toast.error("Please enter email address"); return; }
    setEmailOtpSent(true);
    setEmailResendTimer(30);
    toast.success("OTP sent to your email");
  };

  const handleVerifyEmailOtp = () => {
    if (emailOtp === "123456") { setEmailVerified(true); toast.success("Email verified successfully"); }
    else { toast.error("Invalid OTP. Use 123456 for demo"); }
  };

  const handleSendPhoneOtp = () => {
    if (!signupData.phone || signupData.phone.length !== 10) { toast.error("Please enter valid 10-digit phone number"); return; }
    setPhoneOtpSent(true);
    setPhoneResendTimer(30);
    toast.success("OTP sent to your phone");
  };

  const handleVerifyPhoneOtp = () => {
    if (phoneOtp === "123456") { setPhoneVerified(true); toast.success("Phone verified successfully"); }
    else { toast.error("Invalid OTP. Use 123456 for demo"); }
  };

  const getPasswordStrength = (pwd: string) => {
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd)) strength++;
    if (/[a-z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd)) strength++;
    if (/[^A-Za-z0-9]/.test(pwd)) strength++;
    return strength;
  };

  const passwordChecks = [
    { label: "Min 8 characters", check: signupData.password.length >= 8 },
    { label: "1 uppercase letter", check: /[A-Z]/.test(signupData.password) },
    { label: "1 lowercase letter", check: /[a-z]/.test(signupData.password) },
    { label: "1 number", check: /[0-9]/.test(signupData.password) },
    { label: "1 special character", check: /[^A-Za-z0-9]/.test(signupData.password) },
  ];

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!emailVerified || !phoneVerified) { toast.error("Please verify both email and phone"); return; }
    if (signupData.password !== signupData.confirmPassword) { toast.error("Passwords don't match"); return; }
    if (signupCaptchaInput !== signupCaptcha) { toast.error("Invalid captcha"); refreshSignupCaptcha(); return; }

    const strength = getPasswordStrength(signupData.password);
    if (strength < 4) { toast.error("Password must contain uppercase, lowercase, number, and special character"); return; }

    toast.success("Account created successfully! Please login with your credentials.");
    setCurrentView('login');
  };

  const handleSendResetOtp = () => {
    if (!resetData.email || !resetData.phone) { toast.error("Please enter both email and phone number"); return; }
    setResetOtpSent(true);
    setResetResendTimer(30);
    setResetStep(2);
    toast.success(`OTP sent to +91 ${resetData.phone.slice(-4)}`);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();

    if (resetData.newPassword !== resetData.confirmPassword) { toast.error("Passwords don't match"); return; }
    if (mockPreviousPasswords.includes(resetData.newPassword)) { toast.error("This password was used recently. Please choose a different one."); return; }
    if (resetCaptchaInput !== resetCaptcha) { toast.error("Invalid captcha"); refreshResetCaptcha(); return; }

    const strength = getPasswordStrength(resetData.newPassword);
    if (strength < 4) { toast.error("Password must contain uppercase, lowercase, number, and special character"); return; }

    toast.success("Your password has been successfully reset", { position: "bottom-right" });
    
    setTimeout(() => {
      setResetStep(1);
      setResetData({ email: "", phone: "", otp: "", newPassword: "", confirmPassword: "" });
      setResetOtpSent(false);
      setResetOtpVerified(false);
      setCurrentView('login');
    }, 2000);
  };

  const slideVariants = {
    enter: (direction: number) => ({ x: direction > 0 ? 100 : -100, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (direction: number) => ({ x: direction < 0 ? 100 : -100, opacity: 0 }),
  };

  const viewOrder: AuthView[] = ['login', 'signup', 'reset'];
  const getDirection = (from: AuthView, to: AuthView) => viewOrder.indexOf(to) - viewOrder.indexOf(from);
  const [direction, setDirection] = useState(0);

  const switchView = (newView: AuthView) => {
    setDirection(getDirection(currentView, newView));
    setCurrentView(newView);
  };

  return (
    <div ref={containerRef} className="min-h-screen h-screen flex flex-col lg:flex-row overflow-hidden font-outfit auth-split-screen w-full">
      {/* Back to Home - Absolute positioned */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate("/")}
        className="absolute top-4 left-4 z-50 text-white/80 hover:text-white hover:bg-white/10 backdrop-blur-sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Home
      </Button>

      {/* Left-Hand Side (60%) - Visual Branding */}
      <div className="relative w-full lg:w-[60%] h-[30vh] lg:h-full overflow-hidden auth-visual">
        {/* Background Image - Full Visibility, No Fading */}
        <motion.img 
          src={userType === 'trader' ? authHeroTrader : authHeroConsumer}
          alt={userType === 'trader' ? "Trader Data Visualization" : "Energy Analytics"}
          className="absolute inset-0 w-full h-full object-cover"
          initial={{ scale: 1 }}
          animate={{ 
            scale: [1, 1.05, 1],
            x: mousePos.x * 8,
            y: mousePos.y * 8,
          }}
          transition={{ 
            scale: { duration: 20, repeat: Infinity, ease: "easeInOut" },
            x: { duration: 0.5, ease: "easeOut" },
            y: { duration: 0.5, ease: "easeOut" },
          }}
        />
        
        {/* Minimal overlay - only at bottom for text readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        
        {/* Animated Glow Pulse Effect */}
        <motion.div 
          className="absolute inset-0 pointer-events-none"
          animate={{ 
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-secondary/30 rounded-full blur-[100px]" />
          <div className="absolute bottom-1/3 right-1/4 w-48 h-48 bg-secondary/25 rounded-full blur-[80px]" />
        </motion.div>
        
        {/* Subtle Grid Overlay with Parallax */}
        <div 
          className="absolute inset-0 auth-parallax-grid opacity-15"
          style={{
            transform: `translate(${mousePos.x * 10}px, ${mousePos.y * 10}px)`,
            transition: 'transform 0.1s ease-out',
          }}
        />
        
        {/* Branding Content */}
        <div className="relative z-10 h-full flex flex-col items-center justify-center px-8 lg:px-16">
          {/* Animated Pulse Rings Behind Logo */}
          <motion.div 
            className="relative mb-6 hidden lg:flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            {/* Outer pulsing rings */}
            <motion.div 
              className="absolute w-40 h-40 rounded-full border-2 border-secondary/40"
              animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.1, 0.3] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div 
              className="absolute w-32 h-32 rounded-full border border-secondary/50"
              animate={{ scale: [1, 1.2, 1], opacity: [0.4, 0.2, 0.4] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
            />
            {/* Glow behind logo */}
            <motion.div 
              className="absolute w-24 h-24 rounded-full bg-secondary/30 blur-xl"
              animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            {/* Logo with drop shadow for visibility - using light colorMode */}
            <motion.div
              className="relative z-10 drop-shadow-[0_0_25px_rgba(0,178,174,0.6)]"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              <ProltLogo size="xl" colorMode="light" onClick={() => navigate("/")} />
            </motion.div>
          </motion.div>
          
          {/* Mobile Logo - also using light colorMode */}
          <div className="lg:hidden drop-shadow-[0_0_20px_rgba(0,178,174,0.5)]">
            <ProltLogo size="lg" colorMode="light" onClick={() => navigate("/")} />
          </div>
          
          {/* Tagline with animation - white text with shadow for readability */}
          <motion.p 
            className="text-white text-lg lg:text-2xl font-medium tracking-wide text-center mt-4 hidden lg:block drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            Get Best Energy at Cheapest Price
          </motion.p>
          <motion.p 
            className="text-white/80 text-sm lg:text-base mt-2 hidden lg:block drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            India's Leading Open Access Energy Platform
          </motion.p>
        </div>
      </div>

      {/* Right-Hand Side (40%) - Auth Forms - Edge-to-edge */}
      <div className="relative flex-1 lg:w-[40%] min-h-[70vh] lg:min-h-full bg-background flex items-center justify-center p-6 lg:p-8 xl:p-12 overflow-y-auto auth-form">
        {/* Theme Toggle */}
        <div className="absolute top-4 right-4 z-50">
          <ThemeToggle />
        </div>

        {/* Glassmorphic Card - Wider on large screens */}
        <div className="auth-glass-card-themed w-full p-6 lg:p-8 xl:p-10 rounded-2xl bg-card/50 backdrop-blur-sm border border-border/30">
          <div className="flex justify-center mb-6">
            <div className="inline-flex bg-muted/50 rounded-lg p-1 border border-border">
              <Button
                variant={userType === 'consumer' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setUserTypeState('consumer')}
                className={`gap-2 ${userType !== 'consumer' ? 'text-muted-foreground hover:text-foreground hover:bg-muted' : ''}`}
              >
                <User className="w-4 h-4" />
                Consumer
              </Button>
              <Button
                variant={userType === 'trader' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setUserTypeState('trader')}
                className={`gap-2 ${userType !== 'trader' ? 'text-muted-foreground hover:text-foreground hover:bg-muted' : ''}`}
              >
                <Briefcase className="w-4 h-4" />
                Trader
              </Button>
            </div>
          </div>

          {/* View Title */}
          <div className="text-center mb-6">
            <h1 className="text-2xl font-semibold text-foreground">
              {currentView === 'login' && 'Welcome Back'}
              {currentView === 'signup' && 'Create Account'}
              {currentView === 'reset' && 'Reset Password'}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {currentView === 'login' && 'Sign in to continue to your dashboard'}
              {currentView === 'signup' && 'Join the energy revolution today'}
              {currentView === 'reset' && "We'll help you recover your account"}
            </p>
          </div>

          {/* Animated Form Container */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={currentView}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              {/* Login Form */}
              {currentView === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="loginIdentifier" className="text-foreground/80">Email or Phone Number</Label>
                    <div className="relative">
                      <Input
                        id="loginIdentifier"
                        type="text"
                        placeholder="user@probus.com or 10-digit phone"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="input-glow-themed pl-10"
                        required
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {detectedType === 'phone' ? <Phone className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
                      </div>
                    </div>
                    {loginIdentifier && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        {detectedType === 'phone' ? `📱 Logging in with phone: +91 ${loginIdentifier}` : '📧 Logging in with email'}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-foreground/80">Password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="input-glow-themed pl-10"
                        required
                      />
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2 text-muted-foreground cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={rememberMe} 
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-border bg-muted/50"
                      />
                      Remember me
                    </label>
                    <button type="button" onClick={() => switchView('reset')} className="text-secondary hover:text-secondary/80">
                      Forgot password?
                    </button>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground/80">Captcha Verification</Label>
                    <div className="flex gap-2 items-center">
                      <div className="flex-1 bg-muted/50 border border-border rounded-lg p-3 text-center font-mono text-lg tracking-widest text-foreground">
                        {captcha}
                      </div>
                      <Button type="button" variant="outline" size="icon" onClick={refreshCaptcha} className="border-border hover:bg-muted">
                        <RefreshCw className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                    <Input
                      placeholder="Enter captcha"
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      className="input-glow-themed"
                      required
                    />
                  </div>

                  <Button type="submit" variant="secondary" className="w-full auth-btn-glow">
                    Login as {userType === 'trader' ? 'Trader' : 'Consumer'}
                  </Button>

                  <div className="text-center pt-4">
                    <p className="text-muted-foreground text-sm">
                      Don't have an account?{' '}
                      <button type="button" onClick={() => switchView('signup')} className="text-secondary hover:text-secondary/80 font-medium">
                        Create Account
                      </button>
                    </p>
                  </div>

                  <div className="text-center text-xs text-muted-foreground pt-4 border-t border-border mt-4 space-y-1">
                    <p>Demo: admin@probus.com / admin123</p>
                    <p>Phone: 9876543210 / admin123 • OTP: 123456</p>
                  </div>
                </form>
              )}

              {/* Signup Form */}
              {currentView === 'signup' && (
                <form onSubmit={handleSignup} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-foreground/80">Full Name</Label>
                    <Input
                      id="fullName"
                      type="text"
                      placeholder="John Doe"
                      value={signupData.fullName}
                      onChange={(e) => setSignupData({ ...signupData, fullName: e.target.value })}
                      className="input-glow-themed"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signupPhone" className="text-foreground/80">Phone Number</Label>
                    <div className="flex gap-2">
                      <div className="w-16 bg-muted/50 border border-border rounded-lg flex items-center justify-center text-sm text-muted-foreground">+91</div>
                      <Input
                        id="signupPhone"
                        type="tel"
                        placeholder="9876543210"
                        value={signupData.phone}
                        onChange={(e) => setSignupData({ ...signupData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                        disabled={phoneVerified}
                        maxLength={10}
                        className="input-glow-themed flex-1"
                        required
                      />
                    </div>
                  </div>

                  {!phoneVerified && (
                    <div className="space-y-2">
                      {!phoneOtpSent ? (
                        <Button type="button" variant="outline" onClick={handleSendPhoneOtp} className="w-full">
                          Send Phone OTP
                        </Button>
                      ) : (
                        <>
                          <div className="flex justify-center">
                            <InputOTP maxLength={6} value={phoneOtp} onChange={setPhoneOtp}>
                              <InputOTPGroup>
                                {[0, 1, 2, 3, 4, 5].map((index) => (
                                  <InputOTPSlot key={index} index={index} className="bg-muted/50 border-border text-foreground" />
                                ))}
                              </InputOTPGroup>
                            </InputOTP>
                          </div>
                          <div className="flex gap-2">
                            <Button type="button" onClick={handleVerifyPhoneOtp} variant="secondary" className="flex-1">Verify</Button>
                            <Button type="button" variant="outline" onClick={handleSendPhoneOtp} disabled={phoneResendTimer > 0}>
                              {phoneResendTimer > 0 ? `${phoneResendTimer}s` : 'Resend'}
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {phoneVerified && (
                    <div className="flex items-center gap-2 text-secondary text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Phone Verified</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="signupEmail" className="text-foreground/80">Email ID</Label>
                    <Input
                      id="signupEmail"
                      type="email"
                      placeholder="user@probus.com"
                      value={signupData.email}
                      onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                      disabled={emailVerified}
                      className="input-glow-themed"
                      required
                    />
                  </div>

                  {!emailVerified && (
                    <div className="space-y-2">
                      {!emailOtpSent ? (
                        <Button type="button" variant="outline" onClick={handleSendEmailOtp} className="w-full">
                          Send Email OTP
                        </Button>
                      ) : (
                        <>
                          <div className="flex justify-center">
                            <InputOTP maxLength={6} value={emailOtp} onChange={setEmailOtp}>
                              <InputOTPGroup>
                                {[0, 1, 2, 3, 4, 5].map((index) => (
                                  <InputOTPSlot key={index} index={index} className="bg-muted/50 border-border text-foreground" />
                                ))}
                              </InputOTPGroup>
                            </InputOTP>
                          </div>
                          <div className="flex gap-2">
                            <Button type="button" onClick={handleVerifyEmailOtp} variant="secondary" className="flex-1">Verify</Button>
                            <Button type="button" variant="outline" onClick={handleSendEmailOtp} disabled={emailResendTimer > 0}>
                              {emailResendTimer > 0 ? `${emailResendTimer}s` : 'Resend'}
                            </Button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {emailVerified && (
                    <div className="flex items-center gap-2 text-secondary text-sm">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Email Verified</span>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="signupPassword" className="text-foreground/80">Password</Label>
                    <div className="relative">
                      <Input
                        id="signupPassword"
                        type={showSignupPassword ? "text" : "password"}
                        value={signupData.password}
                        onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                        className="input-glow-themed"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword(!showSignupPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showSignupPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    
                    {/* Password Strength Checklist */}
                    {signupData.password && (
                      <div className="grid grid-cols-2 gap-1 pt-2">
                        {passwordChecks.map((item, i) => (
                          <div key={i} className={`flex items-center gap-1.5 text-xs ${item.check ? 'text-secondary' : 'text-muted-foreground'}`}>
                            {item.check ? <Check className="w-3 h-3" /> : <div className="w-3 h-3 rounded-full border border-current" />}
                            {item.label}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-foreground/80">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        id="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={signupData.confirmPassword}
                        onChange={(e) => setSignupData({ ...signupData, confirmPassword: e.target.value })}
                        className="input-glow-themed"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {signupData.confirmPassword && signupData.password === signupData.confirmPassword && (
                      <div className="flex items-center gap-2 text-secondary text-sm">
                        <Check className="w-4 h-4" />
                        <span>Passwords match</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground/80">Captcha Verification</Label>
                    <div className="flex gap-2 items-center">
                      <div className="flex-1 bg-muted/50 border border-border rounded-lg p-3 text-center font-mono text-lg tracking-widest text-foreground">
                        {signupCaptcha}
                      </div>
                      <Button type="button" variant="outline" size="icon" onClick={refreshSignupCaptcha}>
                        <RefreshCw className="w-4 h-4 text-muted-foreground" />
                      </Button>
                    </div>
                    <Input
                      placeholder="Enter captcha"
                      value={signupCaptchaInput}
                      onChange={(e) => setSignupCaptchaInput(e.target.value)}
                      className="input-glow-themed"
                      required
                    />
                  </div>

                  <Button type="submit" variant="secondary" className="w-full auth-btn-glow" disabled={!emailVerified || !phoneVerified}>
                    Sign Up as {userType === 'trader' ? 'Trader' : 'Consumer'}
                  </Button>

                  <div className="text-center pt-4">
                    <p className="text-muted-foreground text-sm">
                      Already have an account?{' '}
                      <button type="button" onClick={() => switchView('login')} className="text-secondary hover:text-secondary/80 font-medium">
                        Log In
                      </button>
                    </p>
                  </div>
                </form>
              )}

              {/* Reset Password Form */}
              {currentView === 'reset' && (
                <div className="space-y-4">
                  {/* Progress Dots */}
                  <div className="flex justify-center gap-2 mb-6">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`w-2 h-2 rounded-full transition-all ${
                          resetStep >= step ? 'bg-secondary w-6' : 'bg-muted'
                        }`}
                      />
                    ))}
                  </div>

                  {resetStep === 1 && (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="resetEmail" className="text-foreground/80">Registered Email ID</Label>
                        <Input
                          id="resetEmail"
                          type="email"
                          placeholder="user@probus.com"
                          value={resetData.email}
                          onChange={(e) => setResetData({ ...resetData, email: e.target.value })}
                          className="input-glow-themed"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="resetPhone" className="text-foreground/80">Registered Phone Number</Label>
                        <div className="flex gap-2">
                          <div className="w-16 bg-muted/50 border border-border rounded-lg flex items-center justify-center text-sm text-muted-foreground">+91</div>
                          <Input
                            id="resetPhone"
                            type="tel"
                            placeholder="9876543210"
                            value={resetData.phone}
                            onChange={(e) => setResetData({ ...resetData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                            maxLength={10}
                            className="input-glow-themed flex-1"
                            required
                          />
                        </div>
                      </div>
                      <Button type="button" onClick={handleSendResetOtp} variant="secondary" className="w-full auth-btn-glow">
                        Send OTP
                      </Button>
                    </div>
                  )}

                  {resetStep === 2 && (
                    <div className="space-y-4">
                      <div className="text-center text-sm text-muted-foreground mb-4">
                        OTP sent to +91 ****{resetData.phone.slice(-4)}
                      </div>
                      <div className="flex justify-center">
                        <InputOTP maxLength={6} value={resetData.otp} onChange={(value) => setResetData({ ...resetData, otp: value })}>
                          <InputOTPGroup>
                            {[0, 1, 2, 3, 4, 5].map((index) => (
                              <InputOTPSlot key={index} index={index} className="bg-muted/50 border-border text-foreground" />
                            ))}
                          </InputOTPGroup>
                        </InputOTP>
                      </div>
                      {resetOtpVerified && (
                        <div className="flex items-center justify-center gap-2 text-secondary text-sm">
                          <Check className="w-4 h-4" />
                          <span>OTP Verified! Proceeding...</span>
                        </div>
                      )}
                      <Button type="button" variant="outline" onClick={handleSendResetOtp} disabled={resetResendTimer > 0} className="w-full">
                        {resetResendTimer > 0 ? `Resend OTP (${resetResendTimer}s)` : 'Resend OTP'}
                      </Button>
                    </div>
                  )}

                  {resetStep === 3 && (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="newPassword" className="text-foreground/80">New Password</Label>
                        <div className="relative">
                          <Input
                            id="newPassword"
                            type={showResetPassword ? "text" : "password"}
                            value={resetData.newPassword}
                            onChange={(e) => setResetData({ ...resetData, newPassword: e.target.value })}
                            className="input-glow-themed"
                            required
                          />
                          <button type="button" onClick={() => setShowResetPassword(!showResetPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                            {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {resetData.newPassword && (
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <div key={i} className={`h-1 flex-1 rounded ${i < getPasswordStrength(resetData.newPassword) ? 'bg-secondary' : 'bg-muted'}`} />
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirmNewPassword" className="text-foreground/80">Confirm New Password</Label>
                        <div className="relative">
                          <Input
                            id="confirmNewPassword"
                            type={showResetConfirmPassword ? "text" : "password"}
                            value={resetData.confirmPassword}
                            onChange={(e) => setResetData({ ...resetData, confirmPassword: e.target.value })}
                            className="input-glow-themed"
                            required
                          />
                          <button type="button" onClick={() => setShowResetConfirmPassword(!showResetConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                            {showResetConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {resetData.confirmPassword && resetData.newPassword === resetData.confirmPassword && (
                          <div className="flex items-center gap-2 text-secondary text-sm">
                            <Check className="w-4 h-4" />
                            <span>Passwords match</span>
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-warning">⚠️ Cannot be same as your last 3 passwords</p>

                      <div className="space-y-2">
                        <Label className="text-foreground/80">Captcha Verification</Label>
                        <div className="flex gap-2 items-center">
                          <div className="flex-1 bg-muted/50 border border-border rounded-lg p-3 text-center font-mono text-lg tracking-widest text-foreground">
                            {resetCaptcha}
                          </div>
                          <Button type="button" variant="outline" size="icon" onClick={refreshResetCaptcha}>
                            <RefreshCw className="w-4 h-4 text-muted-foreground" />
                          </Button>
                        </div>
                        <Input
                          placeholder="Enter captcha"
                          value={resetCaptchaInput}
                          onChange={(e) => setResetCaptchaInput(e.target.value)}
                          className="input-glow-themed"
                          required
                        />
                      </div>

                      <Button type="submit" variant="secondary" className="w-full auth-btn-glow">
                        Reset Password
                      </Button>
                    </form>
                  )}

                  <div className="text-center pt-4">
                    <button type="button" onClick={() => { switchView('login'); setResetStep(1); }} className="text-secondary hover:text-secondary/80 text-sm font-medium">
                      ← Back to Login
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer Links */}
          <div className="text-center text-xs text-muted-foreground mt-6 pt-6 border-t border-border space-y-2">
            <div className="flex justify-center gap-4">
              <button className="hover:text-foreground/80 transition-colors" onClick={() => navigate('/privacy-policy')}>Legal</button>
              <button className="hover:text-foreground/80 transition-colors" onClick={() => navigate('/contact')}>Contact & Support</button>
            </div>
            <p>Copyright © Probus SmartThings Pvt. Ltd. 2025</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
