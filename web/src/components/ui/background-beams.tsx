import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import React from "react";

const paths = [
  "M-200 -200C-200 -200 150 100 400 0C650 -100 850 300 1100 100C1350 -100 1550 200 1800 0C2050 -200 2250 300 2500 100C2750 -100 2950 200 3200 0",
  "M-100 -100C-100 -100 200 200 500 50C800 -100 900 350 1200 150C1500 -50 1600 250 1900 50C2200 -150 2400 300 2700 100",
  "M0 0C0 0 250 150 500 0C750 -150 900 250 1200 50C1500 -150 1700 300 2000 100C2300 -100 2500 250 2800 0",
  "M50 -50C50 -50 300 200 550 50C800 -100 1000 300 1300 100C1600 -100 1800 250 2100 50C2400 -150 2600 200 2900 0",
  "M-150 -150C-150 -150 100 150 350 0C600 -150 800 200 1100 50C1400 -100 1600 250 1900 50C2200 -150 2400 200 2700 0",
  "M100 -80C100 -80 350 180 600 30C850 -120 1050 280 1350 80C1650 -120 1850 220 2150 20C2450 -180 2650 240 2950 40",
];

export const BackgroundBeams: React.FC<{ className?: string }> = ({
  className,
}) => {
  return (
    <div
      className={cn(
        "absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,transparent_20%,black)]",
        className,
      )}
    >
      <svg
        className="pointer-events-none absolute z-0 h-full w-full"
        width="100%"
        height="100%"
        viewBox="0 0 3200 800"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {paths.map((d, idx) => (
          <motion.path
            key={`beam-${idx}`}
            d={d}
            stroke={`url(#linearGradient-${idx})`}
            strokeOpacity={0.15 + idx * 0.03}
            strokeWidth={1.5 + idx * 0.2}
            strokeLinecap="round"
            initial={{ strokeDashoffset: 0, strokeDasharray: "80 1000" }}
            animate={{
              strokeDashoffset: [0, -1200],
              strokeDasharray: ["80 1000", "80 1000"],
            }}
            transition={{
              duration: 6 + idx * 0.8,
              ease: "linear",
              repeat: Infinity,
              delay: idx * 0.5,
            }}
          />
        ))}
        <defs>
          {paths.map((_, idx) => (
            <linearGradient
              key={`gradient-${idx}`}
              id={`linearGradient-${idx}`}
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#0ea5e9" stopOpacity="0" />
              <stop stopColor="#3b82f6" />
              <stop offset={0.5} stopColor="#6366f1" />
              <stop offset={1} stopColor="#0ea5e9" stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
      </svg>
    </div>
  );
};
