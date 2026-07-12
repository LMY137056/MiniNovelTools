import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface AuroraBackgroundProps extends React.HTMLProps<HTMLDivElement> {
  children: React.ReactNode;
  colors?: string[];
  speed?: number;
}

export function AuroraBackground({
  children,
  className,
  colors = ["#0ea5e9", "#3b82f6", "#6366f1", "#f97316"],
  speed = 1,
  ...props
}: AuroraBackgroundProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const blobs = container.querySelectorAll<HTMLDivElement>("[data-aurora-blob]");

    blobs.forEach((blob, i) => {
      const duration = (8 + i * 2) / speed;
      blob.style.animationDuration = `${duration}s`;
      blob.style.animationDelay = `${i * 0.5}s`;
    });
  }, [speed]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex h-full w-full overflow-hidden bg-app",
        className
      )}
      {...props}
    >
      {/* Aurora gradient blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {colors.map((color, i) => (
          <div
            key={i}
            data-aurora-blob
            className="absolute rounded-full mix-blend-screen will-change-transform"
            style={{
              background: `radial-gradient(circle, ${color}88 0%, ${color}00 70%)`,
              width: `${60 + i * 10}%`,
              height: `${60 + i * 10}%`,
              left: `${i * 15}%`,
              top: `${10 + i * 8}%`,
              animation: `aurora-float ${8 + i * 2}s ease-in-out infinite alternate`,
              animationDelay: `${i * 0.5}s`,
              filter: "blur(40px)",
            }}
          />
        ))}
      </div>

      {/* Content layer */}
      <div className="relative z-10 flex w-full">{children}</div>

      {/* Keyframes injected via style tag */}
      <style>{`
        @keyframes aurora-float {
          0% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.05);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.95);
          }
          100% {
            transform: translate(15px, -30px) scale(1.02);
          }
        }
      `}</style>
    </div>
  );
}
