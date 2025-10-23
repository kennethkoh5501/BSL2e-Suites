"use client";

import { useState } from "react";
import PathogenRules from "@/components/admin/PathogenRules";
import PpeInventory from "@/components/admin/PpeInventory";
import UserLogs from "@/components/admin/UserLogs";
import DataExport from "@/components/admin/DataExport";

const tabs = [
  { id: "rules", label: "Pathogen Rules" },
  { id: "inventory", label: "PPE Inventory" },
  { id: "logs", label: "User Logs" },
  { id: "export", label: "Data Export" },
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<string>(tabs[0]?.id ?? "rules");

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-900">Admin Control Center</h1>
        <p className="text-sm text-slate-600">
          Manage biosafety rules, PPE inventory, session telemetry, and data exports from one streamlined console.
        </p>
      </header>
      <nav className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-md border px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                : "border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <section>
        {activeTab === "rules" && <PathogenRules />}
        {activeTab === "inventory" && <PpeInventory />}
        {activeTab === "logs" && <UserLogs />}
        {activeTab === "export" && <DataExport />}
      </section>
    </div>
  );
}
