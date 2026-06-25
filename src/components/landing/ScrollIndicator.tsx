import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown } from "lucide-react";

interface ScrollIndicatorProps {
  show: boolean;
  onClick: () => void;
  label?: string;
}

export const ScrollIndicator = ({ show, onClick, label = "Scroll to Calculator" }: ScrollIndicatorProps) => {
  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.5 }}
          onClick={onClick}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 group cursor-pointer z-10"
          aria-label={label}
        >
          {/* Animated line */}
          <motion.div
            className="w-px h-10 md:h-14 bg-gradient-to-b from-transparent via-secondary to-secondary/50 rounded-full"
            animate={{
              scaleY: [0.6, 1, 0.6],
              opacity: [0.4, 1, 0.4],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />

          {/* Bouncing chevron */}
          <motion.div
            animate={{
              y: [0, 6, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className="p-2 rounded-full bg-secondary/10 border border-secondary/20 group-hover:bg-secondary/20 group-hover:border-secondary/40 transition-colors"
          >
            <ChevronDown className="w-5 h-5 md:w-6 md:h-6 text-secondary" />
          </motion.div>

          {/* Label */}
          <motion.span
            className="text-xs md:text-sm text-muted-foreground group-hover:text-secondary transition-colors whitespace-nowrap"
            animate={{
              opacity: [0.5, 1, 0.5],
            }}
            transition={{
              duration: 2.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            {label}
          </motion.span>
        </motion.button>
      )}
    </AnimatePresence>
  );
};

export default ScrollIndicator;
