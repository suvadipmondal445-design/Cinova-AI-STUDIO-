export interface DocumentedExample {
  identifier: string;
  label: string;
  category: 'Documented CIN' | 'LLPIN Format Example' | 'Invalid Format Example';
}

/**
 * Authoritative documented CIN examples alongside clearly labelled structural
 * LLPIN and invalid-format test inputs. Fabricated identifiers are never
 * presented as confirmed real companies.
 */
export const EXAMPLE_BATCH_INPUT = [
  'L22210MH1995PLC084781',
  'l17110mh1973plc019786',
  '  L85110KA1981PLC013115  ',
  'L32102KA1945PLC020800',
  'AAB-1234',
  'L22210MH1995PLC084781',
  'X72200DL2020PTC123456',
  'U72A00ZZ2099XYZ12AB56',
  'U62011MH2021OPC12345',
].join('\n');

export const DOCUMENTED_COMPANIES: Array<{ name: string; cin: string; note: string }> = [
  { name: 'Tata Consultancy Services Limited', cin: 'L22210MH1995PLC084781', note: 'Listed public company (ROC Mumbai)' },
  { name: 'Reliance Industries Limited', cin: 'L17110MH1973PLC019786', note: 'Listed public company (ROC Mumbai)' },
  { name: 'Infosys Limited', cin: 'L85110KA1981PLC013115', note: 'Listed public company (ROC Bangalore)' },
  { name: 'Wipro Limited', cin: 'L32102KA1945PLC020800', note: 'Listed public company (ROC Bangalore)' },
];
