"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import UserGuideModal from "@/components/modals/UserGuideModal";
import MainNav from "@/components/layout/MainNav";

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/dashboard" className="text-xl font-semibold text-slate-900">
          LabWatch
        </Link>
        <div className="flex items-center gap-4">
          <MainNav activePath={pathname} />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md border border-slate-200 px-3 py-1 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            User Guide
          </button>
        </div>
      </div>
      <UserGuideModal open={open} onOpenChange={setOpen} />
    </header>
  );
}
