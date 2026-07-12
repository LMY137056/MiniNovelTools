import React from "react"
import { cn } from "@/lib/utils"

export interface GlassPanelProps {
  children: React.ReactNode
  className?: string
  intensity?: "low" | "medium" | "high"
}

const intensityMap = {
  low: "bg-white/5",
  medium: "bg-white/8",
  high: "bg-white/10",
} as const

export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  className,
  intensity = "medium",
}) => {
  return (
    <div
      className={cn(
        "rounded-2xl border border-white/10 backdrop-blur-xl",
        "transition-colors duration-300 hover:border-white/20",
        intensityMap[intensity],
        className
      )}
    >
      {children}
    </div>
  )
}
