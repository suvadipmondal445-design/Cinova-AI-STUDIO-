export interface CompanyCategoryEntry {
  code: string;
  name: string;
  ownershipClass: 'Private' | 'Public' | 'Government' | 'Association' | 'Non-Profit' | 'Foreign Subsidiary' | 'Financial' | 'Unlimited';
  description: string;
  modernNote?: string;
}

/**
 * MCA ownership and company-category codes occupying positions 13–15
 * of a 21-character Indian CIN.
 */
export const COMPANY_CATEGORY_CODES: Record<string, CompanyCategoryEntry> = {
  PTC: {
    code: 'PTC',
    name: 'Private Limited Company',
    ownershipClass: 'Private',
    description: 'Non-government Indian private company limited by shares.',
  },
  PLC: {
    code: 'PLC',
    name: 'Public Limited Company',
    ownershipClass: 'Public',
    description: 'Non-government Indian public company limited by shares (listed or unlisted).',
  },
  OPC: {
    code: 'OPC',
    name: 'One Person Company',
    ownershipClass: 'Private',
    description: 'Private company incorporated with a single member under the Companies Act, 2013.',
    modernNote: 'Introduced under the Companies Act, 2013; older classification tables sometimes omit OPC.',
  },
  FTC: {
    code: 'FTC',
    name: 'Subsidiary of a Foreign Company',
    ownershipClass: 'Foreign Subsidiary',
    description: 'Indian private company incorporated as a subsidiary of a foreign body corporate.',
  },
  FLC: {
    code: 'FLC',
    name: 'Financial Lease Company (Public)',
    ownershipClass: 'Financial',
    description: 'Public limited company classified as a financial leasing entity.',
  },
  GOI: {
    code: 'GOI',
    name: 'Government of India Company',
    ownershipClass: 'Government',
    description: 'Company owned wholly or partly by the Central Government of India.',
  },
  SGC: {
    code: 'SGC',
    name: 'State Government Company',
    ownershipClass: 'Government',
    description: 'Company owned wholly or partly by a State Government in India.',
  },
  NPL: {
    code: 'NPL',
    name: 'Not-for-Profit / Section 8 Company',
    ownershipClass: 'Non-Profit',
    description: 'Licensed not-for-profit company registered under Section 8 (formerly Section 25 of the 1956 Act).',
  },
  ULL: {
    code: 'ULL',
    name: 'Public Company with Unlimited Liability',
    ownershipClass: 'Unlimited',
    description: 'Public company whose members have unlimited liability.',
  },
  ULT: {
    code: 'ULT',
    name: 'Private Company with Unlimited Liability',
    ownershipClass: 'Unlimited',
    description: 'Private company whose members have unlimited liability.',
  },
  GAP: {
    code: 'GAP',
    name: 'General Association Public',
    ownershipClass: 'Association',
    description: 'Public company limited by guarantee / general association.',
  },
  GAT: {
    code: 'GAT',
    name: 'General Association Private',
    ownershipClass: 'Association',
    description: 'Private company limited by guarantee / general association.',
  },
};

export const COMPANY_CATEGORY_LIST: CompanyCategoryEntry[] = Object.values(COMPANY_CATEGORY_CODES).sort(
  (a, b) => a.code.localeCompare(b.code)
);
