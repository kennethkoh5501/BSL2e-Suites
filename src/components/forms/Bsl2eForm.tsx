"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  addDoc,
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTimestamp } from "@/utils/formatTimestamp";

type SessionOption = {
  id: string;
  userName: string;
};

type Bsl2eLog = {
  id: string;
  userName: string;
  activity: string;
  pathogens: string[];
  timestamp?: Date;
};

export default function Bsl2eForm() {
  const [sessions, setSessions] = useState<SessionOption[]>([]);
  const [form, setForm] = useState({ sessionId: "", activity: "", pathogens: "" });
  const [rules, setRules] = useState<string[][]>([]);
  const [logs, setLogs] = useState<Bsl2eLog[]>([]);

  useEffect(() => {
    const sessionQuery = query(collection(db, "sessions"), where("clockOut", "==", null));
    const unsubSessions = onSnapshot(sessionQuery, (snapshot) => {
      const active = snapshot.docs
        .map((doc) => ({ id: doc.id, ...(doc.data() as Record<string, unknown>) }))
        .filter((session) => session.clockOut == null)
        .map((session) => ({ id: session.id, userName: session.userName as string }));
      setSessions(active);
    });

    const ruleQuery = query(collection(db, "pathogen_rules"));
    const unsubRules = onSnapshot(ruleQuery, (snapshot) => {
      const parsed = snapshot.docs.map((doc) => {
        const data = doc.data();
        return [data.pathogenA as string, data.pathogenB as string];
      });
      setRules(parsed);
    });

    const logsQuery = query(collection(db, "bsl2e_logs"), orderBy("timestamp", "desc"), limit(10));
    const unsubLogs = onSnapshot(logsQuery, (snapshot) => {
      const recent = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
          id: doc.id,
          userName: data.userName as string,
          activity: data.activity as string,
          pathogens: (data.pathogens as string[]) ?? [],
          timestamp: data.timestamp?.toDate?.(),
        } satisfies Bsl2eLog;
      });
      setLogs(recent);
    });

    return () => {
      unsubSessions();
      unsubRules();
      unsubLogs();
    };
  }, []);

  const incompatiblePair = useMemo(() => {
    const pathogens = form.pathogens
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => item.toLowerCase());

    for (const [a, b] of rules) {
      if (pathogens.includes(a.toLowerCase()) && pathogens.includes(b.toLowerCase())) {
        return `${a} and ${b}`;
      }
    }
    return null;
  }, [form.pathogens, rules]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.sessionId) {
      alert("Select an active user session.");
      return;
    }
    if (!form.activity.trim()) {
      alert("Describe the activity performed.");
      return;
    }
    if (incompatiblePair) {
      alert(`Submission blocked. ${incompatiblePair} cannot be handled together.`);
      return;
    }

    const selectedSession = sessions.find((session) => session.id === form.sessionId);
    try {
      await addDoc(collection(db, "bsl2e_logs"), {
        userName: selectedSession?.userName,
        activity: form.activity,
        pathogens: form.pathogens
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        timestamp: serverTimestamp(),
        sessionRef: selectedSession ? doc(db, "sessions", selectedSession.id) : null,
      });
      setForm({ sessionId: "", activity: "", pathogens: "" });
    } catch (error) {
      console.error(error);
      alert("Failed to save log. Try again.");
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Record BSL2e Activity</h2>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="sessionId">
            Active User
          </label>
          <select
            id="sessionId"
            value={form.sessionId}
            onChange={(event) => setForm((prev) => ({ ...prev, sessionId: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          >
            <option value="">Select user</option>
            {sessions.map((session) => (
              <option key={session.id} value={session.id}>
                {session.userName}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="activity">
            Activity Description
          </label>
          <textarea
            id="activity"
            value={form.activity}
            onChange={(event) => setForm((prev) => ({ ...prev, activity: event.target.value }))}
            className="min-h-[80px] rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium text-slate-700" htmlFor="pathogens">
            Pathogens (comma separated)
          </label>
          <input
            id="pathogens"
            value={form.pathogens}
            onChange={(event) => setForm((prev) => ({ ...prev, pathogens: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm shadow-sm focus:border-slate-400 focus:outline-none"
          />
          {incompatiblePair && (
            <p className="text-xs font-semibold text-red-600">
              {incompatiblePair} is a restricted combination.
            </p>
          )}
        </div>
        <button
          type="submit"
          className="w-full rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
        >
          Submit Log
        </button>
      </form>

      <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <header className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Recent Activity</h2>
          <span className="text-sm text-slate-500">Last 10 entries</span>
        </header>
        <div className="space-y-3">
          {logs.length === 0 && <p className="text-sm text-slate-500">No activity logged yet.</p>}
          {logs.map((log) => (
            <div key={log.id} className="rounded-md border border-slate-200 p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-900">{log.userName}</p>
              <p className="mt-1 text-xs text-slate-500">{log.activity}</p>
              <p className="mt-1 text-xs text-slate-500">
                Pathogens: {log.pathogens.length ? log.pathogens.join(", ") : "NIL"}
              </p>
              <p className="mt-1 text-xs text-slate-400">{formatTimestamp(log.timestamp)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
