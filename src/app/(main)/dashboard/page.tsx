"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import Link from "next/link";
import { db } from "@/lib/firebase";

export default function DashboardPage() {
  const [activeSessions, setActiveSessions] = useState(0);
  const [lowStock, setLowStock] = useState(0);

  useEffect(() => {
    const sessionQuery = query(collection(db, "sessions"), where("clockOut", "==", null));
    const unsubSessions = onSnapshot(sessionQuery, (snapshot) => setActiveSessions(snapshot.size));

    const inventoryQuery = query(collection(db, "ppe_inventory"));
    const unsubInventory = onSnapshot(inventoryQuery, (snapshot) => {
      const low = snapshot.docs.filter((doc) => ((doc.data().quantity as number) ?? 0) < 5).length;
      setLowStock(low);
    });

    return () => {
      unsubSessions();
      unsubInventory();
    };
  }, []);

  const cards = [
    {
      title: "Active Sessions",
      value: activeSessions,
      description: "Users currently clocked into BSL2e suites.",
      href: "/clock-in",
    },
    {
      title: "Low Stock Items",
      value: lowStock,
      description: "PPE inventory items below threshold.",
      href: "/ppe-log",
    },
    {
      title: "BSL2e Activity Log",
      value: "View",
      description: "Log ongoing experiments and pathogen usage.",
      href: "/bsl2e-log",
    },
    {
      title: "Admin Console",
      value: "Open",
      description: "Manage safety rules, inventory, and exports.",
      href: "/admin",
    },
  ];

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-semibold text-slate-900">LabWatch Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time overview of suite usage, inventory health, and quick links to key workflows.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="block rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-md"
          >
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{card.title}</p>
            <p className="mt-4 text-2xl font-semibold text-slate-900">{card.value}</p>
            <p className="mt-2 text-sm text-slate-600">{card.description}</p>
          </Link>
        ))}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Quick Actions</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Clock In", href: "/clock-in" },
            { label: "BSL2e Log", href: "/bsl2e-log" },
            { label: "PPE Log", href: "/ppe-log" },
            { label: "Admin Console", href: "/admin" },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="rounded-md border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              {action.label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
