import React from "react"
import { cn } from "@/lib/utils"

export interface BorderBeamProps {
  className?: string
  size?: number
  duration?: number
  delay?: number
  borderWidth?: number
  color?: string
}

export const BorderBeam: React.FC<BorderBeamProps> = ({
  className,
  size = 80,
  duration = 6,
  delay = 0,
  borderWidth = 1.5,
  color = "rgba(59,130,246,0.8)",
}) => {
  // We use a rotating pseudo-element approach with CSS offset-path
  // The beam is a small gradient element that travels along the container border
  const pathLength = 4 // perimeter in normalized units (rect: 2w + 2h = 4)

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
      {/* The beam element uses offset-path to follow a rectangular border */}
      <div
        className={cn(
          "absolute",
          className
        )}
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${color}, transparent 70%)`,
          filter: "blur(2px)",
          offsetPath: `rect(0px auto auto 0px round 1rem)`,
          offsetDistance: "0%",
          animation: `border-beam-travel ${duration}s linear ${delay}s infinite`,
        }}
      />
      <style>{`
        @keyframes border-beam-travel {
          0% {
            offset-distance: 0%;
          }
          100% {
            offset-distance: 100%;
          }
        }
      `}</style>
    </div>
  )
}
