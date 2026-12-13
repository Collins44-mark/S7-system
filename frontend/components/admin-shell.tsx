"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Menu, Shield, X } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { Button } from "@/components/ui/button";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const clear = useAuthStore((s) => s.clear);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            aria-expanded={sidebarOpen}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Super Admin</p>
            <p className="font-semibold text-slate-900">S7 Control</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          onClick={() => {
            clear();
            router.replace("/login");
          }}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </Button>
      </header>

      <div className="flex min-h-[calc(100vh-65px)]">
        {sidebarOpen && (
          <>
            <button
              type="button"
              aria-label="Close sidebar"
              className="fixed inset-0 z-10 bg-slate-900/20 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="fixed inset-y-[65px] left-0 z-20 w-64 border-r border-slate-200 bg-white p-4 shadow-xl lg:static lg:shadow-none">
              <div className="mb-5 flex items-center justify-between lg:hidden">
                <span className="text-sm font-semibold text-slate-700">Navigation</span>
                <Button type="button" variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <nav className="space-y-1">
                <Link
                  href="/admin/dashboard"
                  onClick={() => setSidebarOpen(false)}
                  className={
                    pathname === "/admin/dashboard"
                      ? "flex items-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700"
                      : "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </nav>
            </aside>
          </>
        )}
        <main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}
