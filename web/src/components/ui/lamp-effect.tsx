import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import React from "react";

interface LampEffectProps {
  children: React.ReactNode;
  className?: string;
}

export const LampEffect: React.FC<LampEffectProps> = ({
  children,
  className,
}) => {
  return (
    <div
      className={cn(
        "relative flex w-full flex-col items-center justify-center overflow-hidden",
        className,
      )}
    >
      {/* Lamp conical gradient */}
      <div className="relative flex w-full items-center justify-center">
        <motion.div
          initial={{ opacity: 0, width: "0%" }}
          animate={{ opacity: 1, width: "100%" }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="absolute top-0 h-[300px] w-full"
          style={{
            background:
              "conic-gradient(from 170deg at 50% 0%, transparent 0deg, rgba(14,165,233,0.15) 60deg, rgba(59,130,246,0.12) 90deg, rgba(99,102,241,0.1) 120deg, transparent 180deg)",
          }}
        />
        <motion.div
          initial={{ opacity: 0, scaleY: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleY: 1, scaleX: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="absolute top-0 h-[300px] w-[60%] origin-top"
          style={{
            background:
              "conic-gradient(from 175deg at 50% 0%, transparent 0deg, rgba(14,165,233,0.2) 50deg, rgba(59,130,246,0.15) 80deg, rgba(99,102,241,0.12) 110deg, transparent 160deg)",
          }}
        />
        {/* Top glow line */}
        <motion.div
          initial={{ opacity: 0, width: "0%" }}
          animate={{ opacity: 1, width: "40%" }}
          transition={{ duration: 1.5, delay: 0.2, ease: "easeOut" }}
          className="absolute top-0 h-[1px] bg-gradient-to-r from-transparent via-sky-500 to-transparent"
        />
      </div>

      {/* Content */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
        className="relative z-10"
      >
        {children}
      </motion.div>
    </div>
  );
};
