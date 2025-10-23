"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTimestamp } from "@/utils/formatTimestamp";

type PpeItem = {
  id: string;
  itemName: string;
  quantity: number;
  batchNo?: string | null;
  expiryDate?: Date | null;
  supplier?: string | null;
};

type PpeLog = {
  id: string;
  userName: string;
  itemName: string;
  quantity: number;
  lab: string;
  timestamp?: Date;
};

const LOW_STOCK_THRESHOLD = 5;

export default function PpeForm() {
  const [form, setForm] = useState({ userName: "", lab: "", itemId: "", quantity: 1 });
  const [items, setItems] = useState<PpeItem[]>([]);
  const [logs, setLogs] = useState<PpeLog[]>([]);
  const [alertItem, setAlertItem] = useState<string | null>(null);
  const [activeSessions, setActiveSessions] = useState<Record<string, string>>({});

  useEffect(() => {
    const inventoryQuery = query(collection(db, "ppe_inventory"), orderBy("itemName"));
    const unsubInventory = onSnapshot(inventoryQuery, (snapshot) => {
      const list = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          itemName: data.itemName as string,
          quantity: (data.quantity as number) ?? 0,
          batchNo: (data.batchNo as string) ?? null,
          expiryDate: data.expiryDate?.toDate?.() ?? null,
          supplier: (data.supplier as string) ?? null,
        } satisfies PpeItem;
      });
      setItems(list);
    });

    const logsQuery = query(collection(db, "ppe_logs"), orderBy("timestamp", "desc"), limit(10));
    const unsubLogs = onSnapshot(logsQuery, (snapshot) => {
      const recent = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          userName: data.userName as string,
          itemName: data.itemName as string,
          lab: data.lab as string,
          quantity: data.quantity as number,
          timestamp: data.timestamp?.toDate?.(),
        } satisfies PpeLog;
      });
      setLogs(recent);
    });

    const sessionsQuery = query(collection(db, "sessions"), where("clockOut", "==", null));
    const unsubSessions = onSnapshot(sessionsQuery, (snapshot) => {
      const map: Record<string, string> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.userName) {
          map[String(data.userName).toLowerCase()] = docSnap.id;
        }
      });
      setActiveSessions(map);
    });

    return () => {
      unsubInventory();
      unsubLogs();
      unsubSessions();
    };
  }, []);

  const selectedItem = useMemo(() => items.find((item) => item.id === form.itemId), [form.itemId, items]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedItem) {
      alert("Select a PPE item.");
      return;
    }
    if (!form.userName.trim() || !form.lab.trim()) {
      alert("Provide the user name and lab.");
      return;
    }

    const quantity = Math.floor(Number(form.quantity));
    if (!Number.isFinite(quantity) || quantity <= 0) {
      alert("Quantity must be greater than 0.");
      return;
    }

    const sessionId = activeSessions[form.userName.trim().toLowerCase()];
    const inventoryRef = doc(db, "ppe_inventory", selectedItem.id);
    const logRef = doc(collection(db, "ppe_logs"));
    let remainingQuantity = selectedItem.quantity;
    let loggedItemName = selectedItem.itemName;

    try {
      await runTransaction(db, async (transaction) => {
        const inventorySnapshot = await transaction.get(inventoryRef);
        if (!inventorySnapshot.exists()) {
          throw new Error("PPE item no longer exists.");
        }

        const data = inventorySnapshot.data();
        const currentQuantity = (data.quantity as number) ?? 0;
        loggedItemName = (data.itemName as string) ?? selectedItem.itemName;

        if (quantity > currentQuantity) {
          throw new Error(`INSUFFICIENT_STOCK:${currentQuantity}`);
        }

        remainingQuantity = currentQuantity - quantity;

        transaction.update(inventoryRef, {
          quantity: remainingQuantity,
          lastUpdated: serverTimestamp(),
        });

        transaction.set(logRef, {
          userName: form.userName,
          lab: form.lab,
          itemName: loggedItemName,
          quantity,
          timestamp: serverTimestamp(),
          sessionRef: sessionId ? doc(db, "sessions", sessionId) : null,
        });
      });

      setAlertItem(remainingQuantity < LOW_STOCK_THRESHOLD ? loggedItemName : null);
      setForm({ userName: "", lab: "", itemId: "", quantity: 1 });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.startsWith("INSUFFICIENT_STOCK")) {
          const [, available] = error.message.split(":");
          alert(`Only ${available} units of ${loggedItemName} are available.`);
          return;
        }
        if (error.message === "PPE item no longer exists.") {
          alert("Selected PPE item is no longer available. Please refresh and try again.");
          return;
        }
      }
      console.error(error);
      alert("Unable to log PPE usage. Please retry.");
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">PPE Withdrawal</h2>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="userName">
            User Name
          </label>
          <input
            id="userName"
            value={form.userName}
            onChange={(event) => setForm((prev) => ({ ...prev, userName: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="lab">
            Lab
          </label>
          <input
            id="lab"
            value={form.lab}
            onChange={(event) => setForm((prev) => ({ ...prev, lab: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="itemId">
            PPE Item
          </label>
          <select
            id="itemId"
            value={form.itemId}
            onChange={(event) => setForm((prev) => ({ ...prev, itemId: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          >
            <option value="">Select item</option>
            {items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.itemName} (Stock: {item.quantity})
              </option>
            ))}
          </select>
          {selectedItem && selectedItem.quantity < LOW_STOCK_THRESHOLD && (
            <p className="text-xs font-semibold text-amber-600">
              Low stock alert: only {selectedItem.quantity} remaining.
            </p>
          )}
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="quantity">
            Quantity
          </label>
          <input
            id="quantity"
            type="number"
            min={1}
            value={form.quantity}
            onChange={(event) => setForm((prev) => ({ ...prev, quantity: Number(event.target.value) }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          Log Usage
        </button>
        {alertItem && (
          <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-700">
            {alertItem} stock is below {LOW_STOCK_THRESHOLD}. Consider submitting a restock request.
          </div>
        )}
      </form>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent PPE Usage</h2>
          <span className="text-sm text-slate-500">Last 10 entries</span>
        </header>
        <div className="space-y-3">
          {logs.length === 0 && <p className="text-sm text-slate-500">No PPE usage logged yet.</p>}
          {logs.map((log) => (
            <div key={log.id} className="rounded-md border border-slate-200 p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-900">{log.userName}</p>
              <p className="mt-1 text-xs text-slate-500">
                {log.quantity} × {log.itemName} ({log.lab})
              </p>
              <p className="mt-1 text-xs text-slate-400">{formatTimestamp(log.timestamp)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
