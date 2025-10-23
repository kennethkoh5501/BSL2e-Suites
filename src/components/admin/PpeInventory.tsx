"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

const LOW_STOCK_THRESHOLD = 5;

type InventoryItem = {
  id: string;
  itemName: string;
  quantity: number;
  batchNo?: string | null;
  expiryDate?: Date | null;
  supplier?: string | null;
};

type RestockFormState = {
  id: string;
  quantity: number;
  batchNo?: string;
  expiryDate?: string;
  supplier?: string;
};

export default function PpeInventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [editing, setEditing] = useState<RestockFormState | null>(null);

  useEffect(() => {
    const inventoryQuery = query(collection(db, "ppe_inventory"), orderBy("itemName"));
    const unsub = onSnapshot(inventoryQuery, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const payload = doc.data();
        return {
          id: doc.id,
          itemName: payload.itemName as string,
          quantity: (payload.quantity as number) ?? 0,
          batchNo: (payload.batchNo as string) ?? null,
          expiryDate: payload.expiryDate?.toDate?.() ?? null,
          supplier: (payload.supplier as string) ?? null,
        } satisfies InventoryItem;
      });
      setItems(data);
    });
    return () => unsub();
  }, []);

  const openForm = (item: InventoryItem) => {
    setEditing({
      id: item.id,
      quantity: item.quantity,
      batchNo: item.batchNo ?? undefined,
      supplier: item.supplier ?? undefined,
      expiryDate: item.expiryDate ? item.expiryDate.toISOString().split("T")[0] : undefined,
    });
  };

  const handleRestock = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    try {
      await updateDoc(doc(db, "ppe_inventory", editing.id), {
        quantity: editing.quantity,
        batchNo: editing.batchNo ?? null,
        supplier: editing.supplier ?? null,
        expiryDate: editing.expiryDate ? new Date(editing.expiryDate) : null,
        lastUpdated: serverTimestamp(),
      });
      await addDoc(collection(db, "audit_trail"), {
        adminName: "System",
        actionType: "Restock PPE",
        target: editing.id,
        timestamp: serverTimestamp(),
      });
      setEditing(null);
    } catch (error) {
      console.error(error);
      alert("Failed to restock item.");
    }
  };

  const totalItems = useMemo(() => items.reduce((acc, item) => acc + item.quantity, 0), [items]);
  const lowStockItems = useMemo(
    () => items.filter((item) => item.quantity < LOW_STOCK_THRESHOLD).length,
    [items],
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="space-y-4">
        {items.map((item) => {
          const progress = Math.min(100, (item.quantity / 50) * 100);
          return (
            <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{item.itemName}</h3>
                  <p className="text-xs text-slate-500">
                    Batch {item.batchNo ?? "N/A"} · Supplier {item.supplier ?? "N/A"}
                  </p>
                  {item.expiryDate && (
                    <p className="text-xs text-slate-500">
                      Expires {item.expiryDate.toLocaleDateString()}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openForm(item)}
                  className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Restock
                </button>
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Quantity: {item.quantity}</span>
                  {item.quantity < LOW_STOCK_THRESHOLD && <span className="font-semibold text-amber-600">Low stock</span>}
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      item.quantity < LOW_STOCK_THRESHOLD ? "bg-amber-500" : "bg-slate-900"
                    }`}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
        {items.length === 0 && <p className="text-sm text-slate-500">No PPE items configured yet.</p>}
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">Inventory Health</h3>
          <p className="mt-2 text-slate-600">{totalItems} total units across {items.length} items.</p>
          <p className="mt-1 text-slate-600">{lowStockItems} items below threshold.</p>
        </div>

        {editing && (
          <form onSubmit={handleRestock} className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900">Restock {items.find((item) => item.id === editing.id)?.itemName}</h3>
            <div className="grid gap-2">
              <label className="text-xs font-medium text-slate-600" htmlFor="restock-quantity">
                Quantity
              </label>
              <input
                id="restock-quantity"
                type="number"
                min={0}
                value={editing.quantity}
                onChange={(event) =>
                  setEditing((prev) => (prev ? { ...prev, quantity: Number(event.target.value) } : prev))
                }
                className="rounded-md border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-medium text-slate-600" htmlFor="restock-batch">
                Batch / Lot No.
              </label>
              <input
                id="restock-batch"
                value={editing.batchNo ?? ""}
                onChange={(event) =>
                  setEditing((prev) => (prev ? { ...prev, batchNo: event.target.value } : prev))
                }
                className="rounded-md border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-medium text-slate-600" htmlFor="restock-expiry">
                Expiry Date
              </label>
              <input
                id="restock-expiry"
                type="date"
                value={editing.expiryDate ?? ""}
                onChange={(event) =>
                  setEditing((prev) => (prev ? { ...prev, expiryDate: event.target.value } : prev))
                }
                className="rounded-md border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid gap-2">
              <label className="text-xs font-medium text-slate-600" htmlFor="restock-supplier">
                Supplier
              </label>
              <input
                id="restock-supplier"
                value={editing.supplier ?? ""}
                onChange={(event) =>
                  setEditing((prev) => (prev ? { ...prev, supplier: event.target.value } : prev))
                }
                className="rounded-md border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 rounded-md bg-slate-900 px-4 py-2 font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 rounded-md border border-slate-200 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}
