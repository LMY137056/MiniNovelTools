import React from "react"
import { motion, type Variants } from "framer-motion"
import { cn } from "@/lib/utils"

export interface BlurFadeProps {
  children: React.ReactNode
  className?: string
  duration?: number
  delay?: number
  yOffset?: number
  inView?: boolean
}

export const BlurFade: React.FC<BlurFadeProps> = ({
  children,
  className,
  duration = 0.5,
  delay = 0,
  yOffset = 8,
  inView = false,
}) => {
  const variants: Variants = {
    hidden: {
      opacity: 0,
      y: yOffset,
      filter: "blur(4px)",
    },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
    },
  }

  return (
    <motion.div
      className={cn(className)}
      variants={variants}
      initial="hidden"
      {...(inView
        ? {
            whileInView: "visible",
            viewport: { once: true },
          }
        : {
            animate: "visible",
          })}
      transition={{
        duration,
        delay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  )
}
