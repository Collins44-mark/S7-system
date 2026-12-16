"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart2,
  Box,
  Factory,
  Wallet,
  Grid,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useI18n } from "@/lib/i18n-context";
import { useSearch } from "@/lib/search-context";
import type { Locale } from "@/lib/messages";
import { cn } from "@/lib/utils";
import { BusinessWeatherProvider, useBusinessWeather } from "@/lib/business-weather";
import {
  DashboardRangeProvider,
  isDashboardDateRange,
  useDashboardRange,
} from "@/lib/dashboard-range";
import { DashboardBackdrop } from "@/components/dashboard-backdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const nav = [
  { href: "/dashboard", navKey: "dashboard", icon: LayoutDashboard },
  { href: "/inventory", navKey: "inventory", icon: Package },
  { href: "/production", navKey: "production", icon: Factory },
  { href: "/categories", navKey: "categories", icon: Grid },
  { href: "/orders", navKey: "orders", icon: ShoppingCart },
  { href: "/customers", navKey: "customers", icon: Users },
  { href: "/expenses", navKey: "expenses", icon: Wallet },
  { href: "/reports", navKey: "reports", icon: BarChart2 },
  { href: "/settings", navKey: "settings", icon: Settings },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { query, setQuery, clearQuery } = useSearch();
  const { locale, setLocale, t } = useI18n();
  const token = useAuthStore((s) => s.token);
  const setSession = useAuthStore((s) => s.setSession);
  const session = useAuthStore((s) => s.session);
  const businessName =
    session?.role === "BUSINESS" ? session.businessName : "Store";
  const businessLogo =
    session?.role === "BUSINESS" ? session.logoDataUrl : null;
  const businessId =
    session?.role === "BUSINESS" ? session.businessId : undefined;
  const clear = useAuthStore((s) => s.clear);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    clearQuery();
  }, [pathname, clearQuery]);

  useEffect(() => {
    if (!token || session?.role !== "BUSINESS") return;
    let cancelled = false;
    api
      .get<{
        uniqueCode: string;
        name: string;
        ownerName: string | null;
        id: string;
        phone: string | null;
        email: string | null;
        address: string | null;
        poBox: string | null;
        tin: string | null;
        vrn: string | null;
        logoDataUrl: string | null;
        receiptPaperWidthMm: number | null;
        printReceiptAfterSale: boolean;
      }>("/auth/me")
      .then(({ data }) => {
        if (cancelled) return;
        setSession(token, {
          role: "BUSINESS",
          businessId: data.uniqueCode,
          businessName: data.name,
          ownerName: data.ownerName,
          id: data.id,
          phone: data.phone,
          email: data.email,
          address: data.address,
          poBox: data.poBox,
          tin: data.tin,
          vrn: data.vrn,
          logoDataUrl: data.logoDataUrl,
          receiptPaperWidthMm: data.receiptPaperWidthMm,
          printReceiptAfterSale: data.printReceiptAfterSale,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token, session?.role, setSession]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  function handleLogout() {
    clear();
    router.replace("/login");
  }

  return (
    <BusinessWeatherProvider>
    <DashboardRangeProvider>
    <ShellFrame
      pathname={pathname}
      drawerOpen={drawerOpen}
      setDrawerOpen={setDrawerOpen}
      query={query}
      setQuery={setQuery}
      locale={locale}
      setLocale={setLocale}
      handleLogout={handleLogout}
      businessId={businessId ?? ""}
      businessName={businessName}
      businessLogo={businessLogo ?? null}
      role={session?.role}
      t={t}
    >
      {children}
    </ShellFrame>
    </DashboardRangeProvider>
    </BusinessWeatherProvider>
  );
}

function ShellFrame({
  children,
  pathname,
  drawerOpen,
  setDrawerOpen,
  query,
  setQuery,
  locale,
  setLocale,
  handleLogout,
  businessId,
  businessName,
  businessLogo,
  role,
  t,
}: {
  children: React.ReactNode;
  pathname: string;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  query: string;
  setQuery: (value: string) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  handleLogout: () => void;
  businessId: string;
  businessName: string;
  businessLogo: string | null;
  role?: string;
  t: (key: string) => string;
}) {
  const onDashboard = pathname === "/dashboard";
  const { scene, dark, christmas, dynamicBackground, weatherEffects, weather } =
    useBusinessWeather();
  const { dateRange, setDateRange } = useDashboardRange();
  const dashGlass = dark
    ? "border border-white/35 bg-white/15 text-white shadow-[0_8px_24px_rgba(0,0,0,0.16)] backdrop-blur-xl hover:bg-white/25"
    : "border border-white/60 bg-white/30 text-slate-800 shadow-[0_8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl hover:bg-white/45";

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50">
      {drawerOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[2px] transition-opacity"
          aria-label={t("sidebar.close")}
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        className={cn(
          "glass fixed top-3 bottom-3 left-3 z-50 flex w-[min(18rem,calc(100vw-1.5rem))] flex-col overflow-hidden",
          "rounded-[1.75rem] border border-white/80 shadow-[0_8px_40px_rgba(59,130,246,0.18)]",
          "ring-1 ring-white/60 transition-transform duration-300 ease-out",
          drawerOpen ? "translate-x-0" : "-translate-x-[calc(100%+1.5rem)] pointer-events-none",
        )}
        aria-hidden={!drawerOpen}
      >
        <div className="flex items-center justify-between gap-2 px-5 pt-6 pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            {businessLogo ? (
              <img
                src={businessLogo}
                alt=""
                className="h-9 w-9 shrink-0 rounded-2xl object-cover shadow-md"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/25">
                <Box className="h-4 w-4 text-white" />
              </div>
            )}
            <span className="truncate text-sm font-bold text-slate-800">
              {businessName}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="h-9 w-9 shrink-0 rounded-xl text-slate-500 hover:bg-slate-100"
            onClick={() => setDrawerOpen(false)}
            aria-label={t("sidebar.close")}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "sidebar-item flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-blue-500/15 to-indigo-500/10 text-blue-700 shadow-sm"
                    : "text-slate-600 hover:bg-blue-500/8 hover:text-blue-700",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {t(`nav.${item.navKey}`)}
              </Link>
            );
          })}
        </nav>

        <div className="mx-3 mb-4 mt-auto space-y-3 rounded-2xl border border-white/80 bg-white/50 p-4 shadow-inner">
          <div className="flex items-center gap-3">
            {businessLogo ? (
              <img
                src={businessLogo}
                alt=""
                className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-md"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-500 text-sm font-bold text-white shadow-md">
                {(businessName ?? "?").slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">
                {businessName}
              </p>
              {businessId ? (
                <p className="truncate font-mono text-xs text-slate-500">
                  {businessId}
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  {role === "SUPER_ADMIN" ? "Super admin" : t("nav.settings")}
                </p>
              )}
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2 rounded-xl border-slate-200/80 bg-white/60 text-slate-700 hover:bg-red-50 hover:text-red-700"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            {t("common.logout")}
          </Button>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {onDashboard ? (
          <DashboardBackdrop
            scene={scene}
            enabled={dynamicBackground}
            christmas={christmas}
            effects={weatherEffects}
            businessName={businessName}
            weatherCode={weather?.weatherCode}
          />
        ) : null}
        <header
          className={cn(
            "relative z-20 flex shrink-0 items-center px-4 sm:px-6",
            onDashboard
              ? "gap-1.5 bg-transparent px-3 py-3 sm:gap-5 sm:px-6 sm:py-4"
              : "justify-between gap-3 glass border-b border-white/60 py-3",
          )}
        >
          <div
            className={cn(
              "flex min-w-0 flex-1 items-center gap-1.5 sm:gap-3",
            )}
          >
            <Button
              variant="ghost"
              size="icon-sm"
              className={cn(
                "h-9 w-9 shrink-0 text-slate-700 hover:bg-blue-500/10 hover:text-blue-700 sm:h-10 sm:w-10",
                onDashboard
                  ? cn("rounded-full", dashGlass, dark ? "hover:text-white" : "hover:text-slate-800")
                  : "rounded-2xl border border-slate-200/80 bg-white/70 shadow-sm",
              )}
              onClick={() => setDrawerOpen(true)}
              aria-label={t("sidebar.open")}
              aria-expanded={drawerOpen}
            >
              <Menu className="h-5 w-5" strokeWidth={2.25} />
            </Button>
            <div className={cn("relative min-w-0 flex-1", !onDashboard && "max-w-md")}>
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("common.search")}
                className={cn(
                  "pl-10 text-sm",
                  onDashboard
                    ? cn(
                        "h-9 rounded-full pl-8 sm:h-10 sm:pl-10",
                        dark ? "placeholder:text-white/70" : "placeholder:text-slate-600",
                        dashGlass,
                      )
                    : "rounded-2xl border-slate-200/50 bg-slate-100/80",
                )}
                aria-label={t("common.search")}
              />
              {onDashboard ? (
                <Search
                  className={cn(
                    "pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 sm:left-3.5",
                    dark ? "text-white/80" : "text-slate-600",
                  )}
                />
              ) : (
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-slate-400">
                  ⌕
                </span>
              )}
            </div>
          </div>
          <div
            className={cn(
              "contents",
            )}
          >
          {onDashboard ? (
            <Select
              value={dateRange}
              onValueChange={(value) => {
                if (value && isDashboardDateRange(value)) setDateRange(value);
              }}
            >
              <SelectTrigger
                className={cn(
                  "h-9 w-auto max-w-[9.25rem] shrink min-w-0 overflow-hidden rounded-full px-2.5 text-xs data-[size=default]:h-9 sm:h-10 sm:w-40 sm:max-w-none sm:shrink-0 sm:px-3.5 sm:text-sm sm:data-[size=default]:h-10 [&_svg]:text-current",
                  dashGlass,
                )}
                aria-label={t("orders.filter.date")}
              >
                <SelectValue>
                  {dateRange === "today"
                    ? t("orders.filter.today")
                    : dateRange === "week"
                      ? t("orders.filter.week")
                      : dateRange === "month"
                        ? t("orders.filter.month")
                        : dateRange === "year"
                          ? t("orders.filter.year")
                          : t("orders.filter.all")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="min-w-40">
                <SelectItem value="all">{t("orders.filter.all")}</SelectItem>
                <SelectItem value="today">{t("orders.filter.today")}</SelectItem>
                <SelectItem value="week">{t("orders.filter.week")}</SelectItem>
                <SelectItem value="month">{t("orders.filter.month")}</SelectItem>
                <SelectItem value="year">{t("orders.filter.year")}</SelectItem>
              </SelectContent>
            </Select>
          ) : null}
          <Select
            value={locale}
            onValueChange={(v) => {
              if (v === "en" || v === "sw") setLocale(v as Locale);
            }}
          >
            <SelectTrigger
              className={cn(
                "shrink-0 text-xs sm:text-sm",
                onDashboard
                  ? cn(
                      "h-9 w-14 rounded-full px-2 data-[size=default]:h-9 sm:h-10 sm:w-[4.5rem] sm:px-3 sm:data-[size=default]:h-10 [&_svg]:text-current",
                      dashGlass,
                    )
                  : "h-9 w-[7.5rem] rounded-xl border-slate-200/80",
              )}
              aria-label={t("common.language")}
            >
              <SelectValue>{onDashboard ? locale : undefined}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">{t("common.english")}</SelectItem>
              <SelectItem value="sw">{t("common.swahili")}</SelectItem>
            </SelectContent>
          </Select>
          </div>
        </header>
        <main className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
