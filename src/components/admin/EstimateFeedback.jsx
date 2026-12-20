import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";

export default function EstimateFeedback() {
  const [state,setState] = useState({loading:true,failed:false,summary:null});
  useEffect(()=>{
    let current=true;
    base44.functions.invoke("estimateFeedback")
      .then(({data})=>{if(current) setState({loading:false,failed:false,summary:data.summary});})
      .catch(()=>{if(current) setState({loading:false,failed:true,summary:null});});
    return ()=>{current=false;};
  },[]);
  const {loading,failed,summary}=state;
  return <section className="rounded-xl p-5 border border-teal-200 bg-teal-50 text-teal-950 space-y-2">
    <h2 className="font-heading font-bold">Final bills against AI estimates · past 365 days</h2>
    {loading ? <p>Loading…</p> : failed ? <p role="status">Comparison summary unavailable. Check the data service.</p> :
      !summary ? <p className="text-sm">Waiting for comparable, opted-in reports from at least five drivers.</p> :
      <>
        <p className="text-sm">{summary.samples} comparable reports from {summary.drivers} drivers</p>
        <div className="grid grid-cols-3 gap-2">
          {[["Below",summary.lower],["Within",summary.in_range],["Above",summary.higher]].map(([label,count])=>
            <div className="bg-white border rounded-xl p-3 text-sm" key={label}>{label}<p className="text-xl font-bold">{count}</p></div>)}
        </div>
      </>}
    <p className="text-xs">Only same-scope checks with a final total and consent count. Drivers report these amounts themselves. Selection bias and range width affect these numbers. Do not advertise this as an accuracy score.</p>
  </section>;
}
