"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";
import {
  DEFAULT_TZ,
  isChristmasSeason,
  sceneFor,
  zonedHour,
  type WeatherReport,
  type WeatherScene,
} from "@/lib/weather-scene";

const WEATHER_KEY = "s7-weather-v3";
const WEATHER_FRESH_MS = 15 * 60 * 1000;
const WEATHER_KEEP_MS = 2 * 60 * 60 * 1000;

type StoredWeather = WeatherReport & { savedAt?: number };

type ScenePrefs = {
  dynamicBackground: boolean;
  weatherEffects: boolean;
  seasonalTheme: boolean;
};

type WeatherContextValue = {
  weather: WeatherReport | null;
  scene: WeatherScene;
  dark: boolean;
  timeZone: string;
  hour: number;
  now: Date;
  christmas: boolean;
  weatherMissing: boolean;
  dynamicBackground: boolean;
  weatherEffects: boolean;
};

const WeatherContext = createContext<WeatherContextValue | null>(null);

export function BusinessWeatherProvider({ children }: { children: ReactNode }) {
  const [weather, setWeather] = useState<WeatherReport | null>(null);
  const [prefs, setPrefs] = useState<ScenePrefs>({
    dynamicBackground: true,
    weatherEffects: true,
    seasonalTheme: true,
  });
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let fresh = false;
    try {
      const raw = sessionStorage.getItem(WEATHER_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as StoredWeather;
        if (
          saved.timezone &&
          saved.condition &&
          saved.savedAt &&
          Date.now() - saved.savedAt < WEATHER_KEEP_MS
        ) {
          setWeather(saved);
          fresh = Date.now() - saved.savedAt < WEATHER_FRESH_MS;
        }
      }
    } catch {
      /* ignore a bad cache */
    }

    const load = async () => {
      try {
        const res = await api.get<WeatherReport>("/reports/weather");
        const next = { ...res.data, savedAt: Date.now() };
        sessionStorage.setItem(WEATHER_KEY, JSON.stringify(next));
        if (!cancelled) setWeather(next);
      } catch {
        /* keep the last real report; do not invent conditions */
      }
    };
    if (!fresh) void load();
    const loadPrefs = async () => {
      try {
        const res = await api.get<{
          dashboardDynamicBackground?: boolean;
          dashboardWeatherEffects?: boolean;
          dashboardSeasonalTheme?: boolean;
        }>("/auth/me");
        if (cancelled) return;
        setPrefs({
          dynamicBackground: res.data.dashboardDynamicBackground !== false,
          weatherEffects: res.data.dashboardWeatherEffects !== false,
          seasonalTheme: res.data.dashboardSeasonalTheme !== false,
        });
      } catch {
        /* keep defaults; super admin and offline sessions stay on automatic */
      }
    };
    void loadPrefs();
    const id = window.setInterval(() => void load(), WEATHER_FRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const timeZone = weather?.timezone || DEFAULT_TZ;
  const liveWeather = weather && weather.available !== false && weather.condition ? weather : null;
  const scene = sceneFor(liveWeather, now);
  const christmas =
    prefs.dynamicBackground &&
    prefs.seasonalTheme &&
    isChristmasSeason(now, timeZone);
  const value: WeatherContextValue = {
    weather: liveWeather,
    scene,
    dark: christmas || sceneImageDark(scene),
    timeZone,
    hour: zonedHour(now, timeZone),
    now,
    christmas,
    weatherMissing: weather?.available === false,
    dynamicBackground: prefs.dynamicBackground,
    weatherEffects: prefs.weatherEffects,
  };

  return (
    <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>
  );
}

function sceneImageDark(scene: WeatherScene) {
  return (
    scene === "sunset" ||
    scene === "clear_night" ||
    scene === "cloudy_night" ||
    scene === "rainy_day" ||
    scene === "rainy_night" ||
    scene === "thunderstorm"
  );
}

export function useBusinessWeather() {
  const value = useContext(WeatherContext);
  if (!value) {
    const now = new Date();
    return {
      weather: null,
      scene: sceneFor(null, now),
      dark: sceneImageDark(sceneFor(null, now)),
      timeZone: DEFAULT_TZ,
      hour: zonedHour(now, DEFAULT_TZ),
      now,
      christmas: false,
      weatherMissing: false,
      dynamicBackground: true,
      weatherEffects: true,
    };
  }
  return value;
}
