import React, { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

export interface ProgressRingProps {
  progress: number
  size?: number
  strokeWidth?: number
  className?: string
  color?: string
}

export const ProgressRing: React.FC<ProgressRingProps> = ({
  progress,
  size = 120,
  strokeWidth = 8,
  className,
  color,
}) => {
  const [animatedProgress, setAnimatedProgress] = useState(0)

  useEffect(() => {
    // Animate from current value to new progress
    const timer = setTimeout(() => {
      setAnimatedProgress(Math.min(100, Math.max(0, progress)))
    }, 50)
    return () => clearTimeout(timer)
  }, [progress])

  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (animatedProgress / 100) * circumference

  // Unique ID for gradient
  const gradientId = `progress-ring-gradient-${React.useId()}`

  // Determine gradient colors
  const getGradientStops = () => {
    if (color) {
      return (
        <>
          <stop offset="0%" stopColor={color} stopOpacity="0.8" />
          <stop offset="100%" stopColor={color} />
        </>
      )
    }
    return (
      <>
        <stop offset="0%" stopColor="#f97316" />
        <stop offset="50%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#eab308" />
      </>
    )
  }

  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center",
        "rounded-full bg-white/5 backdrop-blur-xl",
        "border border-white/10",
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
      >
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />

        {/* Progress arc with gradient */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          style={{
            transition: "stroke-dashoffset 0.8s ease-in-out",
          }}
        />

        {/* Gradient definition */}
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            {getGradientStops()}
          </linearGradient>
        </defs>
      </svg>

      {/* Center text */}
      <span className="absolute text-sm font-medium text-white/80">
        {Math.round(animatedProgress)}%
      </span>
    </div>
  )
}
