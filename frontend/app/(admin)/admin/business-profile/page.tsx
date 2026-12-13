"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, MapPin, Phone, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAsyncData } from "@/hooks/use-async-data";
import { ErrorBanner } from "@/components/error-banner";
import { EmptyState } from "@/components/empty-state";
import { PageLoading } from "@/components/page-loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type BusinessProfile = {
  id: string;
  name: string;
  uniqueCode: string;
  ownerName: string | null;
  phone: string | null;
  address: string | null;
};

export default function BusinessProfilePage() {
  const [selectedId, setSelectedId] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get<BusinessProfile[]>("/admin/businesses");
    return data;
  }, []);
  const { data: businesses, error, loading, refetch } = useAsyncData(load, []);
  const selected = businesses?.find((business) => business.id === selectedId);

  function chooseBusiness(id: string) {
    const business = businesses?.find((item) => item.id === id);
    setSelectedId(id);
    setOwnerName(business?.ownerName ?? "");
    setPhone(business?.phone ?? "");
    setAddress(business?.address ?? "");
    setSaveError(null);
    setSaved(false);
  }

  useEffect(() => {
    if (businesses?.length && !businesses.some((business) => business.id === selectedId)) {
      chooseBusiness(businesses[0].id);
    }
  // The list is the source of the initial selection only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [businesses, selectedId]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setSaveError(null);
    setSaved(false);
    try {
      await api.patch(`/admin/businesses/${selected.id}`, {
        ownerName,
        phone,
        address,
      });
      await refetch();
      setSaved(true);
    } catch (err: unknown) {
      setSaveError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Business profile</h1>
        <p className="mt-1 text-sm text-slate-500">Keep owner contact details as a private super-admin reference.</p>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => refetch()} />}
      {loading && !businesses?.length && <PageLoading label="Loading businesses…" />}
      {!loading && businesses?.length === 0 && <EmptyState title="No businesses yet" description="Create a business from the dashboard before adding its profile." />}

      {businesses && businesses.length > 0 && (
        <section className="rounded-[1.75rem] border border-white/80 bg-white/80 p-5 shadow-[0_8px_32px_rgba(59,130,246,0.12)] backdrop-blur sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-slate-900">Business owner details</p>
              <p className="text-sm text-slate-500">Visible only to the super admin.</p>
            </div>
          </div>

          <div className="mb-6 space-y-2">
            <Label htmlFor="business" className="text-slate-700">Business</Label>
            <select id="business" value={selectedId} onChange={(e) => chooseBusiness(e.target.value)} className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
              {businesses.map((business) => <option key={business.id} value={business.id}>{business.name} ({business.uniqueCode})</option>)}
            </select>
          </div>

          {selected && (
            <form onSubmit={saveProfile} className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="ownerName" className="flex items-center gap-2 text-slate-700"><UserRound className="h-4 w-4 text-blue-600" /> Owner name</Label>
                  <Input id="ownerName" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Owner's full name" className="rounded-xl border-slate-200 bg-white text-slate-900" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2 text-slate-700"><Phone className="h-4 w-4 text-blue-600" /> Mobile number</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g. +255 700 000 000" className="rounded-xl border-slate-200 bg-white text-slate-900" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address" className="flex items-center gap-2 text-slate-700"><MapPin className="h-4 w-4 text-blue-600" /> Location</Label>
                <Input id="address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Town, street, or business location" className="rounded-xl border-slate-200 bg-white text-slate-900" />
              </div>
              {saveError && <p className="text-sm text-rose-600" role="alert">{saveError}</p>}
              {saved && <p className="text-sm text-emerald-700" role="status">Business profile saved.</p>}
              <div className="flex justify-end pt-1">
                <Button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 text-white hover:bg-indigo-700">{saving ? "Saving…" : "Save profile"}</Button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}
