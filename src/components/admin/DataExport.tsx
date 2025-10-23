"use client";

import { useState } from "react";
import { collection, getDocs, orderBy, query, Timestamp, where, type QueryConstraint } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { exportToCSV } from "@/utils/exportToCSV";

const exportOptions = [
  { id: "sessions", label: "Sessions" },
  { id: "bsl2e_logs", label: "BSL2e Logs" },
  { id: "ppe_logs", label: "PPE Logs" },
  { id: "ppe_inventory", label: "PPE Inventory" },
];

type Filters = {
  from: string;
  to: string;
  user: string;
  room: string;
};

export default function DataExport() {
  const [selected, setSelected] = useState<string[]>(["sessions", "bsl2e_logs", "ppe_logs"]);
  const [filters, setFilters] = useState<Filters>({ from: "", to: "", user: "", room: "" });
  const [exporting, setExporting] = useState(false);

  const toggleOption = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const buildQuery = (collectionName: string) => {
    const dateField = collectionName === "sessions" ? "clockIn" : "timestamp";
    const baseCollection = collection(db, collectionName);
    let base = query(baseCollection, orderBy(dateField, "desc"));
    const constraints: QueryConstraint[] = [];

    if (filters.from) {
      constraints.push(where(dateField, ">=", Timestamp.fromDate(new Date(filters.from))));
    }
    if (filters.to) {
      constraints.push(where(dateField, "<=", Timestamp.fromDate(new Date(filters.to))));
    }
    if (filters.user) {
      const userField = collectionName === "ppe_inventory" ? "supplier" : "userName";
      constraints.push(where(userField, "==", filters.user));
    }
    if (filters.room && collectionName !== "ppe_inventory") {
      constraints.push(where("lab", "==", filters.room));
    }

    if (constraints.length) {
      base = query(baseCollection, orderBy(dateField, "desc"), ...constraints);
    }

    return base;
  };

  const handleExport = async () => {
    if (selected.length === 0) {
      alert("Select at least one dataset to export.");
      return;
    }
    setExporting(true);
    try {
      for (const collectionName of selected) {
        let exportQuery;
        if (collectionName === "ppe_inventory") {
          const constraints: QueryConstraint[] = [orderBy("itemName")];
          if (filters.user) {
            constraints.push(where("supplier", "==", filters.user));
          }
          exportQuery = query(collection(db, collectionName), ...constraints);
        } else {
          exportQuery = buildQuery(collectionName);
        }
        const snapshot = await getDocs(exportQuery);
        const rows = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        exportToCSV(`${collectionName}-${new Date().toISOString().slice(0, 10)}.csv`, rows as Record<string, unknown>[]);
      }
    } catch (error) {
      console.error(error);
      alert("Export failed. Check console for details.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">Data Export</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-800">Datasets</h4>
          {exportOptions.map((option) => (
            <label key={option.id} className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={selected.includes(option.id)}
                onChange={() => toggleOption(option.id)}
                className="h-4 w-4 rounded border-slate-300 text-slate-900"
              />
              {option.label}
            </label>
          ))}
        </div>
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-slate-800">Filters</h4>
          <div className="grid gap-2">
            <label className="text-xs font-medium text-slate-600" htmlFor="filter-from">
              From
            </label>
            <input
              id="filter-from"
              type="date"
              value={filters.from}
              onChange={(event) => setFilters((prev) => ({ ...prev, from: event.target.value }))}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-medium text-slate-600" htmlFor="filter-to">
              To
            </label>
            <input
              id="filter-to"
              type="date"
              value={filters.to}
              onChange={(event) => setFilters((prev) => ({ ...prev, to: event.target.value }))}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-medium text-slate-600" htmlFor="filter-user">
              User
            </label>
            <input
              id="filter-user"
              value={filters.user}
              onChange={(event) => setFilters((prev) => ({ ...prev, user: event.target.value }))}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-medium text-slate-600" htmlFor="filter-room">
              Room / Lab
            </label>
            <input
              id="filter-room"
              value={filters.room}
              onChange={(event) => setFilters((prev) => ({ ...prev, room: event.target.value }))}
              className="rounded-md border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setFilters({ from: "", to: "", user: "", room: "" })}
          className="rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          Clear Filters
        </button>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:opacity-60"
        >
          {exporting ? "Exporting..." : "Export Selected"}
        </button>
      </div>
    </div>
  );
}
