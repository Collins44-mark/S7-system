"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/api-error";
import { useAsyncData } from "@/hooks/use-async-data";
import { ErrorBanner } from "@/components/error-banner";
import { PageLoading } from "@/components/page-loading";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus } from "lucide-react";

type BusinessRow = {
  id: string;
  name: string;
  uniqueCode: string;
  isActive: boolean;
  subscriptionExpiresAt: string | null;
  createdAt: string;
};

type SubscriptionChoice = "1" | "3" | "12" | "custom";

function subscriptionPayload(choice: SubscriptionChoice, customDate: string) {
  if (choice === "custom") {
    if (!customDate) return null;
    return { subscriptionExpiresAt: new Date(`${customDate}T23:59:59`).toISOString() };
  }
  return { subscriptionMonths: Number(choice) };
}

function subscriptionStatus(row: BusinessRow) {
  if (!row.isActive) return { label: "Inactive", className: "bg-slate-100 text-slate-600" };
  if (row.subscriptionExpiresAt && new Date(row.subscriptionExpiresAt).getTime() <= Date.now()) {
    return { label: "Expired", className: "bg-rose-50 text-rose-700" };
  }
  return { label: "Active", className: "bg-emerald-50 text-emerald-700" };
}

export default function AdminDashboardPage() {
  const [businessName, setBusinessName] = useState("");
  const [password, setPassword] = useState("");
  const [newSubscription, setNewSubscription] = useState<SubscriptionChoice>("1");
  const [newCustomDate, setNewCustomDate] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [subscriptionChoices, setSubscriptionChoices] = useState<Record<string, SubscriptionChoice>>({});
  const [customDates, setCustomDates] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const { data } = await api.get<BusinessRow[]>("/admin/businesses");
    return data;
  }, []);

  const { data: businesses, error, loading, refetch } = useAsyncData(load, []);

  async function createBusiness(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    const subscription = subscriptionPayload(newSubscription, newCustomDate);
    if (!subscription) {
      setCreateError("Choose a custom subscription end date.");
      return;
    }
    setCreating(true);
    try {
      await api.post("/admin/businesses", { name: businessName.trim(), password, ...subscription });
      setBusinessName("");
      setPassword("");
      setNewSubscription("1");
      setNewCustomDate("");
      setCreateOpen(false);
      await refetch();
    } catch (err: unknown) {
      setCreateError(getApiErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function deactivate(row: BusinessRow) {
    setActionError(null);
    setUpdatingId(row.id);
    try {
      await api.patch(`/admin/businesses/${row.id}`, { isActive: false });
      await refetch();
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  }

  async function activateWithSubscription(row: BusinessRow) {
    setActionError(null);
    const choice = subscriptionChoices[row.id] ?? "1";
    const subscription = subscriptionPayload(choice, customDates[row.id] ?? "");
    if (!subscription) {
      setActionError(`Choose a custom end date for ${row.name}.`);
      return;
    }
    setUpdatingId(row.id);
    try {
      await api.patch(`/admin/businesses/${row.id}`, subscription);
      await refetch();
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Businesses</h1>
          <p className="mt-1 text-sm text-slate-500">Manage access and subscriptions for every business.</p>
        </div>
        <Button type="button" size="icon" className="h-11 w-11 rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700" onClick={() => { setCreateError(null); setCreateOpen(true); }} aria-label="Add business">
          <Plus className="h-5 w-5" />
        </Button>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-slate-900">Create business</DialogTitle>
            <DialogDescription>Set up the business login and its first subscription.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createBusiness} className="mt-2 space-y-4">
          {createError && <p className="w-full text-sm text-rose-600" role="alert">{createError}</p>}
          <div className="space-y-2">
            <Label htmlFor="bizName" className="text-slate-700">Business name</Label>
            <Input id="bizName" required value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="border-slate-300 bg-white text-slate-900" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bizPass" className="text-slate-700">Initial password</Label>
            <Input id="bizPass" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="border-slate-300 bg-white text-slate-900" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newSubscription" className="text-slate-700">Subscription</Label>
            <select id="newSubscription" value={newSubscription} onChange={(e) => setNewSubscription(e.target.value as SubscriptionChoice)} className="flex h-9 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200">
              <option value="1">1 month</option>
              <option value="3">3 months</option>
              <option value="12">1 year</option>
              <option value="custom">Custom end date</option>
            </select>
          </div>
          {newSubscription === "custom" && (
            <div className="space-y-2">
              <Label htmlFor="newCustomDate" className="text-slate-700">Ends on</Label>
              <Input id="newCustomDate" type="date" required value={newCustomDate} onChange={(e) => setNewCustomDate(e.target.value)} className="border-slate-300 bg-white text-slate-900" />
            </div>
          )}
          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={creating} className="bg-indigo-600 text-white hover:bg-indigo-700">{creating ? "Creating…" : "Create business"}</Button>
          </div>
          </form>
        </DialogContent>
      </Dialog>

      <section>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">All businesses</h2>
          <p className="mt-1 text-sm text-slate-500">Add time from the current subscription end date, or activate an account with a new plan.</p>
        </div>
        {actionError && <ErrorBanner message={actionError} onRetry={() => setActionError(null)} />}
        {error && <ErrorBanner message={error} onRetry={() => refetch()} />}
        {loading && !businesses?.length && <PageLoading label="Loading businesses…" />}
        {!loading && businesses && businesses.length === 0 && <EmptyState title="No businesses yet" description="Create a business above to get started." />}
        {businesses && businesses.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-[960px] w-full text-left text-sm text-slate-700">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Code</th><th className="px-4 py-3 font-medium">Name</th><th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Subscription ends</th><th className="px-4 py-3 font-medium">Created</th><th className="px-4 py-3 font-medium">Subscription</th><th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {businesses.map((b) => {
                  const status = subscriptionStatus(b);
                  const choice = subscriptionChoices[b.id] ?? "1";
                  const busy = updatingId === b.id;
                  return (
                    <tr key={b.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-4 py-3 font-mono text-indigo-700">{b.uniqueCode}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">{b.name}</td>
                      <td className="px-4 py-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${status.className}`}>{status.label}</span></td>
                      <td className="px-4 py-3 text-slate-600">{b.subscriptionExpiresAt ? new Date(b.subscriptionExpiresAt).toLocaleDateString() : "No expiry set"}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(b.createdAt).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <div className="flex min-w-[260px] items-center gap-2">
                          <select aria-label={`Subscription duration for ${b.name}`} value={choice} disabled={busy} onChange={(e) => setSubscriptionChoices((current) => ({ ...current, [b.id]: e.target.value as SubscriptionChoice }))} className="h-8 rounded-md border border-slate-300 bg-white px-2 text-xs text-slate-700 outline-none focus:border-indigo-500">
                            <option value="1">1 month</option><option value="3">3 months</option><option value="12">1 year</option><option value="custom">Custom date</option>
                          </select>
                          {choice === "custom" && <Input type="date" aria-label={`Custom subscription end date for ${b.name}`} value={customDates[b.id] ?? ""} disabled={busy} onChange={(e) => setCustomDates((current) => ({ ...current, [b.id]: e.target.value }))} className="h-8 border-slate-300 bg-white text-xs text-slate-900" />}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <Button type="button" size="sm" disabled={busy} className="bg-indigo-600 text-white hover:bg-indigo-700" onClick={() => activateWithSubscription(b)}>{busy ? "Saving…" : b.isActive ? "Extend" : "Activate"}</Button>
                          {b.isActive && <Button type="button" variant="outline" size="sm" disabled={busy} className="border-slate-300 text-slate-700 hover:bg-slate-100" onClick={() => deactivate(b)}>Deactivate</Button>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
