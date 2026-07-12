import { cn } from "@/lib/utils";
import React, { useEffect, useRef, useState, useCallback } from "react";

interface ShootingStarsProps {
  className?: string;
  starColor?: string;
  shootingStarColor?: string;
  minDelay?: number;
  maxDelay?: number;
}

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  opacity: number;
}

interface ShootingStar {
  id: number;
  x: number;
  y: number;
  angle: number;
  scale: number;
  speed: number;
  distance: number;
}

export const ShootingStars: React.FC<ShootingStarsProps> = ({
  className,
  starColor = "#fff",
  shootingStarColor = "#0ea5e9",
  minDelay = 1500,
  maxDelay = 4000,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stars, setStars] = useState<Star[]>([]);
  const shootingStarsRef = useRef<ShootingStar[]>([]);
  const animFrameRef = useRef<number>(0);

  const generateStars = useCallback((count: number): Star[] => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.7 + 0.3,
    }));
  }, []);

  useEffect(() => {
    setStars(generateStars(80));
  }, [generateStars]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener("resize", resize);

    const createShootingStar = () => {
      shootingStarsRef.current.push({
        id: Date.now(),
        x: Math.random() * canvas.offsetWidth * 0.7,
        y: 0,
        angle: Math.PI / 4 + Math.random() * 0.3,
        scale: 1,
        speed: Math.random() * 4 + 4,
        distance: 0,
      });
    };

    const scheduleShootingStar = () => {
      const delay = Math.random() * (maxDelay - minDelay) + minDelay;
      setTimeout(() => {
        createShootingStar();
        scheduleShootingStar();
      }, delay);
    };
    scheduleShootingStar();

    const animate = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      shootingStarsRef.current = shootingStarsRef.current.filter((star) => {
        star.distance += star.speed;
        const currentX = star.x + Math.cos(star.angle) * star.distance;
        const currentY = star.y + Math.sin(star.angle) * star.distance;

        if (currentX > w || currentY > h) return false;

        const tailLength = 80;
        const gradient = ctx.createLinearGradient(
          currentX,
          currentY,
          currentX - Math.cos(star.angle) * tailLength,
          currentY - Math.sin(star.angle) * tailLength,
        );
        gradient.addColorStop(0, shootingStarColor);
        gradient.addColorStop(1, "transparent");

        ctx.beginPath();
        ctx.moveTo(currentX, currentY);
        ctx.lineTo(
          currentX - Math.cos(star.angle) * tailLength,
          currentY - Math.sin(star.angle) * tailLength,
        );
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // head glow
        ctx.beginPath();
        ctx.arc(currentX, currentY, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = shootingStarColor;
        ctx.fill();

        return true;
      });

      animFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener("resize", resize);
      cancelAnimationFrame(animFrameRef.current);
    };
  }, [minDelay, maxDelay, shootingStarColor]);

  return (
    <div className={cn("relative h-full w-full", className)}>
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        {stars.map((star) => (
          <circle
            key={star.id}
            cx={`${star.x}%`}
            cy={`${star.y}%`}
            r={star.size}
            fill={starColor}
            opacity={star.opacity}
          >
            <animate
              attributeName="opacity"
              values={`${star.opacity};${star.opacity * 0.3};${star.opacity}`}
              dur={`${2 + Math.random() * 3}s`}
              repeatCount="indefinite"
            />
          </circle>
        ))}
      </svg>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
};
