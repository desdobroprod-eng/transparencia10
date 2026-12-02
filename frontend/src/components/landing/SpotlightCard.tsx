"use client";

import React, { useRef, useState } from "react";

interface Position {
  x: number;
  y: number;
}

interface SpotlightCardProps extends React.PropsWithChildren {
  className?: string;
  /** Cor do brilho que segue o cursor. */
  spotlightColor?: string;
}

/**
 * SpotlightCard — componente reactbits (Components/SpotlightCard), sem
 * dependências externas (compatível com static export). O estilo base segue
 * os cartões do portal: sobe de leve e ganha sombra no hover.
 */
export default function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(200, 16, 46, 0.12)",
}: SpotlightCardProps) {
  const divRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<Position>({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState<number>(0);

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      onFocus={() => setOpacity(1)}
      onBlur={() => setOpacity(0)}
      className={`relative overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-elevado ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500 ease-in-out"
        style={{
          opacity,
          background: `radial-gradient(circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 70%)`,
        }}
      />
      {/* Conteúdo acima do brilho */}
      <div className="relative">{children}</div>
    </div>
  );
}
