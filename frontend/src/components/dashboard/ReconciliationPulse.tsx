import { motion, useReducedMotion } from "framer-motion"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

export type PulseState = "idle" | "importing" | "normalizing" | "matching" | "completed" | "failed"

interface ReconciliationPulseProps {
  state?: PulseState
  className?: string
}

export function ReconciliationPulse({ state = "idle", className }: ReconciliationPulseProps) {
  const shouldReduceMotion = useReducedMotion()
  
  // Pause animations when tab is inactive
  const [isTabActive, setIsTabActive] = useState(true)

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabActive(document.visibilityState === "visible")
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [])

  const canAnimate = !shouldReduceMotion && isTabActive

  // Simple state machine for paths
  const isActive = state !== "idle" && state !== "completed" && state !== "failed"

  const particleVariants = {
    hidden: { pathLength: 0, opacity: 0 },
    animate: {
      pathLength: [0, 1],
      opacity: [0, 1, 0],
      transition: {
        duration: 2,
        repeat: Infinity,
        ease: "linear" as any,
      }
    }
  }


  return (
    <div className={cn("relative w-full h-[300px] bg-card border rounded-lg overflow-hidden flex items-center justify-center p-8", className)}>
      <svg 
        viewBox="0 0 800 300" 
        className="w-full h-full max-w-4xl"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="primaryGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.2" />
            <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="secondaryGradient" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="hsl(var(--warning))" stopOpacity="0.2" />
            <stop offset="100%" stopColor="hsl(var(--warning))" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Base Paths (Rails) */}
        <path d="M 50 100 Q 250 100 350 150 T 750 150" fill="none" stroke="hsl(var(--border))" strokeWidth="2" strokeDasharray="4 4" />
        <path d="M 50 200 Q 250 200 350 150" fill="none" stroke="hsl(var(--border))" strokeWidth="2" strokeDasharray="4 4" />

        {/* Animated Particles */}
        {canAnimate && isActive && (
          <motion.g>
            <motion.path
              d="M 50 100 Q 250 100 350 150 T 750 150"
              fill="none"
              stroke="url(#primaryGradient)"
              strokeWidth="4"
              variants={particleVariants}
              initial="hidden"
              animate="animate"
            />
            <motion.path
              d="M 50 200 Q 250 200 350 150"
              fill="none"
              stroke="url(#secondaryGradient)"
              strokeWidth="4"
              variants={particleVariants}
              initial="hidden"
              animate="animate"
              transition={{ delay: 1 }}
            />
          </motion.g>
        )}

        {/* Core Node */}
        <motion.circle
          cx="400"
          cy="150"
          r="40"
          fill="hsl(var(--card))"
          stroke={state === "completed" ? "hsl(var(--primary))" : state === "failed" ? "hsl(var(--destructive))" : "hsl(var(--border))"}
          strokeWidth="4"
          animate={canAnimate && isActive ? { scale: [1, 1.05, 1] } : {}}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
        <text x="400" y="155" textAnchor="middle" fill="currentColor" fontSize="14" fontWeight="600">
          CORE
        </text>

        {/* Source Nodes */}
        <g transform="translate(50, 100)">
          <rect x="-40" y="-20" width="80" height="40" rx="6" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="2" />
          <text x="0" y="5" textAnchor="middle" fill="currentColor" fontSize="12">Internal</text>
        </g>

        <g transform="translate(50, 200)">
          <rect x="-40" y="-20" width="80" height="40" rx="6" fill="hsl(var(--card))" stroke="hsl(var(--border))" strokeWidth="2" />
          <text x="0" y="5" textAnchor="middle" fill="currentColor" fontSize="12">Carrier</text>
        </g>
        
        {/* Status Text (Reduced Motion Fallback) */}
        {shouldReduceMotion && (
          <text x="400" y="220" textAnchor="middle" fill="currentColor" fontSize="14" className="text-muted-foreground">
            Trạng thái hiện tại: {state}
          </text>
        )}
      </svg>
    </div>
  )
}
