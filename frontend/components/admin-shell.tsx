"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, LayoutDashboard, LogOut, Menu, Shield, UserRound, X } from "lucide-react";
import { useAuthStore } from "@/lib/auth-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const nav = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/business-profile", label: "Business profile", icon: UserRound },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50 text-slate-900">
      {drawerOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[2px]"
          aria-label="Close sidebar"
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside
        className={cn(
          "glass fixed top-3 bottom-3 left-3 z-50 flex w-[min(18rem,calc(100vw-1.5rem))] flex-col overflow-hidden",
          "rounded-[1.75rem] border border-white/80 shadow-[0_8px_40px_rgba(59,130,246,0.18)] ring-1 ring-white/60",
          "transition-transform duration-300 ease-out",
          drawerOpen ? "translate-x-0" : "-translate-x-[calc(100%+1.5rem)] pointer-events-none",
        )}
        aria-hidden={!drawerOpen}
      >
        <div className="flex items-center justify-between gap-2 px-5 pt-6 pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-md shadow-blue-500/25">
              <Shield className="h-4 w-4 text-white" />
            </div>
            <span className="truncate text-sm font-bold text-slate-800">S7 Control</span>
          </div>
          <Button variant="ghost" size="icon-sm" className="h-9 w-9 shrink-0 rounded-xl text-slate-500 hover:bg-slate-100" onClick={() => setDrawerOpen(false)} aria-label="Close sidebar">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 py-3">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "sidebar-item flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all",
                  active ? "bg-gradient-to-r from-blue-500/15 to-indigo-500/10 text-blue-700 shadow-sm" : "text-slate-600 hover:bg-blue-500/8 hover:text-blue-700",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mx-3 mb-4 mt-auto space-y-3 rounded-2xl border border-white/80 bg-white/50 p-4 shadow-inner">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400 to-indigo-500 text-white shadow-md">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800">Super admin</p>
              <p className="text-xs text-slate-500">Business control</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full justify-start gap-2 rounded-xl border-slate-200/80 bg-white/60 text-slate-700 hover:bg-red-50 hover:text-red-700" onClick={() => { clear(); router.replace("/login"); }}>
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
      </aside>

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="glass relative z-20 flex shrink-0 items-center justify-between border-b border-white/60 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon-sm" className="h-10 w-10 rounded-2xl border border-slate-200/80 bg-white/70 text-slate-700 shadow-sm hover:bg-blue-500/10 hover:text-blue-700" onClick={() => setDrawerOpen(true)} aria-label="Open sidebar" aria-expanded={drawerOpen}>
              <Menu className="h-5 w-5" strokeWidth={2.25} />
            </Button>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Super Admin</p>
              <p className="font-semibold text-slate-900">S7 Control</p>
            </div>
          </div>
        </header>
        <main className="relative z-10 flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
