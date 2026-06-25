import { useEffect, useRef, useState } from "react";
import heroBackground from "@/assets/landing/hero-banner-digital-energy.jpg";

interface HeroBackgroundProps {
  className?: string;
  showParticles?: boolean;
  customImage?: string;
}

export const HeroBackground = ({ className = "", showParticles = true, customImage }: HeroBackgroundProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Scroll parallax effect
  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Mouse tracking for particle attraction
  useEffect(() => {
    if (!showParticles) return;
    
    const handleMouseMove = (e: MouseEvent) => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setMousePos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      }
    };
    
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [showParticles]);

  // Calculate particle attraction offset based on mouse position
  const getParticleStyle = (baseLeft: string, baseBottom: string, delay: string, attractionStrength = 0.02) => {
    const baseLeftNum = parseFloat(baseLeft);
    const baseBottomNum = parseFloat(baseBottom);
    
    // Calculate distance-based attraction (subtle)
    const containerWidth = containerRef.current?.offsetWidth || 1;
    const containerHeight = containerRef.current?.offsetHeight || 1;
    
    const particleX = (baseLeftNum / 100) * containerWidth;
    const particleY = containerHeight - (baseBottomNum / 100) * containerHeight;
    
    const dx = mousePos.x - particleX;
    const dy = mousePos.y - particleY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Only attract if mouse is relatively close (within 300px)
    const maxDistance = 300;
    const attraction = distance < maxDistance ? (1 - distance / maxDistance) * attractionStrength : 0;
    
    const offsetX = dx * attraction;
    const offsetY = dy * attraction;

    return {
      left: baseLeft,
      bottom: baseBottom,
      animationDelay: delay,
      transform: `translate(${offsetX}px, ${-offsetY}px)`,
      transition: "transform 0.3s ease-out",
    };
  };

  // Parallax speeds for different orbs
  const orb1Offset = scrollY * 0.15;
  const orb2Offset = scrollY * 0.08;
  const orb3Offset = scrollY * 0.12;

  return (
    <div ref={containerRef} className={`absolute inset-0 overflow-hidden ${className}`}>
      {/* Background image with Ken Burns effect */}
      <img 
        src={customImage || heroBackground} 
        alt="" 
        className="absolute inset-0 w-full h-full object-cover hero-ken-burns"
      />
      
      {/* Gradient overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-[hsl(222,100%,16%,0.65)] via-[hsl(222,100%,16%,0.35)] to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[hsl(222,100%,16%,0.5)] via-transparent to-[hsl(222,100%,16%,0.3)]" />
      
      {/* Floating glow orbs with scroll parallax */}
      <div 
        className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-secondary/15 blur-3xl hero-glow-orb"
        style={{ transform: `translateY(${orb1Offset}px)` }}
      />
      <div 
        className="absolute bottom-1/3 right-1/4 w-80 h-80 rounded-full bg-accent/10 blur-3xl hero-glow-orb-alt"
        style={{ transform: `translateY(${-orb2Offset}px)` }}
      />
      <div 
        className="absolute top-1/2 right-1/3 w-64 h-64 rounded-full bg-primary/8 blur-2xl hero-glow-orb"
        style={{ animationDelay: '-7s', transform: `translateY(${orb3Offset}px)` }}
      />
      
      {/* Floating energy particles with mouse attraction */}
      {showParticles && (
        <>
          <div className="hero-particle" style={getParticleStyle('10%', '0%', '0s', 0.03)} />
          <div className="hero-particle-alt" style={getParticleStyle('20%', '5%', '2s', 0.025)} />
          <div className="hero-particle-sm" style={getParticleStyle('30%', '0%', '4s', 0.035)} />
          <div className="hero-particle" style={getParticleStyle('45%', '10%', '1s', 0.028)} />
          <div className="hero-particle-alt" style={getParticleStyle('55%', '0%', '6s', 0.032)} />
          <div className="hero-particle-sm" style={getParticleStyle('65%', '5%', '3s', 0.026)} />
          <div className="hero-particle" style={getParticleStyle('75%', '0%', '8s', 0.03)} />
          <div className="hero-particle-alt" style={getParticleStyle('85%', '10%', '5s', 0.024)} />
          <div className="hero-particle-sm" style={getParticleStyle('90%', '0%', '7s', 0.028)} />
          <div className="hero-particle" style={getParticleStyle('15%', '15%', '10s', 0.035)} />
          <div className="hero-particle-alt" style={getParticleStyle('40%', '0%', '12s', 0.03)} />
          <div className="hero-particle-sm" style={getParticleStyle('70%', '8%', '9s', 0.025)} />
        </>
      )}
      
      {/* Subtle grid overlay */}
      <div className="absolute inset-0 hero-grid-overlay" />
      
      {/* Vignette effect */}
      <div className="absolute inset-0 hero-vignette" />
    </div>
  );
};
