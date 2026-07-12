import { cn } from "@/lib/utils";
import React, { useEffect, useRef, useCallback } from "react";

interface WavyBackgroundProps {
  children?: React.ReactNode;
  className?: string;
  containerClassName?: string;
  colors?: string[];
  waveOpacity?: number;
  blur?: number;
}

export const WavyBackground: React.FC<WavyBackgroundProps> = ({
  children,
  className,
  containerClassName,
  colors = [
    "#0ea5e9",
    "#3b82f6",
    "#6366f1",
    "#f97316",
    "#0ea5e9",
  ],
  waveOpacity = 0.5,
  blur = 10,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationIdRef = useRef<number>(0);
  const ntRef = useRef(0);

  const waveCallback = useCallback(
    (canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const dpr = window.devicePixelRatio || 1;
      const nt = ntRef.current;

      for (let i = 0; i < colors.length; i++) {
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = colors[i];

        for (let x = 0; x < w; x += dpr) {
          const y =
            (Math.sin((x * 0.003) / dpr + nt + i * 0.7) *
              (h * 0.12)) /
              dpr +
            h / 2 / dpr;
          if (x === 0) {
            ctx.moveTo(x / dpr, y);
          } else {
            ctx.lineTo(x / dpr, y);
          }
        }
        ctx.stroke();
      }

      ntRef.current += 0.008;
    },
    [colors],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    };
    resize();
    window.addEventListener("resize", resize);

    const render = () => {
      waveCallback(canvas, ctx);
      animationIdRef.current = requestAnimationFrame(render);
    };
    render();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animationIdRef.current);
    };
  }, [waveCallback]);

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col items-center justify-center",
        containerClassName,
      )}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0"
        style={{
          filter: `blur(${blur}px)`,
          opacity: waveOpacity,
        }}
      />
      <div className={cn("relative z-10", className)}>{children}</div>
    </div>
  );
};
