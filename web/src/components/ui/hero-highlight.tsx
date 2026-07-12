import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import React, { useRef, useState } from "react";

interface HeroHighlightProps {
  children: React.ReactNode;
  className?: string;
  containerClassName?: string;
}

export const HeroHighlight: React.FC<HeroHighlightProps> = ({
  children,
  className,
  containerClassName,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setPosition({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      className={cn(
        "relative h-full w-full",
        containerClassName,
      )}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 z-0"
        animate={{
          background: isHovering
            ? `radial-gradient(600px circle at ${position.x}px ${position.y}px, rgba(14,165,233,0.12), transparent 40%)`
            : "transparent",
        }}
        transition={{ duration: 0.3 }}
      />
      <div className={cn("relative z-10", className)}>{children}</div>
    </div>
  );
};

interface HighlightProps {
  children: React.ReactNode;
  className?: string;
  highlightClassName?: string;
}

export const Highlight: React.FC<HighlightProps> = ({
  children,
  className,
  highlightClassName,
}) => {
  return (
    <motion.span
      initial={{ backgroundSize: "0% 100%" }}
      animate={{ backgroundSize: "100% 100%" }}
      transition={{
        duration: 2,
        ease: "linear",
        delay: 0.5,
      }}
      style={{
        backgroundRepeat: "no-repeat",
        backgroundPosition: "left center",
        display: "inline",
      }}
      className={cn(
        `relative inline-block rounded-lg bg-gradient-to-r from-sky-500/20 via-blue-500/20 to-indigo-500/20 px-1 pb-1`,
        highlightClassName,
        className,
      )}
    >
      {children}
    </motion.span>
  );
};
