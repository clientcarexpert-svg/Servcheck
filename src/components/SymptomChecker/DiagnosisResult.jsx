import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { Note } from "./Note";

export default function DiagnosisResult({ report, note, onReset }) {
  const [marked,setMarked] = useState([]);
  const questions = report.mechanic_questions;
  return <div className="space-y-5">
    <section className="bg-white rounded-2xl border p-5">
      <h2 className="font-bold text-xl">Possible causes</h2>
      <p className="text-sm text-slate-600 mt-1">These are possibilities to discuss with a qualified mechanic. Only an inspection can confirm the cause.</p>
      <ul className="mt-4 space-y-2">
        {report.ranked_causes.map(item=><li className="rounded-xl bg-slate-100 font-semibold p-3" key={item.cause}>{item.cause}</li>)}
      </ul>
    </section>
    <section>
      <h2 className="font-bold text-lg mb-1">Questions for your mechanic</h2>
      <p className="text-sm text-slate-600 mb-3">Select any questions to add to your note.</p>
      {questions.map(q=><button type="button" key={q} aria-pressed={marked.includes(q)}
        className="flex items-center w-full text-left py-3 gap-3 border-b text-sm"
        onClick={()=>setMarked(marked.includes(q)?marked.filter(m=>m!==q):[...marked,q])}>
        <span className="w-6 h-6 shrink-0 rounded-md border border-slate-400 grid place-items-center bg-white">
          {marked.includes(q) && <Check size={18}/>}</span>{q}
      </button>)}
    </section>
    <Note text={[note,...marked].join("\n\n")}/>
    <button type="button" onClick={onReset} className="flex items-center gap-2 font-bold mx-auto text-sm py-3"><RotateCcw size={16}/> Start again</button>
  </div>;
}
