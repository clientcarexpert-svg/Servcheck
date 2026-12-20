// Examples use invented amounts, never benchmarks. Sources support the general guidance.
const repairs = {
  name: "Consumer Affairs Victoria — Car services and repairs",
  url: "https://www.consumer.vic.gov.au/consumers-and-businesses/cars/maintenance-and-repairs/services-and-repairs"
};
const servicing = {
  name: "ACCC — Motor vehicle sales and repairs (PDF)",
  url: "https://www.accc.gov.au/system/files/1449_ACL%20Motor%20vehicle%20sales%20and%20repairs_FA_WEB.pdf"
};

export const guides = [
  {
    slug: "compare-mechanic-quotes",
    title: "How to compare mechanic quotes in Australia",
    topic: "Comparing quotes",
    description: "Compare two itemised repair quotes side by side. Match the parts, labour, GST and fees, then calculate the difference with a free calculator.",
    answer: "Put both quotes on the same basis. Match the vehicle variant, work, quantity and grade of parts, labour, fees and GST. Compare the total payable for that work and keep optional items separate.",
    question: "Is the cheaper quote really cheaper?",
    example: "Workshop A quotes $690 installed. Workshop B quotes $570 plus $90 for fitting and a $30 fee. With GST included throughout, both total $690. If B also includes a longer parts warranty, that difference is worth asking about even though the totals match.",
    steps: [
      "Send both workshops the same job description. Specify front or rear, one side or both, and the engine variant.",
      "Mark each job as included, extra or unclear on each quote. An empty line is an unknown cost until confirmed.",
      "Check the warranty on parts and labour, quote expiry and whether any discount depends on doing all the work together."
    ],
    ask: "Could you send the total including GST, parts, labour and all fees, with optional work listed separately? Please include the parts brand and warranty.",
    source: repairs, related: ["mechanic-labour-costs", "genuine-vs-aftermarket-parts"]
  },
  {
    slug: "mechanic-labour-costs",
    title: "How to check labour costs on a mechanic quote",
    topic: "Labour costs",
    description: "Check labour hours, hourly rates and fixed prices on Australian car repair quotes. See how shared work changes a combined price.",
    answer: "For hourly work, multiply the quoted hours by the rate and check whether GST is included. For a fixed price, ask which operations the price covers. A lower hourly rate can still produce a higher bill.",
    question: "Why might a higher hourly rate cost less?",
    example: "At $160 per hour, 1.5 hours costs $240. At $140 per hour, two hours costs $280. The $40 gap only tells you something useful if both cover the same work on the same GST basis. A decimal 1.5 means one hour and 30 minutes.",
    steps: [
      "Read the units. A quantity of 6 could mean six billing units, six items or six hours. Ask how many minutes each labour unit represents.",
      "Identify tasks that share access. If two jobs involve removing the same cover, ask for a combined labour price before adding two standalone estimates.",
      "Separate diagnostic time, installation and follow-up testing. Check for any minimum charge or approval limit."
    ],
    ask: "What hours and rate are included, and is this a fixed price? If I approve both jobs together, how much labour do they share?",
    source: repairs, related: ["diagnostic-fees", "compare-mechanic-quotes"]
  },
  {
    slug: "brake-pads-and-rotors-quote",
    title: "Brake pad and rotor quotes explained",
    topic: "Brake quotes",
    description: "Compare brake pad and rotor replacement quotes by axle, quantities, parts brand, fitting and extras. Get a checklist to send your workshop.",
    answer: "Check which wheels the quote covers and whether it includes pads alone, pads with new rotors (discs), or another service. Ask for the parts quantities, installed total and the inspection findings behind each recommendation.",
    question: "What explains a $360 difference on two brake quotes?",
    example: "One front axle quote lists a $140 pad set and $120 labour. A second lists the same items plus two rotors at $180 each. The totals are $260 and $620. The entire gap comes from the rotors. The prices alone cannot tell you whether the rotors need replacement.",
    steps: [
      "Ask whether a pad set covers the whole axle and whether a rotor price is for one disc or a pair.",
      "Ask the workshop for its measurements, the relevant manufacturer limits and the reason for the proposed work.",
      "Check whether hardware, sensors, fluid or other work is listed separately and whether fitting is already included."
    ],
    ask: "Can you itemise the front and rear work separately and include the measurements behind the rotor recommendation, parts brand and fitted price?",
    source: repairs, related: ["genuine-vs-aftermarket-parts", "mechanic-labour-costs"]
  },
  {
    slug: "logbook-vs-basic-service",
    title: "Logbook service vs basic service in Australia",
    topic: "Scheduled servicing",
    description: "Match a car service quote to the manufacturer’s schedule by vehicle, time and kilometres. Separate scheduled work from optional extras.",
    answer: "A logbook service refers to the work specified for a particular service interval by the manufacturer. A basic service is a workshop package with its own inclusions. Compare the item list for your exact vehicle and interval.",
    question: "Do both offers cover the same service interval?",
    example: "Imagine a schedule calls for oil, an oil filter, inspections and a cabin filter at this visit. A $280 package covers only the first three. Adding the missing $65 fitted filter makes it $345, just $5 less than a $350 quote covering everything.",
    steps: [
      "Check the service booklet or manufacturer schedule for the year, engine, time and kilometres. Have the previous service date and odometer reading handy.",
      "Match each scheduled item to an inspection or replacement on the quote. Checking a filter and replacing it are different jobs.",
      "Ask how the service will be recorded and whether any capped-price programme or warranty conditions apply to your particular vehicle."
    ],
    ask: "Which service interval are you quoting for? Could you mark each scheduled item, any extra work and what will be recorded in my service history?",
    source: servicing, related: ["compare-mechanic-quotes", "invoice-higher-than-quote"]
  },
  {
    slug: "diagnostic-fees",
    title: "What does a car diagnostic fee cover?",
    topic: "Diagnostic fees",
    description: "Ask about diagnostic time, scan fees, reports and repair credits before booking a workshop. Compare the full amount with a worked example.",
    answer: "A diagnostic fee pays for an agreed investigation. It could cover a scan, an initial time allowance or specific tests. Ask what you will receive, what happens if the fault is intermittent and whether the fee is credited towards repairs.",
    question: "Does the fee come off the repair bill?",
    example: "A workshop quotes $150 to investigate and later quotes $600 for repairs. If the $600 excludes diagnosis and a $100 credit applies, the combined spend is $650. If the $600 already includes the fee, adding it again would overstate the total.",
    steps: [
      "Confirm the initial charge and time limit. Ask the workshop to contact you before spending more.",
      "Ask what the written findings will include if the fault cannot be reproduced during the appointment.",
      "Get the credit amount and conditions in writing, including any time limit or minimum repair spend."
    ],
    ask: "What does the initial fee cover? Please call before exceeding it. Can you confirm the total including diagnosis if I approve the repair here?",
    source: repairs, related: ["describe-car-symptoms", "mechanic-labour-costs"]
  },
  {
    slug: "genuine-vs-aftermarket-parts",
    title: "Genuine vs aftermarket parts on a repair quote",
    topic: "Parts and warranty",
    description: "Check the brand, part number, condition and warranty behind a replacement part. Compare like-for-like installed costs across workshops.",
    answer: "A genuine part carries the vehicle maker’s branding. Aftermarket parts are sold under other brands. Ask for the actual brand, part number, condition, fitment and warranty in writing. The label alone tells you little about the installed value.",
    question: "How much of the price gap is actually the part?",
    example: "Quote A lists a $320 part and $160 fitting. Quote B lists a $230 part and $200 fitting. The part is $90 cheaper on B, but the fitted saving is $50. Check whether either warranty covers the labour to replace a faulty part.",
    steps: [
      "Ask what the workshop means by OEM or equivalent. Request a brand and reference number for each option.",
      "Check whether the part is new, reconditioned or used and whether a deposit is payable until an old unit is returned.",
      "Compare who supplies the part, how a claim would be handled and which labour charges are included."
    ],
    ask: "Could you give me the fitted total for each option with brand, part number, condition and the parts and labour warranty?",
    source: servicing, related: ["brake-pads-and-rotors-quote", "compare-mechanic-quotes"]
  },
  {
    slug: "invoice-higher-than-quote",
    title: "Why is my car repair invoice higher than the quote?",
    topic: "Invoice changes",
    description: "Reconcile a repair invoice with the original quote, approved extras, deposits and GST. Use a sample message to request an itemised explanation.",
    answer: "Start with the original written scope. Add agreed changes, account for discounts and deposits, then compare the balance with the invoice. Ask for an explanation of each unmatched line and when the change was authorised.",
    question: "How much is still unexplained?",
    example: "The original total was $800. You agreed to $120 extra and paid a $100 deposit. The expected balance is $820. If the invoice requests $900 after the deposit, ask about the remaining $80. Check that both amounts include GST.",
    steps: [
      "Keep the original document and check whether it describes an estimate, fixed quote or spending cap.",
      "List changes by date, amount and how you agreed to them. Keep messages and any revised quotes alongside your receipt.",
      "Request a written breakdown from the workshop. If the issue remains unresolved, contact the consumer affairs agency in your state or territory for guidance."
    ],
    ask: "I expected a balance of $820 after the agreed extra and deposit. Could you identify the remaining $80 and send the approval details and itemised invoice?",
    source: repairs, related: ["diagnostic-fees", "compare-mechanic-quotes"]
  },
  {
    slug: "describe-car-symptoms",
    title: "How to describe car symptoms to a mechanic",
    topic: "Workshop preparation",
    description: "Prepare a short workshop note with what you noticed, when it happened and what changed. Use a practical example for an intermittent noise.",
    answer: "Describe what you noticed in your own words. Include when it first happened, how often it happens, where it seems to come from and any exact dashboard message. Leave the cause open for the workshop to investigate.",
    question: "What does a useful symptom note look like?",
    example: "“Since Monday I’ve noticed a clicking sound near the front left. I heard it three times this week, each time just after starting in the morning. It lasted about ten seconds. The battery was replaced last month. I haven’t seen a dashboard message.”",
    steps: [
      "Include the model, year and approximate kilometres. Omit personal identifiers when sharing a note online.",
      "Use observations you already have. If you cannot tell where the sound came from, say so.",
      "Separate the timeline from your theory. Recent work can be useful context even when the connection is unclear."
    ],
    ask: "Could you record these symptoms on the job card and tell me what the initial assessment covers, including the fee if the issue doesn’t appear?",
    related: ["diagnostic-fees", "invoice-higher-than-quote"]
  }
];
