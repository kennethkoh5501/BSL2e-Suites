"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type FormEvent,
} from "react";
import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTimestamp } from "@/utils/formatTimestamp";

type Session = {
  id: string;
  userName: string;
  lab: string;
  purpose: string;
  signatureUrl: string;
  clockIn?: Date;
  clockOut?: Date | null;
};

export default function ClockInForm() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [form, setForm] = useState({
    userName: "",
    lab: "",
    purpose: "",
  });
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query(collection(db, "sessions"), where("clockOut", "==", null), limit(50));

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          userName: data.userName as string,
          lab: data.lab as string,
          purpose: data.purpose as string,
          signatureUrl: data.signatureUrl as string,
          clockIn: data.clockIn?.toDate?.() ?? undefined,
          clockOut: data.clockOut?.toDate?.() ?? null,
        } satisfies Session;
      });
      data.sort((a, b) => {
        const aTime = a.clockIn?.getTime() ?? 0;
        const bTime = b.clockIn?.getTime() ?? 0;
        return bTime - aTime;
      });
      setSessions(data);
    });

    return () => unsub();
  }, []);

  const resetCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  useEffect(() => {
    resetCanvas();
  }, [resetCanvas]);

  const canvasEvents = useMemo(
    () => ({
      onPointerDown: (event: ReactPointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(event.nativeEvent.offsetX, event.nativeEvent.offsetY);
        setDrawing(true);
      },
      onPointerMove: (event: ReactPointerEvent<HTMLCanvasElement>) => {
        if (!drawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.lineTo(event.nativeEvent.offsetX, event.nativeEvent.offsetY);
        ctx.stroke();
      },
      onPointerUp: () => setDrawing(false),
      onPointerLeave: () => setDrawing(false),
    }),
    [drawing],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const signatureUrl = canvas.toDataURL();
    if (!form.userName.trim() || !form.lab.trim() || !form.purpose.trim()) {
      alert("Please complete all fields.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "sessions"), {
        ...form,
        signatureUrl,
        clockIn: serverTimestamp(),
        clockOut: null,
      });
      setForm({ userName: "", lab: "", purpose: "" });
      resetCanvas();
    } catch (error) {
      console.error(error);
      alert("Unable to record session. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClockOut = async (sessionId: string) => {
    try {
      await updateDoc(doc(db, "sessions", sessionId), {
        clockOut: serverTimestamp(),
      });
    } catch (error) {
      console.error(error);
      alert("Failed to clock out. Please retry.");
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Clock In</h2>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="userName">
            Full Name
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
            Lab / Suite
          </label>
          <input
            id="lab"
            value={form.lab}
            onChange={(event) => setForm((prev) => ({ ...prev, lab: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="purpose">
            Purpose of Visit
          </label>
          <textarea
            id="purpose"
            value={form.purpose}
            onChange={(event) => setForm((prev) => ({ ...prev, purpose: event.target.value }))}
            className="min-h-[80px] rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-medium text-slate-700">Digital Signature</span>
          <canvas
            ref={canvasRef}
            width={400}
            height={160}
            className="w-full rounded-md border border-dashed border-slate-300 bg-white"
            {...canvasEvents}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetCanvas}
              className="text-xs font-medium text-slate-500 underline"
            >
              Clear signature
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60"
        >
          {loading ? "Recording..." : "Clock In"}
        </button>
      </form>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Active Sessions</h2>
          <span className="text-sm text-slate-500">{sessions.length} active</span>
        </header>
        <div className="space-y-3">
          {sessions.length === 0 && (
            <p className="text-sm text-slate-500">No active sessions at the moment.</p>
          )}
          {sessions.map((session) => (
            <div key={session.id} className="rounded-md border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{session.userName}</p>
                  <p className="text-xs text-slate-500">{session.lab}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleClockOut(session.id)}
                  className="rounded-md border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Clock Out
                </button>
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Clocked in {formatTimestamp(session.clockIn ?? null)}
              </p>
              <p className="mt-1 text-xs text-slate-500">Purpose: {session.purpose}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
