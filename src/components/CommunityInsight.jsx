import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
const norm = s => String(s || "").trim().toLowerCase();
/** @param {{serviceType:string,carMake:string,carModel:string,state:string,suburb?:string}} props */
export default function CommunityInsight({ serviceType, carMake, carModel, state }) {
  const [report, setReport] = useState(null);
  useEffect(() => {
    let current = true;
    setReport(null);
    if (!carMake || !carModel || !serviceType || !state) return;
    base44.functions.invoke("listCommunityPrices", { state, service_type: serviceType })
      .then(({ data }) => {
        const prices = data.posts.filter(p => norm(p.car_make) === norm(carMake) &&
          norm(p.car_model) === norm(carModel) && Date.parse(p.created_at) > Date.now() - 365 * 86400000)
          .map(p => Number(p.price_paid)).filter(n => Number.isFinite(n) && n > 0).sort((a,b) => a-b);
        const n = prices.length;
        if (current && n >= 5) setReport({ n, median: (prices[Math.floor(n/2)] + prices[Math.floor((n-1)/2)]) / 2 });
      }).catch(() => { /* optional comparison */ });
    return () => { current = false; };
  }, [serviceType, carMake, carModel, state]);
  if (!report) return null;
  return <aside className="rounded-2xl bg-teal-50 p-5 text-teal-950">
    <h3 className="font-bold">Drivers reported a median of ${report.median.toFixed(2)}</h3>
    <p className="text-sm mt-1">{report.n} reports for this service and model in {state} posted in the last year. Vehicle age and scope may vary. These self-reported prices are separate from the AI estimate.</p>
  </aside>;
}
