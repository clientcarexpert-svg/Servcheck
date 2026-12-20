// ServCheck evidence rules. These are intake prompts, not a legal eligibility decision.
const trade = ['Light vehicle trade qualification','Heavy vehicle trade qualification','Automotive electrical qualification','Body repair qualification','Other relevant trade qualification'];
function intake(infoBox, verifyUrl, verifyLabel, licenceTypes = trade) {
  const licensed = licenceTypes !== trade;
  return {
    requiresLicence: licensed, hasTradeQual: !licensed, licenceTypes,
    licenceName: licensed ? 'Repair business credentials' : 'Trade qualification',
    licenceLabel: licensed ? 'Repair business licence reference' : 'Qualification reference',
    licencePlaceholder: 'Enter the reference as issued',
    licenceHint: 'ServCheck checks credentials for the work you advertise. Provide any additional evidence requested during review.',
    infoBox, verifyUrl, verifyLabel
  };
}
export const STATE_LICENCE_CONFIG = {
  NSW: intake('Check the repair business licence and relevant tradesperson certificates for the proposed repair class. Exemptions can apply.',
    'https://verify.licence.nsw.gov.au','NSW licensing register', ['Motor vehicle repairer licence']),
  ACT: intake('Confirm the repair business licence covers your activities and operating arrangements with Access Canberra.',
    'https://www.accesscanberra.act.gov.au/driving-transport-and-parking/licences/motor-vehicle-dealer-and-repairer-licences','Access Canberra', ['Motor vehicle repairer licence']),
  WA: intake('Check the business licence, including mobile operations, and the relevant repairer certificates and classes.',
    'https://www.wa.gov.au/government/multi-step-guides/motor-vehicle-repair-business-licence','WA business licensing', ['Motor vehicle repair business licence']),
  VIC: intake('For roadworthy certificates, verify licensed vehicle tester authority separately.',
    'https://transport.vic.gov.au/road-and-active-transport/business-and-industry/licensed-vehicle-testers/roadworthiness-scheme','Transport Victoria'),
  QLD: intake('For safety certificates, check approved inspection station and examiner authority.',
    'https://www.qld.gov.au/transport/buying/vehicleinspection/stations/certificates','Queensland Transport'),
  SA: intake('Confirm job-specific authorisations. A trade qualification alone does not establish authority to conduct statutory inspections.',
    'https://www.sa.gov.au/topics/driving-and-transport/vehicles/vehicle-inspections/vehicle-identity-inspections','SA vehicle inspections'),
  TAS: intake('Check approved inspection station and examiner authority for inspection work.',
    'https://www.transport.tas.gov.au/vehicles_and_vehicle_inspections/information_for_ais_and_ves/role-of-a-vehicle-examiner','Transport Tasmania'),
  NT: intake('Check authorised vehicle inspector status separately for inspection work.',
    'https://nt.gov.au/driving/rego/vehicle-inspections/authorised-vehicle-inspectors','NT vehicle inspections')
};
export function getStateConfig(state) {
  return Object.hasOwn(STATE_LICENCE_CONFIG,state) ? STATE_LICENCE_CONFIG[state] : null;
}
