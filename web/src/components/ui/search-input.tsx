import React, { useState, useRef } from "react"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"

export interface SearchInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onSearch"> {
  className?: string
  onSearch?: (value: string) => void
  placeholder?: string
}

export const SearchInput: React.FC<SearchInputProps> = ({
  className,
  onSearch,
  placeholder = "Search...",
  ...props
}) => {
  const [focused, setFocused] = useState(false)
  const [ripple, setRipple] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFocus = () => {
    setFocused(true)
    setRipple(true)
    // Remove ripple after animation
    setTimeout(() => setRipple(false), 600)
  }

  const handleBlur = () => {
    setFocused(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && onSearch) {
      onSearch((e.target as HTMLInputElement).value)
    }
  }

  return (
    <div
      className={cn(
        "relative flex items-center rounded-2xl",
        "border border-white/10 bg-white/5 backdrop-blur-xl",
        "transition-all duration-300",
        focused && "border-sky-500/50 ring-2 ring-sky-500/20",
        className
      )}
    >
      {/* Ripple effect on focus */}
      {ripple && (
        <span
          className="pointer-events-none absolute inset-0 rounded-2xl"
          style={{
            animation: "search-ripple 0.6s ease-out forwards",
          }}
        />
      )}

      <Search className="ml-3 h-4 w-4 flex-shrink-0 text-white/40" />

      <input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        className={cn(
          "w-full bg-transparent px-3 py-3 text-sm text-white",
          "placeholder:text-white/30",
          "outline-none"
        )}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        {...props}
      />

      <style>{`
        @keyframes search-ripple {
          0% {
            box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.4);
          }
          100% {
            box-shadow: 0 0 0 12px rgba(14, 165, 233, 0);
          }
        }
      `}</style>
    </div>
  )
}
