// Only these fixed descriptions and workshop questions can appear as AI output.
const topics = {
  battery:["Low battery charge","Could a battery issue explain this pattern?"],
  charging:["Charging system fault","Could the charging system be involved?"],
  starter:["Starter motor fault","How would you distinguish a starter issue from a battery fault?"],
  ignition:["Ignition fault","Could an ignition fault explain when this happens?"],
  fuel:["Fuel delivery issue","Could fuel delivery explain the symptoms?"],
  cooling:["Cooling system fault","Could the cooling system be involved?"],
  oil:["Lubrication system issue","What could account for the oil warning?"],
  electronics:["Electrical connection fault","Could these symptoms share an electrical cause?"],
  sensor:["Sensor or wiring fault","Which sensor readings could help explain this?"],
  transmission:["Transmission fault","Could this be related to the transmission?"],
  exhaust:["Exhaust system fault","Could the exhaust system account for this?"],
  mounts:["Worn vehicle mounts","Could a worn mount explain the vibration?"],
  suspension:["Suspension wear","Could worn suspension components explain the pattern?"],
  bearing:["Wheel bearing wear","Could wheel bearing wear explain the noise?"],
  tyres:["Tyre or wheel imbalance","Could this relate to the tyres or wheel balance?"],
  steering:["Steering component wear","Could the steering system be involved?"],
  brakes:["Brake component wear","Which brake components might explain this symptom?"],
  hydraulic:["Brake hydraulic issue","Could this be related to brake hydraulics?"],
  abs:["ABS system fault","What could account for the ABS warning?"],
  air:["Air conditioning fault","Could the air conditioning system be involved?"],
  ev:["Electric propulsion system issue","Could the electric drive system be involved?"],
  leak:["Fluid leak","Which fluid could match the colour and location?"],
  belt:["Accessory belt wear","Could a belt or pulley explain the noise?"],
  engine:["Engine performance issue","Which observations would help narrow down the cause?"]
};
export const topicIds = Object.keys(topics);

export function reportFor(ids, fuel) {
  if (!Array.isArray(ids)) return null;
  const selected = topicIds.filter(id => ids.includes(id) &&
    !(fuel === "Electric" && ["ignition","fuel","starter","exhaust","oil","engine","belt"].includes(id)) &&
    !(["Petrol","Diesel"].includes(fuel) && id === "ev"));
  if (!selected.length || selected.length > 3) return null;
  return {
    topic_ids:selected,
    ranked_causes:selected.map(id=>({cause:topics[id][0]})),
    mechanic_questions:selected.map(id=>topics[id][1])
  };
}
