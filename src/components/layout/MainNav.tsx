"use client";

import Link from "next/link";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/clock-in", label: "Clock In" },
  { href: "/bsl2e-log", label: "BSL2e Log" },
  { href: "/ppe-log", label: "PPE Log" },
  { href: "/admin", label: "Admin" },
];

export default function MainNav({ activePath }: { activePath: string | null }) {
  return (
    <nav className="hidden items-center gap-2 text-sm font-medium text-slate-600 md:flex">
      {navItems.map((item) => {
        const active = activePath?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`rounded-md px-3 py-1 transition ${
              active
                ? "bg-slate-900 text-white shadow-sm"
                : "hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
