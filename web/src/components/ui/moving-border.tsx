import { useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface MovingBorderProps {
  children: React.ReactNode;
  className?: string;
  duration?: number;
  containerClassName?: string;
  borderClassName?: string;
  as?: React.ElementType;
}

export function MovingBorder({
  children,
  className,
  duration = 3000,
  containerClassName,
  borderClassName,
  as: Component = "div",
}: MovingBorderProps) {
  const pathRef = useRef<SVGRectElement>(null);
  const progressRef = useRef<number>(0);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const path = pathRef.current;
    if (!path) return;

    const totalLength = path.getTotalLength();

    const animate = () => {
      progressRef.current += 1;
      const progress = (progressRef.current % duration) / duration;
      const point = path.getPointAtLength(progress * totalLength);
      const x = point.x;
      const y = point.y;

      path.style.setProperty("--border-x", `${x}px`);
      path.style.setProperty("--border-y", `${y}px`);

      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameRef.current);
    };
  }, [duration]);

  return (
    <Component
      className={cn(
        "relative overflow-hidden rounded-xl border border-white/10 bg-app p-[1px]",
        containerClassName
      )}
    >
      {/* Animated border gradient overlay */}
      <div
        className={cn(
          "absolute inset-0 overflow-hidden rounded-xl",
          borderClassName
        )}
      >
        <svg
          className="absolute h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            ref={pathRef}
            x="0"
            y="0"
            width="100%"
            height="100%"
            rx="12"
            ry="12"
            fill="none"
            className="invisible"
          />
        </svg>
        <motion.div
          className="absolute h-32 w-32"
          style={{
            background:
              "conic-gradient(from 0deg, #0ea5e9, #3b82f6, #6366f1, #0ea5e9)",
            left: "var(--border-x, 0px)",
            top: "var(--border-y, 0px)",
            transform: "translate(-50%, -50%)",
          }}
          animate={{
            opacity: [0.6, 1, 0.6],
          }}
          transition={{
            duration: duration / 1000,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      {/* Inner content */}
      <div
        className={cn(
          "relative z-10 rounded-xl bg-app",
          className
        )}
      >
        {children}
      </div>
    </Component>
  );
}
