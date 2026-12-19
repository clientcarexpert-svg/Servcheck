import { Loader2 } from "lucide-react";
export default function EstimateLoader() {
  return <section role="status" className="mx-auto max-w-lg py-16 px-6 text-center">
    <Loader2 aria-hidden="true" className="mx-auto mb-4 h-9 w-9 text-teal-700 motion-safe:animate-spin"/>
    <h2 className="font-heading text-xl font-bold text-slate-900">Preparing your estimate…</h2>
    <p className="mt-2 text-sm text-slate-600">Please keep this page open. There’s no need to resubmit.</p>
  </section>;
}
