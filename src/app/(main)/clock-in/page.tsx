import ClockInForm from "@/components/forms/ClockInForm";

export default function ClockInPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Clock In / Out</h1>
        <p className="mt-1 text-sm text-slate-600">
          Register your entry into the BSL2e suite, capture signatures, and manage active sessions in real time.
        </p>
      </header>
      <ClockInForm />
    </div>
  );
}
