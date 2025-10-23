"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type Rule = {
  id: string;
  pathogenA: string;
  pathogenB: string;
  createdAt?: Date;
};

export default function PathogenRules() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [form, setForm] = useState({ pathogenA: "", pathogenB: "" });

  useEffect(() => {
    const rulesQuery = query(collection(db, "pathogen_rules"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(rulesQuery, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const payload = doc.data();
        return {
          id: doc.id,
          pathogenA: payload.pathogenA as string,
          pathogenB: payload.pathogenB as string,
          createdAt: payload.createdAt?.toDate?.(),
        } satisfies Rule;
      });
      setRules(data);
    });

    return () => unsub();
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.pathogenA.trim() || !form.pathogenB.trim()) {
      alert("Provide both pathogen names.");
      return;
    }
    if (form.pathogenA.trim().toLowerCase() === form.pathogenB.trim().toLowerCase()) {
      alert("Select two different pathogens.");
      return;
    }

    try {
      await addDoc(collection(db, "pathogen_rules"), {
        pathogenA: form.pathogenA.trim(),
        pathogenB: form.pathogenB.trim(),
        createdAt: serverTimestamp(),
      });
      await addDoc(collection(db, "audit_trail"), {
        adminName: "System",
        actionType: "Add Rule",
        target: `${form.pathogenA.trim()}-${form.pathogenB.trim()}`,
        timestamp: serverTimestamp(),
      });
      setForm({ pathogenA: "", pathogenB: "" });
    } catch (error) {
      console.error(error);
      alert("Unable to save rule.");
    }
  };

  const handleDelete = async (rule: Rule) => {
    if (!confirm(`Remove restriction for ${rule.pathogenA} + ${rule.pathogenB}?`)) return;
    try {
      await deleteDoc(doc(db, "pathogen_rules", rule.id));
      await addDoc(collection(db, "audit_trail"), {
        adminName: "System",
        actionType: "Delete Rule",
        target: `${rule.pathogenA}-${rule.pathogenB}`,
        timestamp: serverTimestamp(),
      });
    } catch (error) {
      console.error(error);
      alert("Failed to remove rule.");
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_auto]">
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="pathogenA">
            Pathogen A
          </label>
          <input
            id="pathogenA"
            value={form.pathogenA}
            onChange={(event) => setForm((prev) => ({ ...prev, pathogenA: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="pathogenB">
            Pathogen B
          </label>
          <input
            id="pathogenB"
            value={form.pathogenB}
            onChange={(event) => setForm((prev) => ({ ...prev, pathogenB: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="self-end rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          Add Rule
        </button>
      </form>

      <div className="space-y-3">
        {rules.length === 0 && <p className="text-sm text-slate-500">No restrictions configured yet.</p>}
        {rules.map((rule) => (
          <div key={rule.id} className="flex items-center justify-between rounded-md border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                {rule.pathogenA} + {rule.pathogenB}
              </p>
              {rule.createdAt && (
                <p className="text-xs text-slate-500">
                  Added {rule.createdAt.toLocaleDateString()} {rule.createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => handleDelete(rule)}
              className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
