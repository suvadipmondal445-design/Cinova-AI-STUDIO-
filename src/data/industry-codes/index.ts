export interface IndustryDivisionEntry {
  division: string;
  nic2004?: string;
  nic2008?: string;
  note?: string;
}

/**
 * Reference mapping for the first two digits (NIC Division) of the 5-digit
 * industry code in positions 2–6 of an Indian CIN.
 *
 * IMPORTANT: MCA records the NIC code assigned at incorporation (frequently
 * under NIC 2004 or NIC 2008, and occasionally legacy 1987/1998 schemes for
 * older entities). Divisions shifted between versions, so the 5-digit code
 * alone must NOT be treated as a company's complete current business activity.
 */
export const NIC_DIVISIONS: Record<string, IndustryDivisionEntry> = {
  '01': { division: '01', nic2004: 'Agriculture, hunting and related service activities', nic2008: 'Crop and animal production, hunting and related service activities' },
  '02': { division: '02', nic2004: 'Forestry, logging and related service activities', nic2008: 'Forestry and logging' },
  '03': { division: '03', nic2008: 'Fishing and aquaculture' },
  '05': { division: '05', nic2004: 'Fishing, aquaculture and related service activities', nic2008: 'Mining of coal and lignite' },
  '06': { division: '06', nic2008: 'Extraction of crude petroleum and natural gas' },
  '07': { division: '07', nic2008: 'Mining of metal ores' },
  '08': { division: '08', nic2008: 'Other mining and quarrying' },
  '09': { division: '09', nic2008: 'Mining support service activities' },
  '10': { division: '10', nic2004: 'Mining of coal and lignite; extraction of peat', nic2008: 'Manufacture of food products' },
  '11': { division: '11', nic2004: 'Extraction of crude petroleum and natural gas', nic2008: 'Manufacture of beverages' },
  '12': { division: '12', nic2008: 'Manufacture of tobacco products' },
  '13': { division: '13', nic2004: 'Mining of metal ores', nic2008: 'Manufacture of textiles' },
  '14': { division: '14', nic2004: 'Other mining and quarrying', nic2008: 'Manufacture of wearing apparel' },
  '15': { division: '15', nic2004: 'Manufacture of food products and beverages', nic2008: 'Manufacture of leather and related products' },
  '16': { division: '16', nic2004: 'Manufacture of tobacco products', nic2008: 'Manufacture of wood and wood products (except furniture)' },
  '17': {
    division: '17',
    nic2004: 'Manufacture of textiles',
    nic2008: 'Manufacture of paper and paper products',
    note: 'Division 17 shifted from Textiles (NIC 2004) to Paper products (NIC 2008). Many older conglomerates also diversify far beyond their original incorporation code.',
  },
  '18': { division: '18', nic2004: 'Manufacture of wearing apparel; dressing and dyeing of fur', nic2008: 'Printing and reproduction of recorded media' },
  '19': { division: '19', nic2004: 'Tanning and dressing of leather; footwear', nic2008: 'Manufacture of coke and refined petroleum products' },
  '20': { division: '20', nic2004: 'Manufacture of wood and wood products', nic2008: 'Manufacture of chemicals and chemical products' },
  '21': { division: '21', nic2004: 'Manufacture of paper and paper products', nic2008: 'Manufacture of pharmaceuticals, medicinal chemical and botanical products' },
  '22': {
    division: '22',
    nic2004: 'Publishing, printing and reproduction of recorded media',
    nic2008: 'Manufacture of rubber and plastics products',
    note: 'Legacy CINs (including pre-2004 registrations) may reflect older publishing/computing classifications that differ from current core business.',
  },
  '23': { division: '23', nic2004: 'Manufacture of coke, refined petroleum products and nuclear fuel', nic2008: 'Manufacture of other non-metallic mineral products' },
  '24': { division: '24', nic2004: 'Manufacture of chemicals and chemical products', nic2008: 'Manufacture of basic metals' },
  '25': { division: '25', nic2004: 'Manufacture of rubber and plastic products', nic2008: 'Manufacture of fabricated metal products (except machinery)' },
  '26': { division: '26', nic2004: 'Manufacture of other non-metallic mineral products', nic2008: 'Manufacture of computer, electronic and optical products' },
  '27': { division: '27', nic2004: 'Manufacture of basic metals', nic2008: 'Manufacture of electrical equipment' },
  '28': { division: '28', nic2004: 'Manufacture of fabricated metal products', nic2008: 'Manufacture of machinery and equipment n.e.c.' },
  '29': { division: '29', nic2004: 'Manufacture of machinery and equipment n.e.c.', nic2008: 'Manufacture of motor vehicles, trailers and semi-trailers' },
  '30': { division: '30', nic2004: 'Manufacture of office, accounting and computing machinery', nic2008: 'Manufacture of other transport equipment' },
  '31': { division: '31', nic2004: 'Manufacture of electrical machinery and apparatus', nic2008: 'Manufacture of furniture' },
  '32': {
    division: '32',
    nic2004: 'Manufacture of radio, television and communication equipment',
    nic2008: 'Other manufacturing',
    note: 'Historic companies (e.g., mid-20th-century incorporations) often retain legacy codes from earlier principal activities.',
  },
  '33': { division: '33', nic2004: 'Manufacture of medical, precision and optical instruments', nic2008: 'Repair and installation of machinery and equipment' },
  '34': { division: '34', nic2004: 'Manufacture of motor vehicles, trailers and semi-trailers' },
  '35': { division: '35', nic2004: 'Manufacture of other transport equipment', nic2008: 'Electricity, gas, steam and air conditioning supply' },
  '36': { division: '36', nic2004: 'Manufacture of furniture; manufacturing n.e.c.', nic2008: 'Water collection, treatment and supply' },
  '37': { division: '37', nic2004: 'Recycling', nic2008: 'Sewerage' },
  '38': { division: '38', nic2008: 'Waste collection, treatment and disposal activities; materials recovery' },
  '40': { division: '40', nic2004: 'Electricity, gas, steam and hot water supply' },
  '41': { division: '41', nic2004: 'Collection, purification and distribution of water', nic2008: 'Construction of buildings' },
  '42': { division: '42', nic2008: 'Civil engineering' },
  '43': { division: '43', nic2008: 'Specialized construction activities' },
  '45': { division: '45', nic2004: 'Construction', nic2008: 'Wholesale and retail trade and repair of motor vehicles' },
  '46': { division: '46', nic2008: 'Wholesale trade, except of motor vehicles and motorcycles' },
  '47': { division: '47', nic2008: 'Retail trade, except of motor vehicles and motorcycles' },
  '49': { division: '49', nic2008: 'Land transport and transport via pipelines' },
  '50': { division: '50', nic2004: 'Sale, maintenance and repair of motor vehicles', nic2008: 'Water transport' },
  '51': { division: '51', nic2004: 'Wholesale trade and commission trade', nic2008: 'Air transport' },
  '52': { division: '52', nic2004: 'Retail trade, except of motor vehicles', nic2008: 'Warehousing and support activities for transportation' },
  '53': { division: '53', nic2008: 'Postal and courier activities' },
  '55': { division: '55', nic2004: 'Hotels and restaurants', nic2008: 'Accommodation' },
  '56': { division: '56', nic2008: 'Food and beverage service activities' },
  '58': { division: '58', nic2008: 'Publishing activities' },
  '59': { division: '59', nic2008: 'Motion picture, video and television programme production' },
  '60': { division: '60', nic2004: 'Land transport; transport via pipelines', nic2008: 'Programming and broadcasting activities' },
  '61': { division: '61', nic2004: 'Water transport', nic2008: 'Telecommunications' },
  '62': { division: '62', nic2004: 'Air transport', nic2008: 'Computer programming, consultancy and related activities' },
  '63': { division: '63', nic2004: 'Supporting and auxiliary transport activities', nic2008: 'Information service activities' },
  '64': { division: '64', nic2004: 'Post and telecommunications', nic2008: 'Financial service activities, except insurance and pension funding' },
  '65': { division: '65', nic2004: 'Financial intermediation, except insurance and pension funding', nic2008: 'Insurance, reinsurance and pension funding' },
  '66': { division: '66', nic2004: 'Insurance and pension funding', nic2008: 'Activities auxiliary to financial service and insurance' },
  '67': { division: '67', nic2004: 'Activities auxiliary to financial intermediation' },
  '68': { division: '68', nic2008: 'Real estate activities' },
  '69': { division: '69', nic2008: 'Legal and accounting activities' },
  '70': {
    division: '70',
    nic2004: 'Real estate activities',
    nic2008: 'Activities of head offices; management consultancy activities',
    note: 'Critical difference: Division 70 meant Real Estate under NIC 2004, whereas it means Management Consultancy under NIC 2008.',
  },
  '71': { division: '71', nic2004: 'Renting of machinery and equipment', nic2008: 'Architectural and engineering activities; technical testing' },
  '72': {
    division: '72',
    nic2004: 'Computer and related activities',
    nic2008: 'Scientific research and development',
    note: 'Critical difference: Older IT firms commonly carry 72xxx (NIC 2004), while post-2008 IT firms typically use 62xxx (NIC 2008).',
  },
  '73': { division: '73', nic2004: 'Research and development', nic2008: 'Advertising and market research' },
  '74': { division: '74', nic2004: 'Other business activities', nic2008: 'Other professional, scientific and technical activities' },
  '75': { division: '75', nic2004: 'Public administration and defence', nic2008: 'Veterinary activities' },
  '77': { division: '77', nic2008: 'Rental and leasing activities' },
  '78': { division: '78', nic2008: 'Employment activities' },
  '79': { division: '79', nic2008: 'Travel agency, tour operator and reservation service activities' },
  '80': { division: '80', nic2004: 'Education', nic2008: 'Security and investigation activities' },
  '81': { division: '81', nic2008: 'Services to buildings and landscape activities' },
  '82': { division: '82', nic2008: 'Office administrative, office support and business support activities' },
  '84': { division: '84', nic2008: 'Public administration and defence; compulsory social security' },
  '85': {
    division: '85',
    nic2004: 'Health and social work',
    nic2008: 'Education',
    note: 'Some historic pre-2004 IT companies also hold 85110 due to older MCA industrial group mappings.',
  },
  '86': { division: '86', nic2008: 'Human health activities' },
  '87': { division: '87', nic2008: 'Residential care activities' },
  '88': { division: '88', nic2008: 'Social work activities without accommodation' },
  '90': { division: '90', nic2004: 'Sewage and refuse disposal', nic2008: 'Creative, arts and entertainment activities' },
  '91': { division: '91', nic2004: 'Activities of membership organizations n.e.c.', nic2008: 'Libraries, archives, museums and cultural activities' },
  '92': { division: '92', nic2004: 'Recreational, cultural and sporting activities', nic2008: 'Gambling and betting activities' },
  '93': { division: '93', nic2004: 'Other service activities', nic2008: 'Sports activities and amusement and recreation activities' },
  '94': { division: '94', nic2008: 'Activities of membership organizations' },
  '95': { division: '95', nic2004: 'Activities of private households as employers', nic2008: 'Repair of computers and personal and household goods' },
  '96': { division: '96', nic2008: 'Other personal service activities' },
  '99': { division: '99', nic2004: 'Extra-territorial organizations and bodies', nic2008: 'Activities of extraterritorial organizations and bodies' },
};

export const INDUSTRY_BASIS_DISCLAIMER =
  'CIN industry codes reflect the NIC classification active at incorporation (commonly NIC 2004 or NIC 2008, or legacy MCA tables). They do not describe a company’s complete current business activity.';
