import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { KeyRound, TriangleAlert, AudioLines, Gauge, Activity, Disc3, Droplets, BatteryCharging, MessageCircle, Check, ArrowRight, ArrowLeft, Pencil } from "lucide-react";
import { CAR_MAKES, CAR_MAKES_MODELS } from "@/lib/carData";
import { CREDITS_PER_CHECK } from "@/lib/credits";
import { branch, YEARS, TRANSMISSIONS, FUEL_TYPES } from "./questions";
import { Note } from "./Note";

const categories = [
  ["wont_start","Won’t start","Clicking or silent",KeyRound],
  ["warning_lights","Dash lights","Warning symbols", TriangleAlert],
  ["strange_noises","Odd noises","Rattle or squeal",AudioLines],
  ["slow_weak","Low power","Sluggish response",Gauge],
  ["vibrating","Shaking","Vibration or wobble",Activity],
  ["brakes","Braking","Pedal or stopping",Disc3],
  ["smell_leak","Smell or leak","Odour or fluid",Droplets],
  ["electrical","Electrical","Battery or lights", BatteryCharging],
  ["something_else","Something else","Describe it in your own words",MessageCircle],
].map(([id,label,hint,Icon])=>({id:String(id),label:String(label),hint:String(hint),Icon}));
const nameOf = id => categories.find(c => c.id === id)?.label;
const field = "block w-full min-w-0 mt-1.5 min-h-12 p-3 rounded-xl border border-slate-300 bg-white text-base font-normal focus:ring-2 focus:ring-orange-500";
const labels = ["Symptoms", "Vehicle", "Details", "Review"];
const exclusive = ["None of these","No lights on","Not sure","All the time","Through the whole drive"];

function choices(value, option) {
  if (value.includes(option)) return value.filter(v => v !== option);
  return exclusive.includes(option) ? [option] : [...value.filter(v => !exclusive.includes(v)),option];
}

export default function SymptomWizard({ onSubmit, loading, signedIn }) {
  const [step, setStep] = useState(0);
  const [index, setIndex] = useState(0);
  const [car, setCar] = useState({car_make:"",car_model:"",car_year:"",odometer:"",fuel_type:"",transmission:"",state:""});
  const [selected, setSelected] = useState([]);
  const [raw, setRaw] = useState({});
  const [repairs, setRepairs] = useState("");

  const top = useRef(null);
  const current = selected[index];
  const branches = Object.fromEntries(selected.map(id => [id, branch(id, raw[id], car.fuel_type)]));
  const active = branches[current];
  const vehicle = [car.car_year,car.car_make.trim(),car.car_model.trim(),car.fuel_type,car.transmission,car.odometer && car.odometer+" km",car.state].filter(Boolean).join(" · ");
  const mileageOK = !car.odometer || /^\d{1,7}$/.test(car.odometer);
  const ready = [selected.length > 0, !!(car.car_make.trim() && car.car_model.trim() && car.car_year && mileageOK),
    !!active?.answers[active.questions[0].id], true][step];
  const note = [vehicle,...selected.map(id => {
    const {questions,answers} = branches[id];
    return [nameOf(id),...questions.filter(q => answers[q.id]).map(q =>
      q.label+" "+[answers[q.id]].flat().join(", "))].join("\n");
  }), repairs.trim() && "Recent work — "+repairs.trim(),
    "Could you inspect this and confirm any diagnostic fee before starting work?"].filter(Boolean).join("\n\n");
  function go(stage, position = 0) {
    setStep(stage);
    setIndex(position);
    requestAnimationFrame(() => {
      top.current?.focus({preventScroll:true});
      top.current?.scrollIntoView({block:"start"});
    });
  }
  function toggle(id) {
    if (selected.includes(id)) {
      setSelected(selected.filter(s => s !== id));
      setRaw({...raw,[id]:{}});
    } else setSelected([...selected,id]);
  }
  function update(q, value) {
    const next = {...raw[current],[q.id]:value};
    const visible = branch(current,next,car.fuel_type).questions;
    setRaw({...raw,[current]:Object.fromEntries(visible.map(item => [item.id,next[item.id]]))});
  }
  function next() {
    if (!ready || loading) return;
    if (step === 2 && index+1 < selected.length) return go(2,index+1);
    if (step < 3) return go(step+1);
    if (signedIn) onSubmit({
      carDetails:{...car,car_make:car.car_make.trim(),car_model:car.car_model.trim()},
      symptomsSelected:selected, symptomAnswers:Object.fromEntries(selected.map(id => [id,branches[id].answers])),
      finalDetails:{recent_repairs:repairs.trim()}, note
    });
  }
  const heading = ["What have you noticed?","Which car is it?",nameOf(current),"Review your notes"][step];
  return <div ref={top} tabIndex={-1} className="max-w-2xl mx-auto scroll-mt-24 outline-none">
    <div className="grid grid-cols-4 gap-2 mb-5">
      {labels.map((label,i) => <button type="button" key={label} aria-current={i===step?"step":undefined}
        disabled={loading || i>=step} onClick={()=>go(i)}
        className={"text-xs font-bold text-left py-2 border-t-4 "+(i===step?"border-orange-500 text-orange-800":i<step?"border-teal-600 text-teal-800":"border-slate-200 text-slate-500")}>
        {i+1}. {label}
      </button>)}
    </div>
    <fieldset disabled={loading} className="min-w-0 space-y-5">
      <div>
        <h2 aria-live="polite" className="text-2xl font-heading font-black tracking-tight text-slate-950">{heading}</h2>
        <p className="text-sm text-slate-600 mt-1">{["Pick all that apply. Start with the main issue.","Make, model and year are required.",
          "Issue "+(index+1)+" of "+selected.length+" · Answer from memory. Skip anything you haven’t observed.",
          "Copy these observations or get an optional AI report."][step]}</p>
      </div>
      {step===0 && <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {categories.map(({id,label,hint,Icon})=>{
          const chosen = selected.includes(id);
          return <button key={id} type="button" aria-pressed={chosen} onClick={()=>toggle(id)}
            className={"relative text-left rounded-2xl p-3 sm:p-4 border transition-colors "+(id==="something_else"?"col-span-2 sm:col-span-1 ":"")+(chosen?"bg-orange-50 border-orange-500 ring-1 ring-orange-500":"bg-white border-slate-200 hover:border-orange-400 shadow-sm")}>
            <Icon size={23} className="mb-2 text-orange-700" aria-hidden="true"/>
            {chosen && <Check className="absolute top-3 right-3 text-orange-800" size={18}/>}
            <strong className="block text-sm text-slate-950">{label}</strong>
            <span className="block mt-0.5 text-xs text-slate-600">{hint}</span>
          </button>;
        })}
      </div>}
      {step===1 && <div className="grid grid-cols-2 gap-4 text-sm font-semibold">
        <label className="min-w-0">Make
          <input className={field} maxLength={40} list="makes" placeholder="Toyota" value={car.car_make}
            onChange={e=>setCar({...car,car_make:e.target.value,car_model:""})}/>
          <datalist id="makes">{CAR_MAKES.map(m=><option key={m} value={m}/>)}</datalist>
        </label>
        <label className="min-w-0">Model
          <input className={field} maxLength={60} list="models" placeholder="Corolla" value={car.car_model}
            onChange={e=>setCar({...car,car_model:e.target.value})}/>
          <datalist id="models">{(CAR_MAKES.includes(car.car_make) ? CAR_MAKES_MODELS[car.car_make] : []).map(m=><option key={m} value={m}/>)}</datalist>
        </label>
        {[["car_year","Year",YEARS],["fuel_type","Fuel",FUEL_TYPES],["transmission","Transmission",TRANSMISSIONS]].map(([id,label,items])=>
          <label key={String(id)} className="min-w-0">{label}
            <select className={field} value={car[String(id)]} onChange={e=>{
              setCar({...car,[String(id)]:e.target.value});
              if (id==="fuel_type" && (car.fuel_type==="Electric" || e.target.value==="Electric")) setRaw({});
            }}>
              <option value="">{id==="car_year"?"Choose":"Optional"}</option>
              {Array.isArray(items) && items.map(opt=><option key={opt}>{opt}</option>)}
            </select>
          </label>)}
        <label className="min-w-0">Odometer (km)
          <input className={field} inputMode="numeric" value={car.odometer} placeholder="Optional" maxLength={7}
            onChange={e=>setCar({...car,odometer:e.target.value})}/>
          {!mileageOK && <span className="text-red-700">Enter whole kilometres using digits only.</span>}
        </label>
      </div>}
      {step===2 && <div className="space-y-4">
        {active.questions.map((q,i)=>{
          const v=raw[current]?.[q.id];
          const multi=q.type==="checkbox";
          return <fieldset key={current+q.id} className="bg-white border rounded-2xl p-4 min-w-0">
            <legend className="sr-only">{q.label}</legend>
            <p className="text-sm font-bold">{q.label}</p>
            <p className="text-xs text-slate-500 mt-1 mb-3">{i?"Optional":"Required"}{multi?" · Select all that apply":""}</p>
            {q.type==="text" ? <textarea className={field} aria-label={q.label} value={v || ""} maxLength={240}
              placeholder="What did you notice? Leave out personal details." onChange={e=>update(q,e.target.value)}/>
              : <div className="flex flex-wrap gap-2">{q.options.map(opt=>{
                const picked=multi ? !!v?.includes(opt) : v===opt;
                return <button key={opt} type="button" aria-pressed={picked}
                  onClick={()=>update(q,multi?choices(v||[],opt):picked?"":opt)}
                  className={"flex items-center gap-1.5 rounded-xl px-3 min-h-11 py-2 border text-sm font-medium text-left "+(picked?"bg-slate-900 border-slate-900 text-white":"border-slate-200 hover:bg-slate-50")}>
                  {picked && <Check size={15} className="shrink-0"/>}{opt}
                </button>;
              })}</div>}
          </fieldset>;
        })}
      </div>}
      {step===3 && <>
        <div className="rounded-xl bg-white border px-4 divide-y">
          {[vehicle,...selected.map(nameOf)].map((name,i)=><button key={i} type="button"
            className="flex w-full justify-between items-center text-left text-sm font-medium gap-3 py-3"
            onClick={()=>go(i?2:1,i?i-1:0)}>
            <span className="break-all">{name}</span><span className="inline-flex items-center gap-1 text-orange-800"><Pencil size={14}/>Edit</span>
          </button>)}
        </div>
        <label className="block text-sm font-bold">Recent work or other context (optional)
          <textarea className={field} maxLength={300} placeholder="e.g. Battery replaced last month. Leave out personal details."
            value={repairs} onChange={e=>setRepairs(e.target.value)}/>
        </label>
        <Note text={note}/>
        <div className="rounded-xl bg-slate-900 text-white p-4">
          <h3 className="font-bold">Optional AI report · {CREDITS_PER_CHECK} credits</h3>
          <p className="text-sm text-slate-200 my-2">See possible causes and questions for a mechanic. Only an inspection can confirm a fault.</p>
          <p className="text-xs text-slate-300">Requesting the report sends your vehicle details and answers to our AI provider. ServCheck may save the report to your account. <Link className="underline" to="/privacy" target="_blank">Privacy</Link></p>
          {!signedIn && <p className="text-sm mt-3">Copy your note first. <Link className="underline" to="/login?next=%2Fsymptom-checker">Sign in</Link> to run a report. Signing in clears this draft.</p>}
        </div>
      </>}
      <div className="flex gap-3 items-center">
        {step>0 && <button type="button" aria-label="Back" className="bg-white p-3.5 border rounded-xl"
          onClick={()=>step===2 && index>0?go(2,index-1):go(step-1,step===3?selected.length-1:0)}><ArrowLeft size={20}/></button>}
        {(step<3 || signedIn) && <button type="button" disabled={!ready || loading}
          className="flex-1 flex items-center justify-center gap-2 bg-orange-700 text-white hover:bg-orange-800 font-bold min-h-12 rounded-xl disabled:bg-slate-200 disabled:text-slate-600 text-sm"
          onClick={next}>{loading?"Preparing report…":step===3?"Use "+CREDITS_PER_CHECK+" credits for report":step===0 && selected.length?"Continue · "+selected.length+" selected":step===2 && index===selected.length-1?"Review note":"Continue"}<ArrowRight size={17}/></button>}
      </div>
      {!ready && step===2 && <p className="text-sm text-slate-600">Answer the first question to continue.</p>}
    </fieldset>
  </div>;
}
