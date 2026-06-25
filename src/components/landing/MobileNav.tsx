import { useState, useRef, MouseEvent } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Menu, X, LayoutDashboard, Info, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import GovernmentAnnouncements from "@/components/GovernmentAnnouncements";
import ProfileMenu from "@/components/ProfileMenu";
import { isAuthenticated, getUserType } from "@/lib/auth";
import { useDrawerKeyboardNavigation } from "./useDrawerKeyboardNavigation";

interface MobileNavProps {
  onAnchorNav: (e: MouseEvent<HTMLAnchorElement>, id: string) => void;
}

export const MobileNav = ({ onAnchorNav }: MobileNavProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);

  useDrawerKeyboardNavigation({
    isOpen,
    onClose: () => setIsOpen(false),
    containerRef: drawerRef,
  });

  const handleLinkClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    onAnchorNav(e, id);
    setIsOpen(false);
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    setIsOpen(false);
  };

  const navItems = [
    { label: "About Us", href: "/about", isRoute: true, icon: Info },
    { label: "Contact Us", href: "/contact", isRoute: true, icon: Mail },
  ];

  // Drawer content rendered via portal to escape nav stacking context
  const drawerContent = (
    <>
      {/* Backdrop - visible on mobile and tablet (below lg breakpoint) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[100] lg:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Slide-out Drawer - visible on mobile and tablet (below lg breakpoint) */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            className="fixed top-0 right-0 h-full w-[300px] bg-background border-l border-border z-[101] lg:hidden overflow-y-auto shadow-2xl"
          >
            {/* Close button inside drawer */}
            <div className="absolute top-4 right-4">
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                onClick={() => setIsOpen(false)}
                aria-label="Close menu"
              >
                <X className="w-6 h-6" />
              </Button>
            </div>

            <div className="flex flex-col h-full p-6 pt-20">
              {/* Navigation Links */}
              <nav className="space-y-2 flex-1">
                {navItems.map((item, index) => (
                  <motion.div
                    key={item.label}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + index * 0.05 }}
                  >
                    <button
                      onClick={() => handleNavigate(item.href)}
                      className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-foreground hover:bg-muted transition-colors text-left"
                    >
                      <item.icon className="w-5 h-5 text-muted-foreground" />
                      <span className="font-medium">{item.label}</span>
                    </button>
                  </motion.div>
                ))}
              </nav>

              {/* Divider */}
              <div className="border-t border-border my-4" />

              {/* Actions */}
              <div className="space-y-3">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm text-muted-foreground">Theme</span>
                  <ThemeToggle />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 }}
                  className="flex items-center justify-between"
                >
                  <span className="text-sm text-muted-foreground">Announcements</span>
                  <GovernmentAnnouncements />
                </motion.div>

                {/* Auth Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="pt-2"
                >
                  {isAuthenticated() ? (
                    <div className="space-y-3">
                      <Button
                        variant="outline"
                        className="w-full gap-2 justify-center"
                        onClick={() => handleNavigate(getUserType() === 'trader' ? "/trader-dashboard" : "/consumer-home")}
                      >
                        <LayoutDashboard className="w-4 h-4" />
                        Dashboard
                      </Button>
                      <div className="flex justify-center">
                        <ProfileMenu />
                      </div>
                    </div>
                  ) : (
                    <Button
                      className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground font-medium"
                      onClick={() => handleNavigate("/login?tab=login")}
                    >
                      Login
                    </Button>
                  )}
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );

  return (
    <>
      {/* Hamburger Button - visible on mobile and tablet (below lg breakpoint) */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden relative z-50 h-10 w-10"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? "Close menu" : "Open menu"}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <X className="w-6 h-6" />
            </motion.div>
          ) : (
            <motion.div
              key="menu"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Menu className="w-6 h-6" />
            </motion.div>
          )}
        </AnimatePresence>
      </Button>

      {/* Render drawer via portal to escape nav stacking context */}
      {typeof document !== 'undefined' && createPortal(drawerContent, document.body)}
    </>
  );
};

export default MobileNav;
