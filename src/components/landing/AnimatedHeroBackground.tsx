import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

interface AnimatedHeroBackgroundProps {
  imageSrc: string;
  overlayColor?: 'blue' | 'green' | 'purple' | 'amber'; // kept for API compatibility
  intensity?: 'light' | 'medium' | 'dark'; // kept for API compatibility
  enableParticles?: boolean;
  enableKenBurns?: boolean;
  enableScanlines?: boolean;
  children?: React.ReactNode;
}

export function AnimatedHeroBackground({
  imageSrc,
  overlayColor = 'blue',
  intensity = 'medium',
  enableParticles = true,
  enableKenBurns = true,
  enableScanlines = true,
  children,
}: AnimatedHeroBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isLoaded, setIsLoaded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Preload image
  useEffect(() => {
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => setIsLoaded(true);
  }, [imageSrc]);

  // Track mouse for parallax effect
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      setMousePosition({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Props are kept for API compatibility but overlays are disabled

  return (
    <div 
      ref={containerRef} 
      className="absolute inset-0 overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Main Background Image with Ken Burns - Visible and Interactive */}
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.05, opacity: 0 }}
        animate={{ 
          scale: enableKenBurns ? [1.05, 1.1, 1.05] : 1.05,
          opacity: isLoaded ? 1 : 0 
        }}
        transition={{
          scale: { duration: 30, repeat: Infinity, ease: 'linear' },
          opacity: { duration: 1 }
        }}
        style={{
          transform: `translate(${mousePosition.x * -15}px, ${mousePosition.y * -15}px)`,
        }}
      >
        <motion.div
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url(${imageSrc})`,
          }}
        />
      </motion.div>

      {/* Full image visibility - no overlays */}

      {/* Scanlines Effect - Subtle */}
      {enableScanlines && (
        <motion.div 
          className="absolute inset-0 pointer-events-none scanlines"
          animate={{
            opacity: isHovered ? 0.12 : 0.06,
          }}
          transition={{ duration: 0.4 }}
        />
      )}

      {/* Animated Glow Orbs */}
      {enableParticles && (
        <>
          <motion.div
            className="absolute w-[500px] h-[500px] rounded-full pointer-events-none"
            style={{
              background: overlayColor === 'green' 
                ? 'radial-gradient(circle, hsl(var(--secondary) / 0.2) 0%, transparent 70%)'
                : 'radial-gradient(circle, hsl(var(--primary) / 0.15) 0%, transparent 70%)',
              left: '20%',
              top: '30%',
            }}
            animate={{
              x: [0, 50, -30, 0],
              y: [0, -30, 50, 0],
              scale: isHovered ? [1.2, 1.4, 1.1, 1.2] : [1, 1.2, 0.9, 1],
              opacity: isHovered ? 0.4 : 0.25,
            }}
            transition={{ duration: 15, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="absolute w-[400px] h-[400px] rounded-full pointer-events-none"
            style={{
              background: 'radial-gradient(circle, hsl(var(--accent) / 0.15) 0%, transparent 70%)',
              right: '15%',
              bottom: '20%',
            }}
            animate={{
              x: [0, -40, 20, 0],
              y: [0, 40, -20, 0],
              scale: isHovered ? [1.1, 0.9, 1.2, 1.1] : [1, 0.8, 1.1, 1],
              opacity: isHovered ? 0.35 : 0.2,
            }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
        </>
      )}

      {/* Floating Energy Particles */}
      {enableParticles && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-1.5 h-1.5 bg-secondary/70 rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -80, 0],
                opacity: [0, isHovered ? 0.9 : 0.6, 0],
                scale: [0, isHovered ? 1.3 : 1, 0],
              }}
              transition={{
                duration: 3 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 4,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      )}

      {/* Electric Line Effect - Visible on hover */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: isHovered ? 0.5 : 0 }}
        transition={{ duration: 0.3 }}
      >
        <svg className="w-full h-full" preserveAspectRatio="none">
          <motion.path
            d="M0,50 Q25,30 50,50 T100,50"
            fill="none"
            stroke="hsl(var(--secondary) / 0.6)"
            strokeWidth="2"
            className="w-full"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ 
              pathLength: isHovered ? 1 : 0, 
              opacity: isHovered ? [0, 1, 0.5] : 0 
            }}
            transition={{ duration: 1, repeat: isHovered ? Infinity : 0, repeatDelay: 2 }}
          />
        </svg>
      </motion.div>

      {/* No vignette - full visibility */}

      {/* Content */}
      {children}
    </div>
  );
}
