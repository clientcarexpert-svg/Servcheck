import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, ChevronLeft, Car, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CAR_MAKES } from "@/lib/carData";

export const SYMPTOM_CATEGORIES = [
  { id: "wont_start", label: "🔑 Car won't start", icon: "🔑" },
  { id: "warning_lights", label: "🚨 Warning lights on", icon: "🚨" },
  { id: "strange_noises", label: "🔊 Strange noises", icon: "🔊" },
  { id: "slow_weak", label: "⚡ Feels slow or weak", icon: "⚡" },
  { id: "vibrating", label: "〰️ Vibrating or shaking", icon: "〰️" },
  { id: "brakes", label: "🛑 Brakes not working properly", icon: "🛑" },
  { id: "smell_leak", label: "💧 Smell or leak", icon: "💧" },
  { id: "electrical", label: "🔌 Electrical issue", icon: "🔌" },
  { id: "something_else", label: "❓ Something else", icon: "❓" },
];

import { branch, toggleChoice, canContinue, FUEL_TYPES, TRANSMISSIONS, YEARS } from "./questions";

// ── Small reusable field components ────────────────────────────────────────
function RadioGroup({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt === value ? "" : opt)}
          className={`px-3 py-2 rounded-xl text-sm font-semibold border-2 transition-all text-left ${
            value === opt
              ? "bg-[#0B1120] border-[#0B1120] text-white"
              : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function CheckboxGroup({ options, value = [], onChange }) {
  const toggle = (opt) => {
    const next = toggleChoice(value, opt);
    onChange(next);
  };
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {options.map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => toggle(opt)}
          className={`px-3 py-2 rounded-xl text-sm font-semibold border-2 transition-all text-left ${
            value.includes(opt)
              ? "bg-[#f97316] border-[#f97316] text-white"
              : "bg-white border-slate-200 text-slate-700 hover:border-slate-400"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

// ── Main Wizard ─────────────────────────────────────────────────────────────
export default function SymptomWizard({ onSubmit, loading }) {
  const [step, setStep] = useState(0); // 0=car, 1=symptoms, 2=symptom Qs, 3=final
  const [carDetails, setCarDetails] = useState({ car_make: "", car_model: "", car_year: "", fuel_type: "", transmission: "", odometer: "", state: "" });
  const [symptomsSelected, setSymptomsSelected] = useState([]);
  const [symptomAnswers, setSymptomAnswers] = useState({});
  const [currentSymptomIdx, setCurrentSymptomIdx] = useState(0);
  const [finalDetails, setFinalDetails] = useState({ recent_repairs: "", onset: "", frequency: "", timing: "" });
  const root = useRef(null);
  useEffect(() => {
    if (step || currentSymptomIdx) root.current?.scrollIntoView({block:"start"});
  }, [step,currentSymptomIdx]);

  const updateCar = (k, v) => {
    if (k === "fuel_type" && v !== carDetails.fuel_type) {
      setSymptomAnswers(prev => Object.fromEntries(Object.entries(prev).map(([id,values]) =>
        [id,branch(id,values,v).answers])));
    }
    setCarDetails(p => ({...p,[k]:v}));
  };
  const updateSymptomAnswer = (id, key, value) => {
    setSymptomAnswers(prev => {
      const raw = {...prev[id],[key]:value};
      const visible = branch(id,raw,carDetails.fuel_type).questions;
      return {...prev,[id]:Object.fromEntries(visible.map(q => [q.id,raw[q.id]]))};
    });
  };
  const groups = Object.fromEntries(symptomsSelected.map(id => [id,branch(id,symptomAnswers[id],carDetails.fuel_type)]));
  const mileageOK = !carDetails.odometer || /^\d{1,7}$/.test(carDetails.odometer);
  const canProceedCar = carDetails.car_make && carDetails.car_model.trim() && carDetails.car_year && mileageOK;
  const canProceedSymptoms = symptomsSelected.length > 0;

  const progressPct = step === 0 ? 10 : step === 1 ? 25 : step === 2
    ? Math.round(25 + ((currentSymptomIdx + 1) / Math.max(symptomsSelected.length, 1)) * 55)
    : 92;

  const goNext = () => {
    if (step === 0) { setStep(1); return; }
    if (step === 1) { setStep(2); setCurrentSymptomIdx(0); return; }
    if (step === 2) {
      if (currentSymptomIdx < symptomsSelected.length - 1) {
        setCurrentSymptomIdx(i => i + 1);
      } else {
        setStep(3);
      }
      return;
    }
    if (step === 3) {
      if (!symptomsSelected.every(id => canContinue(groups[id]))) return;
      const {onset,frequency,timing,recent_repairs} = finalDetails;
      const context = {first_noticed:onset, frequency, ...(symptomsSelected.length>1 ? {occur_together:timing} : {})};
      const answers = Object.fromEntries(symptomsSelected.map(id => [id,groups[id].answers]));
      onSubmit({carDetails:{...carDetails,car_model:carDetails.car_model.trim()},symptomsSelected,
        symptomAnswers:{...answers,context},finalDetails:{recent_repairs}});
    }
  };

  const goBack = () => {
    if (step === 3) { setStep(2); setCurrentSymptomIdx(symptomsSelected.length - 1); return; }
    if (step === 2) {
      if (currentSymptomIdx > 0) { setCurrentSymptomIdx(i => i - 1); return; }
      setStep(1); return;
    }
    if (step === 1) { setStep(0); return; }
  };

  const currentSymptomId = symptomsSelected[currentSymptomIdx];
  const currentAnswers = symptomAnswers[currentSymptomId] || {};
  const group = groups[currentSymptomId];
  const visibleQuestions = group?.answers[group.questions[0].id] ? group.questions : group?.questions.slice(0,1) || [];

  return (
    <div ref={root} className="max-w-lg mx-auto px-4 pb-10 scroll-mt-24">
      {/* Progress bar */}
      <div className="h-1.5 bg-slate-200 rounded-full mb-6 overflow-hidden">
        <motion.div
          className="h-full bg-[#f97316] rounded-full"
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.4 }}
        />
      </div>

      <AnimatePresence mode="wait">
        {/* ── STEP 0: Car details ── */}
        {step === 0 && (
          <motion.div key="car" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <div className="flex items-center gap-2 mb-1">
              <Car className="h-5 w-5 text-[#f97316]" />
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Step 1</p>
            </div>
            <h2 className="font-heading font-black text-2xl text-[#0B1120] mb-1">About your car</h2>
            <p className="text-sm text-slate-500 mb-6">Helps tailor repair cost estimates to your specific vehicle.</p>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Make <span className="text-[#f97316]">*</span></label>
                <select value={carDetails.car_make} onChange={e => updateCar("car_make", e.target.value)} className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]">
                  <option value="">Select make...</option>
                  {CAR_MAKES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Model <span className="text-[#f97316]">*</span></label>
                <input maxLength={60} value={carDetails.car_model} onChange={e => updateCar("car_model", e.target.value)} placeholder="e.g. Corolla" className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]" />
              </div>
              <div>
                <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Year <span className="text-[#f97316]">*</span></label>
                <select value={carDetails.car_year} onChange={e => updateCar("car_year", e.target.value)} className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]">
                  <option value="">Select year...</option>
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Fuel Type</label>
                  <select value={carDetails.fuel_type} onChange={e => updateCar("fuel_type", e.target.value)} className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]">
                    <option value="">Select...</option>
                    {FUEL_TYPES.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Transmission</label>
                  <select value={carDetails.transmission} onChange={e => updateCar("transmission", e.target.value)} className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]">
                    <option value="">Select...</option>
                    {TRANSMISSIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Odometer (km)</label>
                  <input type="number" value={carDetails.odometer} onChange={e => updateCar("odometer", e.target.value)} min="0" step="1" placeholder="e.g. 85000" className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]" />
                  {!mileageOK && <p className="text-xs text-red-700">Enter whole kilometres, up to seven digits.</p>}
                </div>
                <div>
                  <label className="text-sm font-bold text-[#0B1120] block mb-1.5">State</label>
                  <select value={carDetails.state} onChange={e => updateCar("state", e.target.value)} className="w-full h-12 rounded-xl border-2 border-slate-200 bg-white px-3 text-sm font-semibold focus:outline-none focus:border-[#f97316]">
                    <option value="">Select...</option>
                    {["NSW","VIC","QLD","WA","SA","TAS","ACT","NT"].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── STEP 1: Symptom selection ── */}
        {step === 1 && (
          <motion.div key="symptoms" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Step 2</p>
            <h2 className="font-heading font-black text-2xl text-[#0B1120] mb-1">What's the problem?</h2>
            <p className="text-sm text-slate-500 mb-6">Select all that apply — you'll be asked follow-up questions for each.</p>
            <div className="space-y-2">
              {SYMPTOM_CATEGORIES.map(({ id, label }) => {
                const selected = symptomsSelected.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setSymptomsSelected(prev => selected ? prev.filter(s=>s!==id) : [...prev,id]);
                      if (selected) setSymptomAnswers(prev=>({...prev,[id]:{}}));
                      setFinalDetails(prev=>({...prev,timing:""}));
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl border-2 text-left transition-all ${
                      selected
                        ? "bg-[#0B1120] border-[#0B1120] text-white"
                        : "bg-white border-slate-200 text-slate-800 hover:border-slate-400"
                    }`}
                  >
                    <span className="text-lg">{label.split(" ")[0]}</span>
                    <span className="text-sm font-semibold">{label.slice(label.indexOf(" ") + 1)}</span>
                    {selected && <span className="ml-auto text-[#f97316] font-extrabold">✓</span>}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ── STEP 2: Adaptive symptom questions ── */}
        {step === 2 && currentSymptomId && (
          <motion.div key={`sq-${currentSymptomIdx}`} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">
              {symptomsSelected.length > 1 ? `Symptom ${currentSymptomIdx + 1} of ${symptomsSelected.length}` : "Follow-up questions"}
            </p>
            <h2 className="font-heading font-black text-2xl text-[#0B1120] mb-1">
              {SYMPTOM_CATEGORIES.find(s => s.id === currentSymptomId)?.label}
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              Answer the first question from memory. Skip any follow-ups you can’t answer. If unsure, describe what you noticed in the notes.
            </p>
            <div className="space-y-7">
              {visibleQuestions.map((q, idx) => (
                <AnimatePresence key={q.id}>
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 h-5 w-5 rounded-full bg-slate-100 text-slate-500 text-xs font-black flex items-center justify-center flex-shrink-0">{idx + 1}</span>
                      <label className="text-sm font-bold text-[#0B1120]">{q.label}{idx===0?" *":""}</label>
                    </div>
                    <div className="ml-7">
                      {q.type === "radio" && (
                        <RadioGroup
                          options={q.options}
                          value={currentAnswers[q.id] || ""}
                          onChange={val => updateSymptomAnswer(currentSymptomId, q.id, val)}
                        />
                      )}
                      {q.type === "checkbox" && (
                        <CheckboxGroup
                          options={q.options}
                          value={currentAnswers[q.id] || []}
                          onChange={val => updateSymptomAnswer(currentSymptomId, q.id, val)}
                        />
                      )}
                      {q.type === "text" && (
                        <textarea
                          value={currentAnswers[q.id] || ""}
                          onChange={e => updateSymptomAnswer(currentSymptomId, q.id, e.target.value)}
                          maxLength={240} aria-label={q.label} placeholder={q.id==="describe"?"Describe what happened…":"Leave out names, phone numbers and number plates."}
                          rows={2}
                          className="w-full mt-2 rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-medium focus:outline-none focus:border-[#f97316] resize-none"
                        />
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── STEP 3: Final details ── */}
        {step === 3 && (
          <motion.div key="final" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-1">Almost done</p>
            <h2 className="font-heading font-black text-2xl text-[#0B1120] mb-1">A few final details</h2>
            <p className="text-sm text-slate-500 mb-6">These help narrow down the likely causes further.</p>
            <div className="space-y-5">
              <div>
                <label className="text-sm font-bold text-[#0B1120] block mb-1.5">Has your car had any recent repairs or servicing?</label>
                <textarea
                  maxLength={300} value={finalDetails.recent_repairs}
                  onChange={e => setFinalDetails(p => ({ ...p, recent_repairs: e.target.value }))}
                  placeholder="e.g. Oil change 2 months ago, new tyres last year..."
                  rows={2}
                  className="w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2 text-sm font-medium focus:outline-none focus:border-[#f97316] resize-none"
                />
              </div>
              {[
                {key:"onset",label:"When did you first notice the problem?",options:["Today","In the past week","In the past month","Longer ago","Not sure"]},
                {key:"frequency",label:"How often has it happened?",options:["Once","Occasionally","Every time under the same conditions","Constantly","Not sure"]},
                ...(symptomsSelected.length > 1 ? [{key:"timing",label:"Do the symptoms happen together?",options:["At the same time","One follows another","At different times","Not sure"]}] : [])
              ].map(({key,label,options})=><div key={key}>
                <label className="text-sm font-bold text-[#0B1120] block mb-2">{label}</label>
                <RadioGroup options={options} value={finalDetails[key]} onChange={val=>setFinalDetails(p=>({...p,[key]:val}))}/>
              </div>)}
              {/* Summary */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-2">Your Symptom Summary</p>
                <p className="text-sm font-bold text-[#0B1120]">{carDetails.car_year} {carDetails.car_make} {carDetails.car_model}</p>
                {symptomsSelected.map((id,i)=><details key={id} className="mt-3 text-sm">
                  <summary className="cursor-pointer font-bold">{SYMPTOM_CATEGORIES.find(s=>s.id===id)?.label} · Review</summary>
                  {groups[id].questions.filter(q=>groups[id].answers[q.id]).map(q=><p key={q.id} className="mt-2 break-words">
                    <span className="block text-xs text-slate-500">{q.label}</span>{[groups[id].answers[q.id]].flat().join(", ")}
                  </p>)}
                  <button type="button" className="mt-2 underline font-semibold" onClick={()=>{setCurrentSymptomIdx(i);setStep(2);}}>Edit answers</button>
                </details>)}
              </div>
              <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800 font-medium">This report provides general information only, not a mechanical diagnosis. Always consult a qualified mechanic for safety-critical issues.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Nav buttons */}
      <div className="flex justify-between items-center mt-8 gap-3">
        <Button
          variant="outline"
          onClick={goBack}
          disabled={loading || step === 0}
          className="flex items-center gap-2 h-12 px-5 rounded-xl border-2 border-slate-200 font-bold"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        <Button
          onClick={goNext}
          disabled={
            loading ||
            (step === 0 && !canProceedCar) ||
            (step === 1 && !canProceedSymptoms) || (step === 2 && !canContinue(group))
          }
          className="flex-1 h-12 rounded-xl bg-[#f97316] hover:bg-[#ea6c0a] text-white font-bold text-base flex items-center justify-center gap-2"
        >
          {loading ? (
            <><span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analysing...</>
          ) : step === 3 ? (
            <>Get My Report · 5 credits <ChevronRight className="h-4 w-4" /></>
          ) : (
            <>Next <ChevronRight className="h-4 w-4" /></>
          )}
        </Button>
      </div>
    </div>
  );
}