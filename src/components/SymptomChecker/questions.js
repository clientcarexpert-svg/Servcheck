// ── Adaptive question tree ───────────────────────────────────────────────────
// Each question can have a `showIf: (answers) => boolean` to gate visibility.

export const SYMPTOM_QUESTIONS = {

  // ── Car won't start ──────────────────────────────────────────────────────
  wont_start: [
    {
      id: "what_happens",
      label: "When you turn the key / press start, what happens?",
      type: "radio",
      options: ["Completely silent — nothing", "Just a click (one or repeated)", "Cranks slowly but won't fire", "Cranks fine but won't start", "Sometimes starts, sometimes not"],
    },
    // Branch A: Silent / Click → likely battery or starter
    {
      id: "click_pattern",
      label: "What did the clicking sound like?",
      type: "radio",
      options: ["One solid click","Rapid repeated clicks","A few spaced clicks","Not sure"],
      showIf: a => a.what_happens === "Just a click (one or repeated)",
    },
    {
      id: "battery_signs",
      label: "Before this happened, did you notice any of these signs?",
      type: "checkbox",
      options: ["Lights were dim or flickering", "Battery light was on", "Needed a jump start recently", "Radio or clock reset itself", "None of these"],
      showIf: a => ["Completely silent — nothing", "Just a click (one or repeated)"].includes(a.what_happens),
    },
    {
      id: "battery_age",
      label: "How old is the battery?",
      type: "radio",
      options: ["Less than 1 year", "1–3 years", "3–5 years", "Over 5 years", "Not sure"],
    },
    // Branch B: Cranks but won't fire → fuel / ignition
    {
      id: "fuel_level",
      label: "Is there enough fuel in the tank?",
      type: "radio",
      options: ["Yes, plenty", "Low but should be enough", "Almost empty", "Not sure"],
      showIf: a => ["Cranks slowly but won't fire", "Cranks fine but won't start"].includes(a.what_happens),
    },
    {
      id: "smell_fuel",
      label: "Did you notice a strong fuel smell when starting?",
      type: "radio",
      options: ["Yes, strong fuel smell", "No smell", "Not sure"],
      showIf: a => ["Cranks slowly but won't fire", "Cranks fine but won't start"].includes(a.what_happens),
    },
    {
      id: "recent_fuel",
      label: "Did you just refuel before this happened?",
      type: "radio",
      options: ["Yes, just filled up", "No, was fine after last fill", "Not sure"],
      showIf: a => ["Cranks slowly but won't fire", "Cranks fine but won't start"].includes(a.what_happens),
    },
    // Branch C: Intermittent
    {
      id: "intermittent_trigger",
      label: "When is it most likely to not start?",
      type: "radio",
      options: ["First thing in the morning", "After it's been sitting a long time", "When it's been running already (hot)", "In cold or wet weather", "Random, no pattern"],
      showIf: a => a.what_happens === "Sometimes starts, sometimes not",
    },
    // Shared
    {
      id: "warning_lights_shown",
      label: "Are any warning lights on the dashboard?",
      type: "checkbox",
      options: ["Engine light", "Battery light", "Oil light", "No lights on", "Not sure"],
    },
    {
      id: "recent_work",
      label: "Was any work done on the car recently?",
      type: "radio",
      options: ["Yes, serviced or repaired recently", "No, nothing recent", "Not sure"],
    },
    {
      id: "notes", label: "Anything else to add?", type: "text",
    },
  ],

  // ── Warning lights ───────────────────────────────────────────────────────
  warning_lights: [
    {
      id: "which_lights",
      label: "Which warning lights are on? (select all)",
      type: "checkbox",
      options: ["Engine / Check Engine", "Oil pressure", "Battery", "Brake / ABS", "Tyre pressure (TPMS)", "Temperature (overheating)", "Airbag / SRS", "Transmission", "Not sure"],
    },
    // Engine light branch
    {
      id: "engine_light_state",
      label: "Is the engine light blinking/flashing or just on solid?",
      type: "radio",
      options: ["Flashing / blinking", "On solid", "Comes and goes", "Not sure"],
      showIf: a => (a.which_lights || []).includes("Engine / Check Engine"),
    },
    {
      id: "engine_driving_change",
      label: "Has the car's behaviour changed since the engine light came on?",
      type: "radio",
      options: ["Yes — feels rough or different", "A little — hard to tell", "No — drives the same as usual"],
      showIf: a => (a.which_lights || []).includes("Engine / Check Engine"),
    },
    // Oil pressure branch
    {
      id: "oil_consumption",
      label: "Does the car seem to use more oil than usual?",
      type: "radio",
      options: ["Yes, noticeably", "No", "Not sure"],
      showIf: a => (a.which_lights || []).includes("Oil pressure"),
    },
    // Temperature / overheating
    {
      id: "temp_gauge",
      label: "Where is the temperature gauge sitting?",
      type: "radio",
      options: ["In the red / very high", "Higher than normal", "Normal", "Not sure"],
      showIf: a => (a.which_lights || []).includes("Temperature (overheating)"),
    },
    // Brake / ABS
    {
      id: "brake_pedal_feel",
      label: "How does the brake pedal feel?",
      type: "radio",
      options: ["Normal", "Soft or spongy", "Goes to the floor", "Vibrates when braking", "Not sure"],
      showIf: a => (a.which_lights || []).includes("Brake / ABS"),
    },
    // Shared
    {
      id: "dashboard_message",
      label: "What did the dashboard message say, if you remember?",
      type: "text",
      showIf: a => !!a.which_lights?.length,
    },
    {
      id: "when_lights",
      label: "When do the lights appear?",
      type: "radio",
      options: ["Only when I start the car (then go off)", "While driving", "All the time", "Randomly"],
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Strange noises ───────────────────────────────────────────────────────
  strange_noises: [
    {
      id: "noise_type",
      label: "What type of noise is it?",
      type: "radio",
      options: ["Grinding", "Knocking / thumping", "Squealing / screeching", "Clicking", "Whining / humming", "Rattling"],
    },
    {
      id: "noise_location",
      label: "Where does the noise seem to come from?",
      type: "radio",
      options: ["Front of car", "Back of car", "Underneath in the middle", "Engine bay", "One specific wheel / corner", "Not sure"],
    },
    // Grinding — likely brakes or wheel bearing
    {
      id: "grinding_when",
      label: "When does the grinding happen?",
      type: "checkbox",
      options: ["When braking", "When driving at speed", "When turning", "Even when just rolling slowly", "All the time"],
      showIf: a => a.noise_type === "Grinding",
    },
    {
      id: "grinding_turning",
      label: "Does it get louder or worse when you turn the steering wheel?",
      type: "radio",
      options: ["Yes, worse turning left", "Yes, worse turning right", "Yes, both directions", "No, same regardless"],
      showIf: a => a.noise_type === "Grinding",
    },
    // Knocking — likely engine or suspension
    {
      id: "knocking_when",
      label: "When does the knocking occur?",
      type: "radio",
      options: ["Mainly at idle (car stationary)", "When accelerating", "Over bumps only", "Constantly while driving", "When starting cold"],
      showIf: a => a.noise_type === "Knocking / thumping",
    },
    {
      id: "knocking_engine_speed",
      label: "Did the noise speed up as engine speed increased?",
      type: "radio",
      options: ["Yes, keeps up with engine revs", "No, stays the same", "Not sure"],
      showIf: a => a.noise_type === "Knocking / thumping",
    },
    // Squealing — brakes or belt
    {
      id: "squeal_when",
      label: "When does the squealing happen?",
      type: "radio",
      options: ["When I apply the brakes", "When I release the brakes", "When starting cold (then fades)", "Constantly while driving", "When turning"],
      showIf: a => a.noise_type === "Squealing / screeching",
    },
    // Clicking — CV joint or lifters
    {
      id: "click_when",
      label: "When does the clicking happen?",
      type: "radio",
      options: ["Mainly when turning (especially sharply)", "When accelerating from a stop", "At idle only", "Constantly while driving"],
      showIf: a => a.noise_type === "Clicking",
    },
    // Whining
    {
      id: "whine_when",
      label: "When does the whining / humming occur?",
      type: "radio",
      options: ["Gets louder as I speed up", "Only at certain speeds (then fades)", "When turning", "When in gear but not moving", "Constantly"],
      showIf: a => a.noise_type === "Whining / humming",
    },
    // Shared
    {
      id: "rattle_when",
      label: "When did you hear the rattle?",
      type: "radio",
      options: ["Over bumps","On startup only","At a standstill","When accelerating","At a particular road speed","Not sure"],
      showIf: a => a.noise_type === "Rattling",
    },
    {
      id: "noise_changes_with",
      label: "What did the sound change with?",
      type: "radio",
      options: ["Road speed","Turning","Braking","Road surface","No clear pattern"],
      showIf: a => !!a.noise_type,
    },
    {
      id: "noise_duration",
      label: "How long has this noise been happening?",
      type: "radio",
      options: ["Just started today", "A few days", "A couple of weeks", "More than a month", "On and off for a while"],
    },
    {
      id: "noise_trend",
      label: "Is it getting worse over time?",
      type: "radio",
      options: ["Yes, noticeably worse", "Slightly worse", "About the same", "Comes and goes"],
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Slow / weak ──────────────────────────────────────────────────────────
  slow_weak: [
    {
      id: "when_slow",
      label: "When do you notice the lack of power?",
      type: "checkbox",
      options: ["Pulling away from a stop", "Accelerating at highway speed", "Going uphill", "All the time", "Randomly"],
    },
    {
      id: "how_severe",
      label: "How bad is it?",
      type: "radio",
      options: ["Slightly sluggish — noticeable but manageable", "Clearly underpowered compared to normal", "Barely moves — serious power loss"],
    },
    {
      id: "jerky",
      label: "Does the engine feel rough, jerky, or misfire (stuttering)?",
      type: "radio",
      options: ["Yes, it judders or misfires", "No, it's smooth just slow", "Not sure"],
    },
    {
      id: "misfire_rpm",
      label: "Does the misfiring/juddering happen at a particular point?",
      type: "radio",
      options: ["Mainly at idle", "When accelerating lightly", "Under hard acceleration", "Throughout all RPMs"],
      showIf: a => a.jerky === "Yes, it judders or misfires",
    },
    {
      id: "smoke",
      label: "Have you noticed any unusual smoke from the exhaust?",
      type: "radio",
      options: ["Black smoke", "White smoke", "Blue / grey smoke", "No smoke", "Not sure"],
    },
    {
      id: "warm_up",
      label: "Is it worse when the engine is cold and better once warmed up?",
      type: "radio",
      options: ["Yes, much better when warm", "Slightly better when warm", "No difference", "Actually worse when warm"],
    },
    {
      id: "fuel_economy",
      label: "Have you noticed worse fuel economy recently?",
      type: "radio",
      options: ["Yes, noticeably more fuel use", "About the same", "Not sure"],
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Vibrating ────────────────────────────────────────────────────────────
  vibrating: [
    {
      id: "when_vibrate",
      label: "When does it vibrate or shake?",
      type: "checkbox",
      options: ["While parked / idling", "At low speed (under 60 km/h)", "At highway speed (60–100+ km/h)", "When braking", "When accelerating", "Through the whole drive"],
    },
    {
      id: "speed_range",
      label: "Is there a specific speed where it's worst?",
      type: "radio",
      options: ["Under 40 km/h", "Around 60–80 km/h", "80–100 km/h", "Over 100 km/h", "No particular speed — all the time"],
      showIf: a => (a.when_vibrate || []).some(w => ["At low speed (under 60 km/h)", "At highway speed (60–100+ km/h)"].includes(w)),
    },
    {
      id: "where_feel",
      label: "Where do you feel the vibration most?",
      type: "radio",
      options: ["Steering wheel", "Seat / backside", "Pedals / floor", "Whole car", "Not sure"],
    },
    // Steering wheel vibration → likely wheel balance or front suspension
    {
      id: "steering_pull",
      label: "Does the car pull to one side while driving?",
      type: "radio",
      options: ["Yes, pulls left", "Yes, pulls right", "No, drives straight"],
      showIf: a => a.where_feel === "Steering wheel",
    },
    // Brake vibration branch
    {
      id: "brake_vibrate_detail",
      label: "Does the vibration happen only when you press the brake pedal?",
      type: "radio",
      options: ["Yes, mostly when braking", "No, it's there even without braking", "Both"],
      showIf: a => (a.when_vibrate || []).includes("When braking"),
    },
    {
      id: "idle_vibrate_detail",
      label: "Is the idle vibration worse when you turn on the air conditioning?",
      type: "radio",
      options: ["Yes, noticeably worse with AC", "No difference", "Don't use AC / not sure"],
      showIf: a => (a.when_vibrate || []).includes("While parked / idling"),
    },
    {
      id: "tyre_history",
      label: "When were your tyres last rotated or balanced?",
      type: "radio",
      options: ["Recently (last 6 months)", "Over a year ago", "Never / not sure"],
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Brakes ───────────────────────────────────────────────────────────────
  brakes: [
    {
      id: "brake_main_issue",
      label: "What's the main issue with the brakes?",
      type: "radio",
      options: ["Takes longer to stop than normal", "Pedal feels soft or spongy", "Pedal goes almost to the floor", "Car pulls to one side when braking", "Grinding or squealing noise", "Shuddering / vibrating when braking"],
    },
    // Soft pedal → fluid / master cylinder
    {
      id: "fluid_leak_signs",
      label: "Have you noticed any fluid under the car near the wheels?",
      type: "radio",
      options: ["Yes, clear / light brown fluid", "No fluid seen", "Not sure"],
      showIf: a => ["Pedal feels soft or spongy", "Pedal goes almost to the floor"].includes(a.brake_main_issue),
    },
    // Pulling → stuck caliper or pad wear
    {
      id: "pull_direction",
      label: "Which side does it pull to when you brake?",
      type: "radio",
      options: ["Pulls left", "Pulls right", "Varies"],
      showIf: a => a.brake_main_issue === "Car pulls to one side when braking",
    },
    {
      id: "pull_smell",
      label: "Do you notice a burning smell or see smoke from one wheel?",
      type: "radio",
      options: ["Yes", "No", "Not sure"],
      showIf: a => a.brake_main_issue === "Car pulls to one side when braking",
    },
    // Grinding → pads worn through
    {
      id: "grinding_when_braking",
      label: "When exactly does the grinding occur?",
      type: "radio",
      options: ["Only when I press the brake", "Even when rolling without braking", "Both"],
      showIf: a => a.brake_main_issue === "Grinding or squealing noise",
    },
    {
      id: "pad_history",
      label: "When were the brake pads last replaced?",
      type: "radio",
      options: ["Within the last year", "1–2 years ago", "More than 2 years ago", "Never replaced / not sure"],
    },
    {
      id: "brake_light",
      label: "Is a brake warning light showing on the dashboard?",
      type: "radio",
      options: ["Yes", "No", "Not sure"],
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Smell / leak ─────────────────────────────────────────────────────────
  smell_leak: [
    {
      id: "primary_issue",
      label: "What have you noticed first?",
      type: "radio",
      options: ["A strange smell", "A visible fluid leak", "Both smell and leak"],
    },
    {
      id: "smell_type",
      label: "What does the smell remind you of?",
      type: "radio",
      options: ["Sweet / syrupy", "Burning rubber", "Burning oil / hot metal", "Petrol / fuel", "Rotten eggs / sulphur", "Exhaust fumes inside the cabin", "No smell"],
      showIf: a => ["A strange smell", "Both smell and leak"].includes(a.primary_issue),
    },
    // Sweet smell → coolant
    {
      id: "temp_gauge_smell",
      label: "Is the temperature gauge higher than normal?",
      type: "radio",
      options: ["Yes, running hotter", "No, looks normal", "Not sure"],
      showIf: a => a.smell_type === "Sweet / syrupy",
    },
    // Burning oil → oil leak onto exhaust
    {
      id: "oil_on_ground",
      label: "Do you see dark oily spots where you park?",
      type: "radio",
      options: ["Yes, regular dark spots", "Occasionally", "No"],
      showIf: a => a.smell_type === "Burning oil / hot metal",
    },
    // Fuel smell → injector / fuel line
    {
      id: "fuel_smell_when",
      label: "When is the fuel smell strongest?",
      type: "radio",
      options: ["Right when I start the car", "While driving", "After I turn it off", "All the time"],
      showIf: a => a.smell_type === "Petrol / fuel",
    },
    // Leak details
    {
      id: "fluid_colour",
      label: "What colour is the leaked fluid?",
      type: "radio",
      options: ["Clear / water-like", "Dark brown / black (oily)", "Red or pink", "Green, yellow or orange", "Blue", "Not sure"],
      showIf: a => ["A visible fluid leak", "Both smell and leak"].includes(a.primary_issue),
    },
    {
      id: "leak_timing",
      label: "When did the patch appear?",
      type: "radio",
      options: ["After using air conditioning","After parking overnight","After rain","No clear pattern"],
      showIf: a => !!a.fluid_colour,
    },
    {
      id: "leak_location",
      label: "Where does the leak appear under the car?",
      type: "radio",
      options: ["Front of car (engine area)", "Middle of car", "Near a rear wheel", "Hard to tell exactly"],
      showIf: a => ["A visible fluid leak", "Both smell and leak"].includes(a.primary_issue),
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Electrical ───────────────────────────────────────────────────────────
  electrical: [
    {
      id: "what_broken",
      label: "What electrical issues are you experiencing? (select all)",
      type: "checkbox",
      options: ["Battery drains overnight or quickly", "Lights flicker or are dim", "Windows / sunroof don't work", "Central locking issues", "Infotainment / radio resets or won't work", "Air conditioning not working", "Car won't start (electrical)", "Other"],
    },
    // Battery drain → alternator or parasitic draw
    {
      id: "battery_drain_pattern",
      label: "How quickly does the battery go flat?",
      type: "radio",
      options: ["Overnight", "After a few days of not driving", "Within hours of starting", "Randomly"],
      showIf: a => (a.what_broken || []).includes("Battery drains overnight or quickly"),
    },
    {
      id: "alternator_signs",
      label: "Did you notice lights dimming with changes in engine speed or electrical use?",
      type: "radio",
      options: ["Yes, everything dims at idle", "Slightly", "No, all looks normal"],
      showIf: a => (a.what_broken || []).includes("Battery drains overnight or quickly"),
    },
    // Multiple gremlins → BCM or wiring
    {
      id: "multiple_issues",
      label: "Are multiple different systems failing at the same time?",
      type: "radio",
      options: ["Yes, multiple things acting up", "Just one thing", "Comes and goes"],
    },
    {
      id: "after_event",
      label: "Did anything happen before the electrical issues started?",
      type: "radio",
      options: ["After getting wet / flood / rain", "After a recent repair", "After jump starting another car", "After a fuse blew", "Nothing specific I can think of"],
    },
    {
      id: "battery_age",
      label: "How old is your car battery?",
      type: "radio",
      options: ["Less than 1 year", "1–3 years", "3–5 years", "Over 5 years", "Not sure"],
    },
    { id: "notes", label: "Anything else to add?", type: "text" },
  ],

  // ── Something else ───────────────────────────────────────────────────────
  something_else: [
    {
      id: "describe",
      label: "Describe the issue in your own words",
      type: "text",
    },
    {
      id: "when_occurs",
      label: "When does it happen?",
      type: "checkbox",
      options: ["When starting", "While driving normally", "When accelerating", "When braking / slowing down", "When turning", "Randomly with no clear pattern", "All the time"],
    },
    {
      id: "getting_worse",
      label: "Is it getting worse over time?",
      type: "radio",
      options: ["Yes, getting worse", "About the same", "Comes and goes", "Not sure"],
    },
    { id: "notes", label: "Any other details that might help?", type: "text" },
  ],
};

export const FUEL_TYPES = ["Petrol", "Diesel", "Hybrid", "Electric", "Not sure"];
export const TRANSMISSIONS = ["Automatic", "Manual", "CVT", "Not sure"];
const CURRENT_YEAR = new Date().getFullYear();
export const YEARS = Array.from({ length: 80 }, (_, i) => String(CURRENT_YEAR - i));

// Evaluate dependencies in order so a hidden parent cannot keep a child active.
export function branch(id, raw, fuel) {
  const answers = {};
  const questions = [];
  for (const q of SYMPTOM_QUESTIONS[id] || []) {
    if (fuel === "Electric" && ["fuel_level","smell_fuel","recent_fuel","fuel_economy","smoke","oil_consumption","knocking_engine_speed","warm_up","misfire_rpm","alternator_signs","idle_vibrate_detail"].includes(q.id)) continue;
    if (q.showIf && !q.showIf(answers)) continue;
    let field = fuel === "Electric" && q.id === "what_happens"
      ? {...q, label:"What happened when you tried to switch on?", options:["Display stayed dark","Display on but no Ready indicator","Ready indicator appeared intermittently","Charging or battery warning","Not sure"]}
      : q;
    if (fuel === "Electric") {
      if (q.id === "which_lights") field = {...q,options:["Electric drive warning","Charging warning","Battery","Brake / ABS","Tyre pressure (TPMS)","Airbag / SRS","Not sure"]};
      if (q.id === "warning_lights_shown") field = {...q,options:["Electric drive warning","Battery light","No lights on","Not sure"]};
      if (q.id === "battery_age") field = {...q,label:"How old is the low-voltage auxiliary battery?"};
    }
    if (!questions.length && field.options && !field.options.includes("Not sure")) field = {...field,options:[...field.options,"Not sure"]};
    questions.push(field);
    const v = raw?.[q.id];
    if (field.type === "text" && typeof v === "string" && v.trim()) answers[q.id] = v.trim();
    if (field.type === "radio" && field.options.includes(v)) answers[q.id] = v;
    if (field.type === "checkbox" && Array.isArray(v)) {
      const valid = field.options.filter(opt => v.includes(opt));
      if (valid.length) answers[q.id] = valid;
    }
  }
  return {questions, answers};
}

const exclusive = ["None of these","No lights on","Not sure","All the time","Through the whole drive"];
export function toggleChoice(values, choice) {
  if (values.includes(choice)) return values.filter(v => v !== choice);
  if (exclusive.includes(choice)) return [choice];
  return [...values.filter(v => !exclusive.includes(v)), choice];
}

export function canContinue({questions, answers}) {
  const first = answers[questions[0].id];
  if (!first) return false;
  if ([first].flat().includes("Not sure")) {
    return !!(answers.notes || answers.dashboard_message);
  }
  return true;
}
