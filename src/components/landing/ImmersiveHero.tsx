import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Activity } from "lucide-react";

/**
 * ImmersiveHero — Neo-tech HUD style hero for the Prolt landing page.
 *
 * Visual language is inspired by the Prolt brand reference (red/blue
 * accents over a deep canvas) but executed with restraint so it stays
 * accessible to non-tech-savvy SME / MSME customers.
 *
 * Key elements:
 *  - Canvas-driven particle grid that reacts to cursor position
 *  - Corner-bracket HUD framing with telemetry strip
 *  - Headline:   "Old energy models are broken. Prolt fixes them."
 *  - Sub:        "Best available energy. Lowest possible price."
 *  - CTA:        "Activate Prolt Now"
 */
interface ImmersiveHeroProps {
  onPrimaryCta: () => void;
}

export function ImmersiveHero({ onPrimaryCta }: ImmersiveHeroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: -9999, y: -9999, active: false });
  const [telemetry, setTelemetry] = useState({
    mcp: 4.21,
    freq: 50.02,
    load: 1.21,
    blocks: 17,
  });

  // Telemetry ticker — keeps the HUD feeling alive without being distracting
  useEffect(() => {
    const id = setInterval(() => {
      setTelemetry((t) => ({
        mcp: +(3.8 + Math.random() * 0.9).toFixed(2),
        freq: +(49.95 + Math.random() * 0.12).toFixed(2),
        load: +(1.05 + Math.random() * 0.4).toFixed(2),
        blocks: (t.blocks + 1) % 96,
      }));
    }, 1800);
    return () => clearInterval(id);
  }, []);

  // Canvas: lattice of nodes with cursor-reactive connection lines
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let width = 0;
    let height = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    type Node = { x: number; y: number; vx: number; vy: number; baseX: number; baseY: number };
    let nodes: Node[] = [];

    const seed = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const spacing = Math.max(70, Math.min(110, width / 14));
      nodes = [];
      for (let y = spacing / 2; y < height; y += spacing) {
        for (let x = spacing / 2; x < width; x += spacing) {
          const jx = (Math.random() - 0.5) * spacing * 0.35;
          const jy = (Math.random() - 0.5) * spacing * 0.35;
          nodes.push({
            x: x + jx,
            y: y + jy,
            baseX: x + jx,
            baseY: y + jy,
            vx: 0,
            vy: 0,
          });
        }
      }
    };

    const onMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      mouseRef.current.x = e.clientX - rect.left;
      mouseRef.current.y = e.clientY - rect.top;
      mouseRef.current.active = true;
    };
    const onLeave = () => {
      mouseRef.current.active = false;
      mouseRef.current.x = -9999;
      mouseRef.current.y = -9999;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;
      const influence = 140;

      // Update node positions — springy pull toward base, push from cursor
      for (const n of nodes) {
        const dx = n.x - mx;
        const dy = n.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (mouseRef.current.active && dist < influence) {
          const force = (1 - dist / influence) * 0.6;
          n.vx += (dx / (dist || 1)) * force;
          n.vy += (dy / (dist || 1)) * force;
        }
        // spring back
        n.vx += (n.baseX - n.x) * 0.012;
        n.vy += (n.baseY - n.y) * 0.012;
        n.vx *= 0.86;
        n.vy *= 0.86;
        n.x += n.vx;
        n.y += n.vy;
      }

      // Connections
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 130) {
            const alpha = (1 - d / 130) * 0.22;
            // Lines near cursor glow red, rest is blue
            const cx = (a.x + b.x) / 2;
            const cy = (a.y + b.y) / 2;
            const cd = Math.sqrt((cx - mx) * (cx - mx) + (cy - my) * (cy - my));
            const hot = mouseRef.current.active && cd < influence;
            ctx.strokeStyle = hot
              ? `hsla(0, 100%, 55%, ${alpha + 0.15})`
              : `hsla(230, 100%, 65%, ${alpha})`;
            ctx.lineWidth = hot ? 1.1 : 0.7;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // Nodes
      for (const n of nodes) {
        const dx = n.x - mx;
        const dy = n.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const near = mouseRef.current.active && dist < influence;
        ctx.fillStyle = near ? "hsla(0, 100%, 60%, 0.95)" : "hsla(180, 60%, 90%, 0.55)";
        ctx.beginPath();
        ctx.arc(n.x, n.y, near ? 2.2 : 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    seed();
    draw();
    window.addEventListener("resize", seed);
    container.addEventListener("mousemove", onMove);
    container.addEventListener("mouseleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", seed);
      container.removeEventListener("mousemove", onMove);
      container.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <section
      ref={containerRef}
      className="relative w-full overflow-hidden bg-[hsl(227,100%,5%)] text-[hsl(180,60%,95%)]"
      style={{ minHeight: "min(86vh, 820px)" }}
    >
      {/* Canvas grid */}
      <canvas ref={canvasRef} className="absolute inset-0 block" aria-hidden />

      {/* Radial vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 0%, hsla(227,100%,5%,0.55) 70%, hsl(227,100%,4%) 100%)",
        }}
      />

      {/* Faint scanlines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, hsla(180,60%,95%,0.6) 0 1px, transparent 1px 3px)",
        }}
      />

      {/* HUD corner brackets */}
      <Brackets />

      {/* Telemetry strip — top right */}
      <div className="absolute top-4 right-4 md:top-6 md:right-8 z-10 hidden sm:flex items-center gap-3 font-mono text-[10px] md:text-xs tracking-wider text-[hsl(213,20%,75%)] border border-[hsl(213,20%,75%)]/20 bg-[hsl(227,100%,7%)]/60 backdrop-blur-md px-3 py-2 rounded-sm">
        <span className="flex items-center gap-1.5">
          <Activity className="w-3 h-3 text-[hsl(0,100%,55%)] animate-pulse" />
          UPLINK · ACTIVE
        </span>
        <span className="text-[hsl(213,20%,55%)]">|</span>
        <span>MCP <span className="text-[hsl(180,60%,95%)]">₹{telemetry.mcp.toFixed(2)}</span>/kWh</span>
        <span className="text-[hsl(213,20%,55%)]">|</span>
        <span>FREQ <span className="text-[hsl(180,60%,95%)]">{telemetry.freq.toFixed(2)}</span> Hz</span>
        <span className="text-[hsl(213,20%,55%)] hidden md:inline">|</span>
        <span className="hidden md:inline">BLOCK <span className="text-[hsl(180,60%,95%)]">{String(telemetry.blocks).padStart(2, "0")}/96</span></span>
      </div>

      {/* Centerpiece content */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center px-6 py-24 md:py-32 min-h-[inherit]" style={{ minHeight: "min(86vh, 820px)" }}>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="inline-flex items-center gap-2 font-mono text-[10px] md:text-xs tracking-[0.3em] uppercase text-[hsl(213,20%,75%)] mb-6 border border-[hsl(213,20%,75%)]/20 px-3 py-1.5 rounded-sm bg-[hsl(227,100%,7%)]/50 backdrop-blur"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[hsl(0,100%,55%)] animate-pulse" />
          PROLT // ENERGY OS · V2
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1, ease: "easeOut" }}
          className="font-heading uppercase font-black leading-[0.95] text-[hsl(180,60%,96%)]"
          style={{
            fontSize: "clamp(2.2rem, 5.4vw, 5rem)",
            letterSpacing: "-0.02em",
            textShadow: "0 0 40px hsla(230,100%,59%,0.35)",
          }}
        >
          Old Energy Models{" "}
          <span className="text-[hsl(0,100%,55%)]">Are Broken.</span>
          <br />
          Prolt Fixes Them.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="mt-6 max-w-2xl text-base md:text-lg text-[hsl(213,20%,80%)]"
        >
          Best available energy. Lowest possible price.
          <br className="hidden md:block" />
          Built for Indian factories ready to move beyond DISCOM-only bills.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45 }}
          className="mt-10 flex flex-col sm:flex-row items-center gap-4"
        >
          <Button
            size="lg"
            onClick={onPrimaryCta}
            className="group relative px-8 py-6 text-sm md:text-base font-mono uppercase tracking-[0.18em] bg-[hsl(0,100%,48%)] hover:bg-[hsl(0,100%,55%)] text-white rounded-sm border border-[hsl(0,100%,55%)]/60 shadow-[0_0_40px_hsla(0,100%,55%,0.35)] transition-all"
          >
            Activate Prolt Now
            <ArrowRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
            {/* corner accents on button */}
            <span className="absolute -top-px -left-px w-2 h-2 border-t border-l border-white/80" />
            <span className="absolute -top-px -right-px w-2 h-2 border-t border-r border-white/80" />
            <span className="absolute -bottom-px -left-px w-2 h-2 border-b border-l border-white/80" />
            <span className="absolute -bottom-px -right-px w-2 h-2 border-b border-r border-white/80" />
          </Button>
          <a
            href="#how-it-works"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="text-xs md:text-sm font-mono uppercase tracking-[0.25em] text-[hsl(213,20%,80%)] hover:text-[hsl(180,60%,95%)] transition-colors border-b border-[hsl(213,20%,75%)]/30 hover:border-[hsl(180,60%,95%)] pb-1"
          >
            See how it works →
          </a>
        </motion.div>

        {/* Value strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-4 font-mono text-[10px] md:text-xs uppercase tracking-[0.2em] text-[hsl(213,20%,70%)]"
        >
          {[
            ["Intelligence", "ML forecasts"],
            ["Efficiency", "Slot-level dispatch"],
            ["Transparency", "Every ₹ traced"],
            ["Innovation", "Wholesale-first"],
          ].map(([title, sub]) => (
            <div key={title} className="flex flex-col items-center md:items-start gap-1">
              <span className="text-[hsl(180,60%,95%)]">{title}</span>
              <span className="text-[hsl(213,20%,60%)]">{sub}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/** Corner-bracket HUD frame */
function Brackets() {
  const base =
    "absolute w-10 h-10 md:w-14 md:h-14 border-[hsl(180,60%,95%)]/40";
  return (
    <div className="pointer-events-none absolute inset-6 md:inset-10 z-[1]">
      <span className={`${base} top-0 left-0 border-t-2 border-l-2`} />
      <span className={`${base} top-0 right-0 border-t-2 border-r-2 !border-[hsl(0,100%,55%)]/70`} />
      <span className={`${base} bottom-0 left-0 border-b-2 border-l-2 !border-[hsl(230,100%,65%)]/70`} />
      <span className={`${base} bottom-0 right-0 border-b-2 border-r-2`} />
    </div>
  );
}
