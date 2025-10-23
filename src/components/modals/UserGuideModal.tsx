"use client";

import { useEffect } from "react";

type UserGuideModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const storageKey = "labwatch:user-guide-viewed";

const steps = [
  {
    title: "Clock In",
    description:
      "Clock in before entering the suite so your session is recorded prior to donning PPE.",
  },
  {
    title: "BSL2e Log",
    description:
      "Log your activity and pathogens immediately after clock-in. Use 'NIL' for maintenance tasks.",
  },
  {
    title: "PPE Log",
    description:
      "Track PPE removed from Lab Store 2 when restocking or consuming inventory.",
  },
  {
    title: "General Reminder",
    description: "Always ensure your session is booked in PPMS before proceeding.",
  },
];

export default function UserGuideModal({ open, onOpenChange }: UserGuideModalProps) {
  useEffect(() => {
    const firstVisit = localStorage.getItem(storageKey);
    if (!firstVisit) {
      onOpenChange(true);
      localStorage.setItem(storageKey, "seen");
    }
  }, [onOpenChange]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Welcome to LabWatch</h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md border border-slate-200 px-3 py-1 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Close
          </button>
        </div>
        <div className="space-y-4">
          {steps.map((step) => (
            <div key={step.title}>
              <h3 className="text-base font-semibold text-slate-800">{step.title}</h3>
              <p className="text-sm text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
