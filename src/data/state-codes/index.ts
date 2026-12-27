export interface StateCodeEntry {
  code: string;
  name: string;
  type: 'State' | 'Union Territory';
  rocHint: string;
  historical?: boolean;
  note?: string;
}

/**
 * Indian State and Union Territory jurisdiction codes used in positions 7–8
 * of a 21-character MCA Corporate Identification Number (CIN).
 *
 * Includes both current codes and historically assigned aliases (e.g., OR/OD,
 * TS/TG, UA/UK/UT) because older CINs retain the code issued at incorporation.
 */
export const INDIAN_STATE_CODES: Record<string, StateCodeEntry> = {
  AN: { code: 'AN', name: 'Andaman and Nicobar Islands', type: 'Union Territory', rocHint: 'ROC Chennai (jurisdiction covers A&N Islands)' },
  AP: { code: 'AP', name: 'Andhra Pradesh', type: 'State', rocHint: 'ROC Vijayawada (historically ROC Hyderabad)' },
  AR: { code: 'AR', name: 'Arunachal Pradesh', type: 'State', rocHint: 'ROC Guwahati' },
  AS: { code: 'AS', name: 'Assam', type: 'State', rocHint: 'ROC Guwahati' },
  BR: { code: 'BR', name: 'Bihar', type: 'State', rocHint: 'ROC Patna' },
  CG: { code: 'CG', name: 'Chhattisgarh', type: 'State', rocHint: 'ROC Chhattisgarh (Bilaspur)', historical: true, note: 'Legacy/alternate code; CT is also used by MCA for Chhattisgarh.' },
  CH: { code: 'CH', name: 'Chandigarh', type: 'Union Territory', rocHint: 'ROC Chandigarh' },
  CT: { code: 'CT', name: 'Chhattisgarh', type: 'State', rocHint: 'ROC Chhattisgarh (Bilaspur)' },
  DD: { code: 'DD', name: 'Daman and Diu', type: 'Union Territory', rocHint: 'ROC Goa (historically separate UT prior to 2020 merger)', historical: true, note: 'Merged with Dadra and Nagar Haveli in January 2020; legacy CINs retain DD.' },
  DL: { code: 'DL', name: 'Delhi', type: 'Union Territory', rocHint: 'ROC Delhi' },
  DN: { code: 'DN', name: 'Dadra and Nagar Haveli', type: 'Union Territory', rocHint: 'ROC Ahmedabad / Goa (prior to 2020 UT merger)', historical: true, note: 'Merged into Dadra and Nagar Haveli and Daman and Diu in 2020; legacy CINs retain DN.' },
  GA: { code: 'GA', name: 'Goa', type: 'State', rocHint: 'ROC Goa (Panaji)' },
  GJ: { code: 'GJ', name: 'Gujarat', type: 'State', rocHint: 'ROC Ahmedabad' },
  HP: { code: 'HP', name: 'Himachal Pradesh', type: 'State', rocHint: 'ROC Himachal Pradesh (Shimla)' },
  HR: { code: 'HR', name: 'Haryana', type: 'State', rocHint: 'ROC Delhi (jurisdiction covers Delhi & Haryana)' },
  JH: { code: 'JH', name: 'Jharkhand', type: 'State', rocHint: 'ROC Ranchi' },
  JK: { code: 'JK', name: 'Jammu and Kashmir', type: 'Union Territory', rocHint: 'ROC Jammu' },
  KA: { code: 'KA', name: 'Karnataka', type: 'State', rocHint: 'ROC Bangalore' },
  KL: { code: 'KL', name: 'Kerala', type: 'State', rocHint: 'ROC Ernakulam' },
  LA: { code: 'LA', name: 'Ladakh', type: 'Union Territory', rocHint: 'ROC Jammu (shared jurisdiction for J&K and Ladakh)' },
  LD: { code: 'LD', name: 'Lakshadweep', type: 'Union Territory', rocHint: 'ROC Ernakulam' },
  MH: { code: 'MH', name: 'Maharashtra', type: 'State', rocHint: 'ROC Mumbai / ROC Pune' },
  ML: { code: 'ML', name: 'Meghalaya', type: 'State', rocHint: 'ROC Guwahati' },
  MN: { code: 'MN', name: 'Manipur', type: 'State', rocHint: 'ROC Guwahati' },
  MP: { code: 'MP', name: 'Madhya Pradesh', type: 'State', rocHint: 'ROC Gwalior' },
  MZ: { code: 'MZ', name: 'Mizoram', type: 'State', rocHint: 'ROC Guwahati' },
  NL: { code: 'NL', name: 'Nagaland', type: 'State', rocHint: 'ROC Guwahati' },
  OD: { code: 'OD', name: 'Odisha', type: 'State', rocHint: 'ROC Cuttack' },
  OR: { code: 'OR', name: 'Odisha (formerly Orissa)', type: 'State', rocHint: 'ROC Cuttack', historical: true, note: 'Historical code assigned before the state name changed from Orissa to Odisha (OD).' },
  PB: { code: 'PB', name: 'Punjab', type: 'State', rocHint: 'ROC Chandigarh' },
  PY: { code: 'PY', name: 'Puducherry', type: 'Union Territory', rocHint: 'ROC Puducherry' },
  RJ: { code: 'RJ', name: 'Rajasthan', type: 'State', rocHint: 'ROC Jaipur' },
  SK: { code: 'SK', name: 'Sikkim', type: 'State', rocHint: 'ROC Kolkata / Sikkim jurisdiction' },
  TG: { code: 'TG', name: 'Telangana', type: 'State', rocHint: 'ROC Hyderabad', historical: true, note: 'Earlier Telangana code seen on older filings; TS is widely used on MCA records.' },
  TN: { code: 'TN', name: 'Tamil Nadu', type: 'State', rocHint: 'ROC Chennai / ROC Coimbatore' },
  TR: { code: 'TR', name: 'Tripura', type: 'State', rocHint: 'ROC Guwahati' },
  TS: { code: 'TS', name: 'Telangana', type: 'State', rocHint: 'ROC Hyderabad' },
  UA: { code: 'UA', name: 'Uttarakhand (formerly Uttaranchal)', type: 'State', rocHint: 'ROC Uttarakhand (Dehradun)', historical: true, note: 'Historical code assigned before Uttaranchal was renamed Uttarakhand.' },
  UK: { code: 'UK', name: 'Uttarakhand', type: 'State', rocHint: 'ROC Uttarakhand (Dehradun)', historical: true, note: 'Alternate Uttarakhand code appearing in some filings alongside UR/UT.' },
  UP: { code: 'UP', name: 'Uttar Pradesh', type: 'State', rocHint: 'ROC Kanpur' },
  UR: { code: 'UR', name: 'Uttarakhand', type: 'State', rocHint: 'ROC Uttarakhand (Dehradun)' },
  UT: { code: 'UT', name: 'Uttarakhand', type: 'State', rocHint: 'ROC Uttarakhand (Dehradun)' },
  WB: { code: 'WB', name: 'West Bengal', type: 'State', rocHint: 'ROC Kolkata' },
};

export const STATE_CODES_LIST: StateCodeEntry[] = Object.values(INDIAN_STATE_CODES).sort((a, b) =>
  a.code.localeCompare(b.code)
);
