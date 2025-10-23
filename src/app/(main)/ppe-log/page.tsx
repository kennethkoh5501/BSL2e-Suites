import PpeForm from "@/components/forms/PpeForm";

export default function PpeLogPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">PPE Usage Log</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track PPE withdrawals, enforce stock thresholds, and monitor consumption trends in real time.
        </p>
      </header>
      <PpeForm />
    </div>
  );
}
