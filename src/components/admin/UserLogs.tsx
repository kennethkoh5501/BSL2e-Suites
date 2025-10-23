"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { formatTimestamp } from "@/utils/formatTimestamp";

type Session = {
  id: string;
  userName: string;
  lab: string;
  purpose: string;
  clockIn?: Date;
  clockOut?: Date | null;
};

type ActivityLog = {
  id: string;
  sessionId?: string | null;
  userName: string;
  activity: string;
  pathogens: string[];
  timestamp?: Date;
};

type PpeLog = {
  id: string;
  sessionId?: string | null;
  userName: string;
  itemName: string;
  quantity: number;
  lab: string;
  timestamp?: Date;
};

export default function UserLogs() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [ppeLogs, setPpeLogs] = useState<PpeLog[]>([]);
  const [filter, setFilter] = useState({ user: "", lab: "", date: "" });

  useEffect(() => {
    const sessionQuery = query(collection(db, "sessions"), orderBy("clockIn", "desc"), limit(200));
    const unsubSessions = onSnapshot(sessionQuery, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const payload = doc.data();
        return {
          id: doc.id,
          userName: payload.userName as string,
          lab: payload.lab as string,
          purpose: payload.purpose as string,
          clockIn: payload.clockIn?.toDate?.(),
          clockOut: payload.clockOut?.toDate?.() ?? null,
        } satisfies Session;
      });
      setSessions(data);
    });

    const activityQuery = query(collection(db, "bsl2e_logs"), orderBy("timestamp", "desc"), limit(200));
    const unsubActivity = onSnapshot(activityQuery, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const payload = doc.data();
        return {
          id: doc.id,
          sessionId: payload.sessionRef?.id ?? null,
          userName: payload.userName as string,
          activity: payload.activity as string,
          pathogens: (payload.pathogens as string[]) ?? [],
          timestamp: payload.timestamp?.toDate?.(),
        } satisfies ActivityLog;
      });
      setActivities(data);
    });

    const ppeQuery = query(collection(db, "ppe_logs"), orderBy("timestamp", "desc"), limit(200));
    const unsubPpe = onSnapshot(ppeQuery, (snapshot) => {
      const data = snapshot.docs.map((doc) => {
        const payload = doc.data();
        return {
          id: doc.id,
          sessionId: payload.sessionRef?.id ?? null,
          userName: payload.userName as string,
          itemName: payload.itemName as string,
          quantity: payload.quantity as number,
          lab: payload.lab as string,
          timestamp: payload.timestamp?.toDate?.(),
        } satisfies PpeLog;
      });
      setPpeLogs(data);
    });

    return () => {
      unsubSessions();
      unsubActivity();
      unsubPpe();
    };
  }, []);

  const filteredSessions = useMemo(() => {
    return sessions.filter((session) => {
      if (filter.user && !session.userName.toLowerCase().includes(filter.user.toLowerCase())) return false;
      if (filter.lab && !session.lab.toLowerCase().includes(filter.lab.toLowerCase())) return false;
      if (filter.date) {
        const dateString = session.clockIn ? session.clockIn.toISOString().slice(0, 10) : "";
        if (dateString !== filter.date) return false;
      }
      return true;
    });
  }, [sessions, filter]);

  const logsForSession = (sessionId: string, userName: string) => {
    const sessionActivities = activities.filter((log) => log.sessionId === sessionId || log.userName === userName);
    const sessionPpe = ppeLogs.filter((log) => log.sessionId === sessionId || log.userName === userName);
    return { sessionActivities, sessionPpe };
  };

  return (
    <div className="space-y-6">
      <form className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4">
        <div className="grid gap-2">
          <label className="text-xs font-medium text-slate-600" htmlFor="filter-user">
            User
          </label>
          <input
            id="filter-user"
            value={filter.user}
            onChange={(event) => setFilter((prev) => ({ ...prev, user: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-xs font-medium text-slate-600" htmlFor="filter-lab">
            Lab
          </label>
          <input
            id="filter-lab"
            value={filter.lab}
            onChange={(event) => setFilter((prev) => ({ ...prev, lab: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="grid gap-2">
          <label className="text-xs font-medium text-slate-600" htmlFor="filter-date">
            Date
          </label>
          <input
            id="filter-date"
            type="date"
            value={filter.date}
            onChange={(event) => setFilter((prev) => ({ ...prev, date: event.target.value }))}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <button
            type="button"
            onClick={() => setFilter({ user: "", lab: "", date: "" })}
            className="w-full rounded-md border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {filteredSessions.map((session) => {
          const { sessionActivities, sessionPpe } = logsForSession(session.id, session.userName);
          const active = session.clockOut == null;
          return (
            <details key={session.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
              <summary className="flex cursor-pointer flex-col gap-1 bg-slate-50 px-4 py-3 text-sm text-slate-700 md:flex-row md:items-center md:justify-between">
                <div>
                  <span className="font-semibold text-slate-900">{session.userName}</span> · {session.lab}
                  <span className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                    {active ? "Active" : "Completed"}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  In: {formatTimestamp(session.clockIn ?? null)} · Out: {formatTimestamp(session.clockOut ?? null)}
                </div>
              </summary>
              <div className="grid gap-4 px-4 py-3 md:grid-cols-2">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Activities</h4>
                  <div className="mt-2 space-y-2">
                    {sessionActivities.length === 0 && (
                      <p className="text-xs text-slate-500">No recorded activities.</p>
                    )}
                    {sessionActivities.map((activity) => (
                      <div key={activity.id} className="rounded-md border border-slate-200 p-3 text-xs">
                        <p className="font-semibold text-slate-800">{activity.activity}</p>
                        <p className="mt-1 text-slate-600">Pathogens: {activity.pathogens.join(", ") || "NIL"}</p>
                        <p className="mt-1 text-slate-500">{formatTimestamp(activity.timestamp)}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">PPE Usage</h4>
                  <div className="mt-2 space-y-2">
                    {sessionPpe.length === 0 && <p className="text-xs text-slate-500">No PPE usage recorded.</p>}
                    {sessionPpe.map((log) => (
                      <div key={log.id} className="rounded-md border border-slate-200 p-3 text-xs">
                        <p className="font-semibold text-slate-800">
                          {log.quantity} × {log.itemName}
                        </p>
                        <p className="mt-1 text-slate-600">{log.lab}</p>
                        <p className="mt-1 text-slate-500">{formatTimestamp(log.timestamp)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </details>
          );
        })}
        {filteredSessions.length === 0 && (
          <p className="text-sm text-slate-500">No sessions match the current filters.</p>
        )}
      </div>
    </div>
  );
}
