import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { amount } from "@/lib/quoteRange";
import { toast } from "sonner";

export default function QuoteOutcome({ id }) {
  const [status,setStatus] = useState("closed");
  const [record,setRecord] = useState(null);
  const [decision,setDecision] = useState("");
  const [total,setTotal] = useState("");
  const [scope,setScope] = useState("");
  const [consent,setConsent] = useState(false);
  const finished = ["stayed","switched"].includes(decision);
  const cents = finished && total.trim() ? amount(total) : null;
  const canContribute = finished && scope === "same" && !!cents;
  const invalid = finished && total.trim() && (!cents || cents > 100000000);
  const busy = status === "saving" || status === "loading";

  async function send(action) {
    if (busy || (action === "save" && (!decision || invalid))) return;
    if (action === "delete" && !window.confirm("Remove this follow-up and its permission for future comparisons? The quote stays in History.")) return;
    setStatus(action === "read" ? "loading" : "saving");
    try {
      const {data} = await base44.functions.invoke("quoteOutcome", {id,action,
        ...(action !== "read" && {revision:record?.updated_at ?? null}),
        ...(action === "save" && {decision, paid_cents:cents, same_scope:finished && scope ? scope === "same" : null,
          consent:canContribute && consent})});
      const entry = data.outcome;
      setRecord(entry);
      setDecision(entry?.decision || "");
      setTotal(entry?.paid_cents ? (entry.paid_cents / 100).toFixed(2) : "");
      setScope(entry?.same_scope == null ? "" : entry.same_scope ? "same" : "changed");
      setConsent(!!entry?.consent_at);
      setStatus("ready");
      if (action !== "read") toast.success(entry ? "Saved to this quote." : "Follow-up removed.");
    } catch (e) {
      setStatus(action === "read" ? "error" : "ready");
      toast.error(e?.response?.data?.error || "Follow-up unavailable. Your quote is unchanged.");
    }
  }

  return <details className="rounded-2xl bg-white text-slate-900 border p-5" onToggle={e=>{
    if (e.currentTarget.open && status === "closed") send("read");
  }}>
    <summary className="font-bold cursor-pointer">What happened with this quote? <span className="text-xs font-normal">Optional</span></summary>
    <p className="text-sm my-3">You can return here from History. This entry is private and does not contact the workshop.</p>
    {status === "loading" && <p role="status">Loading your entry…</p>}
    {status === "error" && <button type="button" className="underline" onClick={()=>send("read")}>Try again</button>}
    {["ready","saving"].includes(status) && <fieldset disabled={busy} className="space-y-3 min-w-0 text-sm">
      <label className="block">Decision
        <select value={decision} onChange={e=>{setDecision(e.target.value);setConsent(false);setScope("");setTotal("");}} className="block bg-white rounded-lg border w-full p-3 mt-1 text-base">
          <option value="">Choose an outcome</option>
          <option value="deciding">Still deciding</option>
          <option value="stayed">Paid the original workshop</option>
          <option value="switched">Paid a different workshop</option>
          <option value="declined">Did not proceed</option>
        </select>
      </label>
      {finished && <>
        <label className="block">Final amount paid including GST (AUD, optional)
          <input className="block w-full rounded-lg border p-3 mt-1 text-base" inputMode="decimal" value={total}
            onChange={e=>{setTotal(e.target.value);setConsent(false);}} placeholder="Use your final invoice"/>
        </label>
        {invalid && <p role="alert">Use a positive amount up to $1,000,000 with at most two decimal places.</p>}
        <label className="block">Same work, parts grade, labour and fees?
          <select value={scope} className="block bg-white w-full rounded-lg border p-3 mt-1 text-base"
            onChange={e=>{setScope(e.target.value);setConsent(false);}}>
            <option value="">Unsure</option><option value="same">Yes, same scope</option><option value="changed">The work changed</option>
          </select>
        </label>
        {canContribute && !invalid && <label className="flex items-start gap-3 bg-teal-50 p-3 rounded-xl">
          <input type="checkbox" className="shrink-0 size-5 accent-teal-800" checked={consent} onChange={e=>setConsent(e.target.checked)}/>
          <span>Include my final total and estimate in ServCheck’s internal group statistics to assess estimates. Optional. Untick and save to withdraw from future calculations.</span>
        </label>}
      </>}
      <p className="text-xs">Stored with your quote until removed. Changes replace your earlier entry. <a className="underline" href="/privacy" target="_blank" rel="noreferrer">Privacy notice</a></p>
      <div className="flex gap-4 items-center">
        <button type="button" disabled={!!invalid || !decision || busy} className="bg-teal-800 text-white disabled:opacity-50 px-4 py-3 font-bold rounded-xl" onClick={()=>send("save")}>{busy?"Working…":"Save follow-up"}</button>
        {record && <button type="button" className="text-red-800 underline" onClick={()=>send("delete")}>Remove entry</button>}
      </div>
    </fieldset>}
  </details>;
}
