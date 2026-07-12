import React from "react"
import { cn } from "@/lib/utils"

export interface ShimmerButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  className?: string
  shimmerColor?: string
  shimmerSize?: string
  borderRadius?: string
  shimmerDuration?: string
}

export const ShimmerButton: React.FC<ShimmerButtonProps> = ({
  children,
  className,
  shimmerColor = "rgba(255, 255, 255, 0.3)",
  shimmerSize = "0.1em",
  borderRadius = "1rem",
  shimmerDuration = "2s",
  ...props
}) => {
  return (
    <button
      className={cn(
        "relative overflow-hidden font-sans font-medium text-white",
        "bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500",
        "px-6 py-3",
        "transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      style={{ borderRadius }}
      {...props}
    >
      {/* Shimmer overlay */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          borderRadius,
          background: `linear-gradient(
            105deg,
            transparent 40%,
            ${shimmerColor} 50%,
            transparent 60%
          )`,
          backgroundSize: "200% 100%",
          animation: `shimmer-sweep ${shimmerDuration} ease-in-out infinite`,
        }}
      />
      <span className="relative z-10">{children}</span>

      {/* Keyframes injected via style tag */}
      <style>{`
        @keyframes shimmer-sweep {
          0% {
            background-position: 200% 0;
          }
          100% {
            background-position: -200% 0;
          }
        }
      `}</style>
    </button>
  )
}
