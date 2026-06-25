import { cn } from "@/lib/utils";
import horizontalLogo from "@/assets/prolt-horizontal-logo.jpg";
import logomark from "@/assets/prolt-logomark.jpg";

interface ProltLogoProps {
  variant?: "full" | "icon";
  size?: "sm" | "md" | "lg" | "xl";
  /** Use 'light' when displayed on dark backgrounds (login hero, etc.) */
  colorMode?: "auto" | "light" | "dark";
  className?: string;
  onClick?: () => void;
}

const sizeMap = {
  sm: { height: "h-6", imgH: 24 },
  md: { height: "h-8", imgH: 32 },
  lg: { height: "h-10", imgH: 40 },
  xl: { height: "h-14", imgH: 56 },
};

export function ProltLogo({ variant = "full", size = "md", colorMode = "auto", className, onClick }: ProltLogoProps) {
  const { height, imgH } = sizeMap[size];
  const src = variant === "full" ? horizontalLogo : logomark;
  const alt = variant === "full" ? "Prolt Energy" : "Prolt";

  return (
    <div
      onClick={onClick}
      className={cn("flex items-center group cursor-pointer", className)}
    >
      <img
        src={src}
        alt={alt}
        height={imgH}
        className={cn(
          height,
          "w-auto object-contain transition-transform duration-300 group-hover:scale-105",
          // Invert on dark backgrounds for light-colored logos
          colorMode === "light" && "brightness-0 invert"
        )}
      />
    </div>
  );
}

export function ProltIcon({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <img
      src={logomark}
      alt="Prolt"
      width={size}
      height={size}
      className={cn("object-contain transition-transform duration-300 hover:scale-110", className)}
    />
  );
}
