"use client";

import { createContext, useContext, useState } from "react";

export type DashboardDateRange = "all" | "today" | "week" | "month" | "year";

const DashboardRangeContext = createContext<{
  dateRange: DashboardDateRange;
  setDateRange: (range: DashboardDateRange) => void;
} | null>(null);

export function DashboardRangeProvider({ children }: { children: React.ReactNode }) {
  const [dateRange, setDateRange] = useState<DashboardDateRange>("all");
  return (
    <DashboardRangeContext.Provider value={{ dateRange, setDateRange }}>
      {children}
    </DashboardRangeContext.Provider>
  );
}

export function useDashboardRange() {
  const value = useContext(DashboardRangeContext);
  if (!value) {
    throw new Error("useDashboardRange must be used inside DashboardRangeProvider");
  }
  return value;
}

export function isDashboardDateRange(value: string): value is DashboardDateRange {
  return (
    value === "all" ||
    value === "today" ||
    value === "week" ||
    value === "month" ||
    value === "year"
  );
}
