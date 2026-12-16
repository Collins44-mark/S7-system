ALTER TABLE "Business"
ADD COLUMN "dashboardDynamicBackground" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "dashboardWeatherEffects" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "dashboardSeasonalTheme" BOOLEAN NOT NULL DEFAULT true;
