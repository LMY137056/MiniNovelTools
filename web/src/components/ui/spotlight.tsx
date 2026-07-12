import { useRef, useCallback } from "react";
import {
  motion,
  useMotionValue,
  useMotionTemplate,
  useSpring,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

interface SpotlightProps extends React.HTMLProps<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  fill?: string;
}

function useSpotlightGradient(
  x: MotionValue<number>,
  y: MotionValue<number>,
  fill: string
) {
  const xStr = useMotionTemplate`${x}px`;
  const yStr = useMotionTemplate`${y}px`;

  return useMotionTemplate`radial-gradient(400px circle at ${xStr} ${yStr}, ${fill}15, transparent 50%)`;
}

export function Spotlight({
  children,
  className,
  fill = "#0ea5e9",
  ...props
}: SpotlightProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springX = useSpring(mouseX, { stiffness: 300, damping: 30 });
  const springY = useSpring(mouseY, { stiffness: 300, damping: 30 });

  const background = useSpotlightGradient(springX, springY, fill);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      mouseX.set(e.clientX - rect.left);
      mouseY.set(e.clientY - rect.top);
    },
    [mouseX, mouseY]
  );

  const handleMouseLeave = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    mouseX.set(rect.width / 2);
    mouseY.set(rect.height / 2);
  }, [mouseX, mouseY]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "group relative overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-xl",
        className
      )}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      {...props}
    >
      {/* Spotlight gradient that follows the mouse */}
      <motion.div
        className="pointer-events-none absolute -inset-px z-0 rounded-xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />

      {/* Content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
