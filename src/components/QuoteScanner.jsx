import { useState, useRef } from "react";
import { Camera, FileText, X, Loader2, ChevronDown, ChevronUp, Zap } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { amount } from "@/lib/quoteRange";
import DamageAnalysis from "@/components/damage/DamageAnalysis";

export default function QuoteScanner({ onExtracted = undefined, onPartialData = undefined }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [expanded, setExpanded] = useState(false);

  const [damageData, setDamageData] = useState(null);
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const processQuote = async (storage_path, fileUrl) => {
    // Step 1: Extract structured data from the quote image
    const extractResult = await base44.integrations.Core.ExtractDataFromUploadedFile({
      storage_path,
      json_schema: {
        type: "object",
        properties: {

          image_type: { type: "string", description: "quote_document for quotes or invoices, vehicle_photo for cars or visible damage, other otherwise" },
          suburb: { type: "string", description: "Suburb from the quote" },
          state: { type: "string", description: "Australian state abbreviation" },
          car_make: { type: "string", description: "Vehicle make" },
          car_model: { type: "string", description: "Vehicle model" },
          car_year: { type: "string", description: "Vehicle year" },
          service_type: { type: "string", description: "Primary service type" },
          total_quoted: { type: "number", description: "Total quoted price in AUD" },
          gst_included: { type: "boolean", description: "True only if the document explicitly confirms GST-inclusive line amounts and total. Omit when unsure." },
          line_items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                description: { type: "string" },
                quoted_price: { type: "number" }
              }
            },
            description: "All work lines, including labour, quantities, parts grade and part numbers. Description must omit prices and personal information. quoted_price is the extended line amount, never unit price. Exclude subtotals, GST summary and grand total. Leave unknown amounts null."
          }
        }
      }
    });

    const src = extractResult?.output;
    if (extractResult?.status !== "success" || !src) throw new Error("Unreadable document");
    const text = v => typeof v === "string" ? v.trim().slice(0,180) : "";
    const vehicle = { car_make: text(src.car_make), car_model: text(src.car_model),
      car_year: /^\d{4}$/.test(String(src.car_year)) ? String(src.car_year) : "" };
    if (src.image_type === "vehicle_photo") {
      setDamageData({fileUrl, detected:vehicle});
      return;
    }
    if (src.image_type !== "quote_document") throw new Error("Choose a quote or invoice");
    const res = { ...vehicle, suburb:text(src.suburb), state:text(src.state), service_type:text(src.service_type),
      total_quoted: amount(src.total_quoted) ? Number(src.total_quoted) : null,
      gst_included: typeof src.gst_included === "boolean" ? src.gst_included : null,
      line_items: (Array.isArray(src.line_items) ? src.line_items : []).slice(0,50).map(i => ({
        description:text(i?.description), quoted_price:amount(i?.quoted_price) ? Number(i.quoted_price) : null
      })).filter(i=>i.description) };
    if (!res.total_quoted && !res.line_items.length && !res.service_type) throw new Error("Unreadable details");
    setResult(res);
    setExpanded(true);
    onExtracted?.(res);
    onPartialData?.({ ...vehicle, state:res.state, suburb:res.suburb, dealership_price:"",
      selected_services: res.service_type ? [res.service_type] : [],
      mechanic_price:res.total_quoted ? String(res.total_quoted) : "" });
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setLoading(true);
    onExtracted?.(null); setResult(null);
    setDamageData(null);
    try {
      if (!["image/jpeg","image/png","application/pdf"].includes(file.type) || !file.size || file.size > 5242880) {
        toast.error("Choose a JPEG, PNG or PDF up to 5 MB.");
        return;
      }
      const { file_url, storage_path } = await base44.integrations.Core.UploadFile({ file });
      await processQuote(storage_path, file_url);
    } catch {
      toast.error("Could not read that file. Try a clear image or enter the details below.");
    } finally { setLoading(false); }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-accent/10 flex items-center justify-center">
            <Zap className="h-4 w-4 text-accent" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">Scan a quote</span>
          </div>
        </div>
        {result && (
          <button type="button" aria-label="Toggle scanned details" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="text-muted-foreground hover:text-foreground transition-colors">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        )}
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">Check the extracted details before requesting an AI estimate. JPEG, PNG or PDF up to 5 MB. You can also choose a vehicle photo for a separate damage assessment.</p>

      {damageData && !loading && (
        <DamageAnalysis
          fileUrl={damageData.fileUrl}
          detected={damageData.detected}
          onClear={() => setDamageData(null)}
        />
      )}

      {!result && !loading && !damageData && (
        <div className="flex gap-3">
          <button type="button"
            onClick={() => cameraRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 h-12 rounded-xl text-white font-semibold text-sm transition-all shadow-md shadow-orange-400/30 hover:shadow-lg hover:shadow-orange-400/40 hover:-translate-y-0.5 active:translate-y-0"
            style={{ background: 'linear-gradient(135deg, #f97316, #ea6c0a)' }}
          >
            <Camera className="h-4 w-4" />
            Snap Photo
          </button>
          <button type="button"
            onClick={() => fileRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 h-12 rounded-xl border-2 border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 font-medium text-sm transition-colors"
          >
            <FileText className="h-4 w-4" />
            Upload File
          </button>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center gap-2 py-4 text-accent">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm font-medium">Scanning your photo…</span>
        </div>
      )}

      <AnimatePresence>
        {result && expanded && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="space-y-3 overflow-hidden">
            {/* Summary */}
            <div className="rounded-lg bg-card border border-border p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Total Quoted</span>
                <span className="font-heading font-bold text-lg">{result.total_quoted ? "$" + result.total_quoted.toLocaleString("en-AU") : "Check total"}</span>
              </div>
              <p className="text-xs mt-2">GST {result.gst_included == null ? "status unknown" : result.gst_included ? "appears included" : "appears excluded"}. Confirm the GST-inclusive total, vehicle and all work below. Scans can miss items.</p>
            </div>
            {result.line_items.map((item,i)=><div key={i} className="flex justify-between gap-3 text-sm border-b pb-2">
              <span className="break-words min-w-0">{item.description}</span>
              <strong>{item.quoted_price ? "$"+item.quoted_price.toLocaleString("en-AU") : "Check"}</strong>
            </div>)}
            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => { onExtracted?.(null); setResult(null); setExpanded(false); }} className="flex-1 flex items-center justify-center gap-2 h-9 rounded-lg border border-border text-sm text-muted-foreground hover:bg-secondary transition-colors">
                <X className="h-3.5 w-3.5" /> Clear
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="flex-1 flex items-center justify-center gap-2 h-9 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent/90 transition-colors">
                Scan another
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,.pdf" className="hidden" onChange={handleFile} />
    </div>
  );
}