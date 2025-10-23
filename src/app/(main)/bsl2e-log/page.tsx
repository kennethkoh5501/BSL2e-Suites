import Bsl2eForm from "@/components/forms/Bsl2eForm";

export default function Bsl2eLogPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">BSL2e Activity Log</h1>
        <p className="mt-1 text-sm text-slate-600">
          Document experimental activities, pathogens handled, and maintain biosafety compliance with automatic rule checks.
        </p>
      </header>
      <Bsl2eForm />
    </div>
  );
}
