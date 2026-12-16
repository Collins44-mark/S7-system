"use client";

import { useEffect, useState } from "react";
import { SCENE_IMAGE, type WeatherScene } from "@/lib/weather-scene";

const FALLBACK = "/weather/sunset.jpg";

const SNOW = Array.from({ length: 56 }, (_, i) => ({
  left: (i * 17 + (i % 5) * 9) % 100,
  delay: -((i * 0.37) % 14),
  duration: 8 + (i % 7) * 1.4,
  size: i % 9 === 0 ? 8 : 3 + (i % 3) * 2,
  drift: (i % 2 === 0 ? 1 : -1) * (18 + (i % 5) * 12),
  opacity: 0.45 + (i % 5) * 0.1,
}));

function FallingSnow() {
  return (
    <div className="dash-snow" aria-hidden>
      {SNOW.map((flake, i) => (
        <span
          key={i}
          className="dash-snowflake"
          style={{
            left: `${flake.left}%`,
            animationDelay: `${flake.delay}s`,
            animationDuration: `${flake.duration}s`,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            ["--drift" as string]: `${flake.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

function isSnowCode(code?: number | null) {
  if (typeof code !== "number") return false;
  return (code >= 71 && code <= 77) || code === 85 || code === 86;
}

export function DashboardBackdrop({
  scene,
  enabled,
  christmas,
  effects,
  weatherCode,
}: {
  scene: WeatherScene;
  enabled: boolean;
  christmas: boolean;
  effects: boolean;
  businessName: string;
  weatherCode?: number | null;
}) {
  const image = SCENE_IMAGE[scene];
  const [src, setSrc] = useState(image.jpg);

  useEffect(() => {
    setSrc(image.jpg);
    const preload = new Image();
    preload.src = image.webp;
  }, [image.jpg, image.webp]);

  if (!enabled) return null;

  const rainy = scene === "rainy_day" || scene === "rainy_night" || scene === "thunderstorm";
  const storm = scene === "thunderstorm";
  const cloudy =
    scene === "cloudy_morning" ||
    scene === "cloudy_afternoon" ||
    scene === "cloudy_night";
  const night = scene === "clear_night" || scene === "cloudy_night";

  return (
    <div className="pointer-events-none absolute inset-0 z-0" aria-hidden>
      {christmas ? (
        <div className="absolute inset-0">
          <img src="/weather/christmas-night.jpg" alt="" className="dash-xmas-scene" />
        </div>
      ) : (
        <picture className="absolute inset-x-0 top-0 h-[88%]">
          <source srcSet={image.webp} type="image/webp" />
          <img
            src={src}
            alt=""
            className="h-full w-full object-cover"
            style={{ objectPosition: "center 40%" }}
            onError={() => {
              if (src !== FALLBACK) setSrc(FALLBACK);
            }}
          />
        </picture>
      )}
      {effects && cloudy ? <div className="dash-clouds" /> : null}
      {effects && night && !christmas ? <div className="dash-stars" /> : null}
      {effects && rainy && !christmas ? <div className="dash-rain" /> : null}
      {effects && storm && !christmas ? <div className="dash-lightning" /> : null}
      <div className="dash-photo-scrim" />
      {effects && (christmas || isSnowCode(weatherCode)) ? <FallingSnow /> : null}
    </div>
  );
}
