import { useState } from "react";
import { Copy, Check, NotebookPen } from "lucide-react";

export function Note({ text }) {
  const [copied, setCopied] = useState("");
  const [manual, setManual] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
      setManual(false);
    } catch { setManual(true); }
  }
  return <section className="rounded-2xl border border-teal-200 bg-teal-50 p-4">
    <h3 className="font-bold text-teal-950 flex items-center gap-2"><NotebookPen size={18}/> Your mechanic note</h3>
    <p className="my-3 text-sm whitespace-pre-wrap break-words text-slate-700">{text}</p>
    <button type="button" className="flex gap-2 items-center font-bold text-sm text-teal-900 bg-white rounded-xl border border-teal-300 px-4 py-3" onClick={copy}>
      {copied === text ? <><Check size={16}/> Copied</> : <><Copy size={16}/> Copy note for free</>}
    </button>
    {manual && <p role="status" className="text-sm mt-2">Select the text above and use your device’s Copy command.</p>}
  </section>;
}
