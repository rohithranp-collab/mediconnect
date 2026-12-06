// Verified public emergency numbers by ISO country code.
// MediConnect is an informational directory only — NOT an emergency dispatch service.

export const EMERGENCY_NUMBERS_BY_COUNTRY = {
  IN: {
    countryCode: 'IN',
    countryName: 'India',
    primaryNumber: '112',
    primaryLabel: 'National Emergency Response (ERSS)',
    additionalNumbers: [
      { number: '108', label: 'Emergency Ambulance (State Services)' },
      { number: '102', label: 'Maternal & Patient Transport Ambulance' },
    ],
  },
  US: {
    countryCode: 'US',
    countryName: 'United States',
    primaryNumber: '911',
    primaryLabel: 'Emergency Services (Ambulance, Fire, Police)',
    additionalNumbers: [
      { number: '988', label: 'Suicide & Crisis Lifeline' },
    ],
  },
  CA: {
    countryCode: 'CA',
    countryName: 'Canada',
    primaryNumber: '911',
    primaryLabel: 'Emergency Services (Ambulance, Fire, Police)',
    additionalNumbers: [
      { number: '988', label: 'Suicide Crisis Helpline' },
    ],
  },
  GB: {
    countryCode: 'GB',
    countryName: 'United Kingdom',
    primaryNumber: '999',
    primaryLabel: 'Emergency Services (Ambulance, Fire, Police)',
    additionalNumbers: [
      { number: '112', label: 'EU / Mobile Emergency Line' },
      { number: '111', label: 'NHS Urgent Non-Emergency Advice' },
    ],
  },
  AU: {
    countryCode: 'AU',
    countryName: 'Australia',
    primaryNumber: '000',
    primaryLabel: 'Triple Zero Emergency Services',
    additionalNumbers: [
      { number: '112', label: 'Mobile Emergency Line' },
    ],
  },
  AE: {
    countryCode: 'AE',
    countryName: 'United Arab Emirates',
    primaryNumber: '998',
    primaryLabel: 'Emergency Ambulance',
    additionalNumbers: [
      { number: '999', label: 'Police Emergency' },
    ],
  },
  SG: {
    countryCode: 'SG',
    countryName: 'Singapore',
    primaryNumber: '995',
    primaryLabel: 'Emergency Ambulance & Fire (SCDF)',
    additionalNumbers: [
      { number: '999', label: 'Police Emergency' },
    ],
  },
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    primaryNumber: '112',
    primaryLabel: 'Emergency Medical & Fire Services',
    additionalNumbers: [
      { number: '110', label: 'Police Emergency' },
    ],
  },
  FR: {
    countryCode: 'FR',
    countryName: 'France',
    primaryNumber: '112',
    primaryLabel: 'European Emergency Number',
    additionalNumbers: [
      { number: '15', label: 'SAMU Medical Emergency' },
    ],
  },
  OTHER: {
    countryCode: 'OTHER',
    countryName: 'Other / International',
    primaryNumber: '112',
    primaryLabel: 'International GSM Emergency Number (or local emergency line)',
    additionalNumbers: [
      { number: '911', label: 'North America & Supported Regions' },
    ],
  },
};

export function getEmergencyContactsForCountry(countryCode) {
  if (!countryCode) return EMERGENCY_NUMBERS_BY_COUNTRY.IN;
  const upper = countryCode.toUpperCase();
  return EMERGENCY_NUMBERS_BY_COUNTRY[upper] || {
    ...EMERGENCY_NUMBERS_BY_COUNTRY.OTHER,
    countryCode: upper,
    countryName: `Region (${upper}) — Confirm Local Emergency Number`,
  };
}
