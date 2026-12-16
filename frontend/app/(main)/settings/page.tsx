"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAsyncData } from "@/hooks/use-async-data";
import { useAuthStore } from "@/lib/auth-store";
import { useI18n } from "@/lib/i18n-context";
import type { Locale } from "@/lib/messages";
import { openPosTestPrint } from "@/lib/pos-test-print";
import {
  isHardwarePrintTestMessage,
  readPrinterConnected,
  writePrinterConnected,
} from "@/lib/printer-connection";
import { ErrorBanner } from "@/components/error-banner";
import { PageLoading } from "@/components/page-loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Me = {
  id: string;
  name: string;
  uniqueCode: string;
  createdAt: string;
  ownerName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  poBox: string | null;
  tin: string | null;
  vrn: string | null;
  logoDataUrl: string | null;
  receiptPaperWidthMm: number | null;
  printReceiptAfterSale: boolean;
  dashboardDynamicBackground?: boolean;
  dashboardWeatherEffects?: boolean;
  dashboardSeasonalTheme?: boolean;
};

export default function SettingsPage() {
  const { locale, setLocale, t } = useI18n();
  const setSession = useAuthStore((s) => s.setSession);
  const token = useAuthStore((s) => s.token);
  const session = useAuthStore((s) => s.session);

  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [poBox, setPoBox] = useState("");
  const [tin, setTin] = useState("");
  const [vrn, setVrn] = useState("");
  const [logoDataUrl, setLogoDataUrl] = useState("");
  const [paperMm, setPaperMm] = useState("");
  const [printAfterSale, setPrintAfterSale] = useState(true);
  const [dynamicBackground, setDynamicBackground] = useState(true);
  const [weatherEffects, setWeatherEffects] = useState(true);
  const [seasonalTheme, setSeasonalTheme] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [printerConnected, setPrinterConnected] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get<Me>("/auth/me");
    return data;
  }, []);

  const { data: profile, error, loading, refetch } = useAsyncData(load, [load]);

  useEffect(() => {
    setPrinterConnected(readPrinterConnected());
  }, []);

  useEffect(() => {
    function onMessage(ev: MessageEvent) {
      if (!isHardwarePrintTestMessage(ev.data)) return;
      writePrinterConnected(true);
      setPrinterConnected(true);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!profile) return;
    setName(profile.name ?? "");
    setOwnerName(profile.ownerName ?? "");
    setPhone(profile.phone ?? "");
    setEmail(profile.email ?? "");
    setAddress(profile.address ?? "");
    setPoBox(profile.poBox ?? "");
    setTin(profile.tin ?? "");
    setVrn(profile.vrn ?? "");
    setLogoDataUrl(profile.logoDataUrl ?? "");
    setPaperMm(
      profile.receiptPaperWidthMm == null ? "" : String(profile.receiptPaperWidthMm),
    );
    setPrintAfterSale(profile.printReceiptAfterSale ?? true);
    setDynamicBackground(profile.dashboardDynamicBackground !== false);
    setWeatherEffects(profile.dashboardWeatherEffects !== false);
    setSeasonalTheme(profile.dashboardSeasonalTheme !== false);
  }, [profile]);

  useEffect(() => {
    if (!profile || !token) return;
    const s = useAuthStore.getState().session;
    if (s?.role !== "BUSINESS") return;
    setSession(token, {
      ...s,
      businessName: profile.name,
      ownerName: profile.ownerName,
      phone: profile.phone,
      email: profile.email,
      address: profile.address,
      poBox: profile.poBox,
      tin: profile.tin,
      vrn: profile.vrn,
      logoDataUrl: profile.logoDataUrl,
      receiptPaperWidthMm: profile.receiptPaperWidthMm,
      printReceiptAfterSale: profile.printReceiptAfterSale,
    });
  }, [profile, token, setSession]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!token || session?.role !== "BUSINESS") return;
    setSaving(true);
    setMsg(null);
    setSaveError(null);
    const trimmed = paperMm.trim();
    const width = trimmed === "" ? null : parseInt(trimmed, 10);
    if (width !== null && (Number.isNaN(width) || width < 48 || width > 80)) {
      setSaveError(t("settings.widthError"));
      setSaving(false);
      return;
    }
    try {
      const { data } = await api.patch<Me>("/auth/me", {
        name: name || undefined,
        ownerName,
        phone,
        email,
        address,
        poBox,
        tin,
        vrn,
        logoDataUrl,
        receiptPaperWidthMm: width,
        printReceiptAfterSale: printAfterSale,
        dashboardDynamicBackground: dynamicBackground,
        dashboardWeatherEffects: weatherEffects,
        dashboardSeasonalTheme: seasonalTheme,
      });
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
      setMsg(t("common.saved"));
      await refetch();
    } catch (err: unknown) {
      setSaveError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const testTitle = (name || profile?.name || "Business").trim();
  const widthNum = paperMm.trim() === "" ? null : parseInt(paperMm, 10);

  function runTestPrint() {
    openPosTestPrint(widthNum, testTitle);
  }

  if (loading && !profile) {
    return (
      <div className="animate-in-page space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">{t("settings.title")}</h1>
        <PageLoading label={t("settings.loading")} />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="animate-in-page space-y-4">
        <h1 className="text-2xl font-bold text-slate-800">{t("settings.title")}</h1>
        <ErrorBanner message={error} onRetry={() => refetch()} />
      </div>
    );
  }

  return (
    <div className="animate-in-page space-y-6">
      {error && <ErrorBanner message={error} onRetry={() => refetch()} />}
      <h1 className="text-2xl font-bold text-slate-800">{t("settings.title")}</h1>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
      <div className="space-y-6">
      <div className="glass rounded-2xl p-4 sm:p-6">
        <h3 className="mb-3 font-semibold text-slate-700">
          {t("settings.languageSection")}
        </h3>
        <div className="flex flex-wrap items-center gap-3">
          <Label className="text-slate-600">{t("common.language")}</Label>
          <Select
            value={locale}
            onValueChange={(v) => {
              if (v === "en" || v === "sw") setLocale(v as Locale);
            }}
          >
            <SelectTrigger className="w-full rounded-xl sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">{t("common.english")}</SelectItem>
              <SelectItem value="sw">{t("common.swahili")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="glass rounded-2xl p-4 sm:p-6">
        <h3 className="mb-2 font-semibold text-slate-700">
          {t("settings.printersTitle")}
        </h3>
        <p className="mb-4 text-sm text-slate-600">
          {t("settings.printersSystemHint")}
        </p>
        <Button
          type="button"
          className="btn-primary-gradient mb-4 rounded-xl text-white"
          onClick={runTestPrint}
        >
          {t("settings.printersScan")}
        </Button>
        <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-xs uppercase text-slate-500">
                {t("settings.printersColDestination")}
              </TableHead>
              <TableHead className="text-xs uppercase text-slate-500">
                {t("settings.printersStatus")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium text-slate-800">
                {t("settings.printersSystemRow")}
              </TableCell>
              <TableCell>
                <Badge
                  className={
                    printerConnected
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-600"
                  }
                >
                  {printerConnected
                    ? t("settings.printersReady")
                    : t("settings.printersNotReady")}
                </Badge>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {t("settings.printersAfterPrintHint")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-xl"
            onClick={() => {
              writePrinterConnected(true);
              setPrinterConnected(true);
            }}
          >
            {t("settings.printersMarkReady")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-xl text-slate-600"
            onClick={() => {
              writePrinterConnected(false);
              setPrinterConnected(false);
            }}
          >
            {t("settings.printersClear")}
          </Button>
        </div>
      </div>
      </div>

      <div className="glass min-w-0 rounded-2xl p-4 sm:p-6">
        <h3 className="mb-1 font-semibold text-slate-700">{t("settings.userProfile")}</h3>
        <p className="mb-4 text-xs text-slate-500">{t("settings.yourNameHint")}</p>
        <form onSubmit={save} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="ownerName">{t("settings.yourName")}</Label>
            <Input
              id="ownerName"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>

          <div className="border-t border-slate-200 pt-6 sm:col-span-2">
            <h3 className="font-semibold text-slate-700">{t("settings.sceneTitle")}</h3>
            <div className="mt-3 flex flex-col gap-2 text-sm text-slate-700">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={dynamicBackground}
                  onChange={(e) => setDynamicBackground(e.target.checked)}
                />
                {t("settings.sceneDynamic")}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={weatherEffects}
                  onChange={(e) => setWeatherEffects(e.target.checked)}
                />
                {t("settings.sceneWeather")}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={seasonalTheme}
                  onChange={(e) => setSeasonalTheme(e.target.checked)}
                />
                {t("settings.sceneSeason")}
              </label>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-6 sm:col-span-2">
            <h3 className="font-semibold text-slate-700">{t("settings.profile")}</h3>
          </div>
          {saveError && (
            <p className="text-sm text-red-600 sm:col-span-2" role="alert">
              {saveError}
            </p>
          )}
          <div>
            <Label htmlFor="code">{t("settings.loginId")}</Label>
            <Input
              id="code"
              readOnly
              value={profile?.uniqueCode ?? ""}
              className="mt-1 rounded-xl bg-slate-50 font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <Label>{t("settings.logo")}</Label>
            <p className="mt-1 text-xs text-slate-500">{t("settings.logoHint")}</p>
            <div className="mt-3 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                {logoDataUrl ? (
                  <img src={logoDataUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-xs text-slate-400">—</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  {t("settings.logoChoose")}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      if (!file.type.startsWith("image/") || file.size > 250 * 1024) {
                        setSaveError(t("settings.logoError"));
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => {
                        setSaveError(null);
                        setLogoDataUrl(String(reader.result ?? ""));
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                {logoDataUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-xl text-slate-600"
                    onClick={() => setLogoDataUrl("")}
                  >
                    {t("settings.logoRemove")}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
          <div>
            <Label htmlFor="name">{t("settings.businessName")}</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="address">{t("settings.address")}</Label>
            <p className="mt-1 text-xs text-slate-500">{t("settings.addressHint")}</p>
            <Input
              id="address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="poBox">{t("settings.poBox")}</Label>
            <Input
              id="poBox"
              value={poBox}
              onChange={(e) => setPoBox(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="phone">{t("settings.phone")}</Label>
            <Input
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div>
            <Label htmlFor="email">{t("settings.email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2">
            <div>
              <Label htmlFor="tin">{t("settings.tin")}</Label>
              <Input
                id="tin"
                value={tin}
                onChange={(e) => setTin(e.target.value)}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <Label htmlFor="vrn">{t("settings.vrn")}</Label>
              <Input
                id="vrn"
                value={vrn}
                onChange={(e) => setVrn(e.target.value)}
                className="mt-1 rounded-xl"
              />
            </div>
          </div>

          <div className="border-t border-slate-200 pt-6 sm:col-span-2">
            <h3 className="mb-4 font-semibold text-slate-700">
              {t("settings.posSection")}
            </h3>
            <div className="space-y-4">
              <div>
                <Label htmlFor="paper">{t("settings.receiptWidth")}</Label>
                <Input
                  id="paper"
                  type="number"
                  min={48}
                  max={80}
                  value={paperMm}
                  placeholder={t("settings.receiptWidthAuto")}
                  onChange={(e) => setPaperMm(e.target.value)}
                  className="mt-1 w-full max-w-xs rounded-xl"
                />
                <p className="mt-1 text-xs text-slate-500">{t("settings.receiptWidthHint")}</p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300"
                  checked={printAfterSale}
                  onChange={(e) => setPrintAfterSale(e.target.checked)}
                />
                {t("settings.printAfterSale")}
              </label>
              <Button
                type="button"
                variant="secondary"
                className="rounded-xl"
                onClick={runTestPrint}
              >
                {t("settings.printTest")}
              </Button>
            </div>
          </div>

          {msg && <p className="text-sm text-emerald-700 sm:col-span-2">{msg}</p>}
          <Button
            type="submit"
            disabled={saving}
            className="btn-primary-gradient w-full rounded-xl text-white sm:col-span-2 sm:w-auto"
          >
            {saving ? t("common.saving") : t("common.save")}
          </Button>
        </form>
      </div>
      </div>
    </div>
  );
}
