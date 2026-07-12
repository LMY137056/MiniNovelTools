import React from "react"
import { cn } from "@/lib/utils"
import { ShimmerButton } from "./shimmer-button"
import { BorderBeam } from "./border-beam"

export interface LiquidButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  className?: string
  variant?: "primary" | "secondary" | "ghost"
}

export const LiquidButton: React.FC<LiquidButtonProps> = ({
  children,
  className,
  variant = "primary",
  ...props
}) => {
  if (variant === "primary") {
    return (
      <ShimmerButton
        className={cn(
          "rounded-2xl font-sans",
          "bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500",
          className
        )}
        shimmerColor="rgba(255,255,255,0.25)"
        borderRadius="1rem"
        {...props}
      >
        {children}
      </ShimmerButton>
    )
  }

  if (variant === "secondary") {
    return (
      <button
        className={cn(
          "relative rounded-2xl font-sans font-medium text-white",
          "overflow-hidden",
          "border border-white/10 bg-white/5 backdrop-blur-xl",
          "px-6 py-3",
          "transition-all duration-300 hover:border-white/20 hover:bg-white/8",
          "active:scale-[0.98]",
          "disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        {...props}
      >
        <BorderBeam duration={5} size={60} color="rgba(99,102,241,0.7)" />
        <span className="relative z-10">{children}</span>
      </button>
    )
  }

  // ghost
  return (
    <button
      className={cn(
        "rounded-2xl font-sans font-medium text-white/70",
        "px-6 py-3",
        "transition-all duration-300",
        "hover:bg-white/5 hover:backdrop-blur-xl hover:text-white hover:border hover:border-white/10",
        "active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
