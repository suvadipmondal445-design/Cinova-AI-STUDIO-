import { INDIAN_STATE_CODES, type StateCodeEntry } from '../../data/state-codes/index';
import { COMPANY_CATEGORY_CODES, type CompanyCategoryEntry } from '../../data/company-codes/index';
import { NIC_DIVISIONS, INDUSTRY_BASIS_DISCLAIMER, type IndustryDivisionEntry } from '../../data/industry-codes/index';
import type {
  BatchDecodeOutput,
  BatchDecodeSummary,
  DecodedIdentifierResult,
  IdentifierType,
  SegmentDetail,
  ValidationIssue,
} from '../../types/cinova';

const EARLIEST_INCORPORATION_YEAR = 1850;
const MCA_FORMAT_DISCLAIMER =
  'Structural format check only. This does not confirm active registration status on the official Ministry of Corporate Affairs (MCA) portal.';

export function getMaxIncorporationYear(): number {
  return new Date().getFullYear();
}

/**
 * Trims surrounding whitespace and converts to uppercase.
 */
export function normalizeIdentifier(raw: string): string {
  return raw.trim().toUpperCase();
}

/**
 * Detects whether a normalized identifier resembles a CIN, an LLPIN, or neither.
 * Uses structural heuristics without assuming validity.
 */
export function detectIdentifierType(normalized: string): IdentifierType {
  if (!normalized) return 'UNKNOWN';
  // LLPIN format: 3 ASCII letters, optional hyphen check handled strictly in parser
  if (/^[A-Z]{3}-\d{4}$/.test(normalized) || /^[A-Z]{3}\d{4}$/.test(normalized)) {
    return 'LLPIN';
  }
  if (/^[A-Z]{2,4}-/.test(normalized) && normalized.length <= 10) {
    return 'LLPIN';
  }
  if (normalized.length === 21 || (normalized.length >= 15 && normalized.length <= 25 && !normalized.includes('-'))) {
    return 'CIN';
  }
  return 'UNKNOWN';
}

export function lookupStateCode(code: string): StateCodeEntry | null {
  return INDIAN_STATE_CODES[code.toUpperCase()] ?? null;
}

export function lookupCompanyCategory(code: string): CompanyCategoryEntry | null {
  return COMPANY_CATEGORY_CODES[code.toUpperCase()] ?? null;
}

export function lookupIndustryDivision(
  industryCode: string,
  incorporationYear?: number
): { entry: IndustryDivisionEntry | null; description: string; note?: string } {
  if (!/^\d{5}$/.test(industryCode)) {
    return {
      entry: null,
      description: 'Invalid 5-digit industry code',
      note: INDUSTRY_BASIS_DISCLAIMER,
    };
  }
  const division = industryCode.slice(0, 2);
  const entry = NIC_DIVISIONS[division] ?? null;

  if (!entry) {
    return {
      entry: null,
      description: `Division ${division} (not listed in NIC 2004/2008 reference table)`,
      note: INDUSTRY_BASIS_DISCLAIMER,
    };
  }

  let description: string;
  if (entry.nic2004 && entry.nic2008) {
    if (incorporationYear !== undefined && incorporationYear > 0 && incorporationYear <= 2008) {
      description = `NIC 2004 likely: ${entry.nic2004} · NIC 2008: ${entry.nic2008}`;
    } else if (incorporationYear !== undefined && incorporationYear >= 2009) {
      description = `NIC 2008: ${entry.nic2008} · (NIC 2004 was: ${entry.nic2004})`;
    } else {
      description = `NIC 2004: ${entry.nic2004} · NIC 2008: ${entry.nic2008}`;
    }
  } else if (entry.nic2008) {
    description = `NIC 2008: ${entry.nic2008}`;
  } else {
    description = `NIC 2004: ${entry.nic2004}`;
  }

  return {
    entry,
    description,
    note: entry.note ? `${entry.note} ${INDUSTRY_BASIS_DISCLAIMER}` : INDUSTRY_BASIS_DISCLAIMER,
  };
}

export interface RawCinSegments {
  listingStatus: string;
  industryCode: string;
  stateCode: string;
  incorporationYear: string;
  companyCategory: string;
  registrationNumber: string;
}

/**
 * Slices a 21-character string into the 6 official MCA CIN segments.
 */
export function parseCinSegments(normalized: string): RawCinSegments {
  return {
    listingStatus: normalized.slice(0, 1),
    industryCode: normalized.slice(1, 6),
    stateCode: normalized.slice(6, 8),
    incorporationYear: normalized.slice(8, 12),
    companyCategory: normalized.slice(12, 15),
    registrationNumber: normalized.slice(15, 21),
  };
}

function createIssue(
  segment: ValidationIssue['segment'],
  label: string,
  message: string,
  severity: 'error' | 'warning' = 'error'
): ValidationIssue {
  return { segment, label, message, severity };
}

/**
 * Independently validates each of the 6 CIN segments and builds human-readable errors.
 */
export function validateCin(
  originalInput: string,
  lineNumber: number,
  maxYear: number = getMaxIncorporationYear()
): DecodedIdentifierResult {
  const normalized = normalizeIdentifier(originalInput);
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (/\s/.test(normalized)) {
    issues.push(
      createIssue('format', 'Internal Whitespace', 'CIN must not contain internal spaces or tabs.')
    );
  }

  if (normalized.length !== 21) {
    issues.push(
      createIssue(
        'length',
        'Length',
        `CIN must contain exactly 21 characters (received ${normalized.length}).`
      )
    );
  }

  const raw = parseCinSegments(normalized.padEnd(21, ' '));
  const cleanSlice = (val: string) => val.replace(/ /g, '·');

  // 1. Listing Status (pos 1)
  const listingValid = raw.listingStatus === 'L' || raw.listingStatus === 'U';
  const listingDecoded =
    raw.listingStatus === 'L'
      ? 'Listed Company'
      : raw.listingStatus === 'U'
      ? 'Unlisted Company'
      : undefined;
  if (!listingValid) {
    issues.push(
      createIssue(
        'listingStatus',
        'Listing Status (Pos 1)',
        `Listing status must be L (Listed) or U (Unlisted); found "${cleanSlice(raw.listingStatus)}".`
      )
    );
  }

  // 2. Industry Classification Code (pos 2–6)
  const industryRaw = normalized.length >= 6 ? normalized.slice(1, 6) : normalized.slice(1);
  const industryValid = /^\d{5}$/.test(raw.industryCode);
  const parsedYearNum = /^\d{4}$/.test(raw.incorporationYear) ? Number(raw.incorporationYear) : undefined;
  const industryInfo = industryValid
    ? lookupIndustryDivision(raw.industryCode, parsedYearNum)
    : null;
  if (!industryValid) {
    issues.push(
      createIssue(
        'industryCode',
        'Industry Code (Pos 2–6)',
        `Industry code must contain exactly five digits; found "${cleanSlice(industryRaw)}".`
      )
    );
  } else if (industryInfo && !industryInfo.entry) {
    warnings.push(
      createIssue(
        'industryCode',
        'Industry Code (Pos 2–6)',
        `Division ${raw.industryCode.slice(0, 2)} is not in the bundled NIC 2004/2008 division table. Verify against MCA master data.`,
        'warning'
      )
    );
  }

  // 3. State / Jurisdiction Code (pos 7–8)
  const stateRaw = normalized.length >= 8 ? normalized.slice(6, 8) : normalized.slice(6);
  const stateFormatValid = /^[A-Z]{2}$/.test(raw.stateCode);
  const stateEntry = stateFormatValid ? lookupStateCode(raw.stateCode) : null;
  const stateValid = Boolean(stateFormatValid && stateEntry);
  if (!stateFormatValid) {
    issues.push(
      createIssue(
        'stateCode',
        'State Code (Pos 7–8)',
        `State code must contain two letters; found "${cleanSlice(stateRaw)}".`
      )
    );
  } else if (!stateEntry) {
    issues.push(
      createIssue(
        'stateCode',
        'State Code (Pos 7–8)',
        `Unrecognised state or jurisdiction code "${raw.stateCode}".`
      )
    );
  } else if (stateEntry.historical && stateEntry.note) {
    warnings.push(
      createIssue('stateCode', 'State Code (Pos 7–8)', stateEntry.note, 'warning')
    );
  }

  // 4. Incorporation Year (pos 9–12)
  const yearRaw = normalized.length >= 12 ? normalized.slice(8, 12) : normalized.slice(8);
  const yearFormatValid = /^\d{4}$/.test(raw.incorporationYear);
  const yearValue = yearFormatValid ? Number(raw.incorporationYear) : undefined;
  const yearRangeValid =
    yearValue !== undefined && yearValue >= EARLIEST_INCORPORATION_YEAR && yearValue <= maxYear;
  const yearValid = Boolean(yearFormatValid && yearRangeValid);
  if (!yearFormatValid) {
    issues.push(
      createIssue(
        'incorporationYear',
        'Incorporation Year (Pos 9–12)',
        `Incorporation year must be a 4-digit year; found "${cleanSlice(yearRaw)}".`
      )
    );
  } else if (!yearRangeValid) {
    issues.push(
      createIssue(
        'incorporationYear',
        'Incorporation Year (Pos 9–12)',
        `Invalid incorporation year "${raw.incorporationYear}". Expected a year between ${EARLIEST_INCORPORATION_YEAR} and ${maxYear}.`
      )
    );
  }

  // 5. Company Ownership / Category Code (pos 13–15)
  const catRaw = normalized.length >= 15 ? normalized.slice(12, 15) : normalized.slice(12);
  const catFormatValid = /^[A-Z]{3}$/.test(raw.companyCategory);
  const catEntry = catFormatValid ? lookupCompanyCategory(raw.companyCategory) : null;
  const catValid = Boolean(catFormatValid && catEntry);
  if (!catFormatValid) {
    issues.push(
      createIssue(
        'companyCategory',
        'Ownership Code (Pos 13–15)',
        `Company category code must contain three letters; found "${cleanSlice(catRaw)}".`
      )
    );
  } else if (!catEntry) {
    issues.push(
      createIssue(
        'companyCategory',
        'Ownership Code (Pos 13–15)',
        `Unrecognised ownership or company category code "${raw.companyCategory}".`
      )
    );
  }

  // 6. ROC Registration Number (pos 16–21)
  const regRaw = normalized.length >= 21 ? normalized.slice(15, 21) : normalized.slice(15);
  const regValid = normalized.length === 21 && /^\d{6}$/.test(raw.registrationNumber);
  if (!regValid) {
    issues.push(
      createIssue(
        'registrationNumber',
        'Registration Number (Pos 16–21)',
        `Registration number must contain exactly six digits; found "${cleanSlice(regRaw)}".`
      )
    );
  }

  const segments: SegmentDetail[] = [
    {
      key: 'listingStatus',
      label: 'Listing Status',
      position: '1',
      rawValue: raw.listingStatus.trim() || '—',
      valid: listingValid,
      decoded: listingDecoded,
      error: listingValid ? undefined : 'Must be L or U',
    },
    {
      key: 'industryCode',
      label: 'Industry (NIC)',
      position: '2–6',
      rawValue: industryRaw || '—',
      valid: industryValid,
      decoded: industryInfo?.description,
      note: industryInfo?.note,
      error: industryValid ? undefined : 'Must be 5 digits',
    },
    {
      key: 'stateCode',
      label: 'State / UT',
      position: '7–8',
      rawValue: stateRaw || '—',
      valid: stateValid,
      decoded: stateEntry?.name,
      note: stateEntry?.rocHint,
      historical: stateEntry?.historical,
      error: stateValid ? undefined : stateFormatValid ? 'Unrecognised code' : 'Must be 2 letters',
    },
    {
      key: 'incorporationYear',
      label: 'Inc. Year',
      position: '9–12',
      rawValue: yearRaw || '—',
      valid: yearValid,
      decoded: yearValid ? `Incorporated ${yearValue}` : undefined,
      error: yearValid
        ? undefined
        : !yearFormatValid
        ? 'Must be 4 digits'
        : `Must be ${EARLIEST_INCORPORATION_YEAR}–${maxYear}`,
    },
    {
      key: 'companyCategory',
      label: 'Ownership / Type',
      position: '13–15',
      rawValue: catRaw || '—',
      valid: catValid,
      decoded: catEntry?.name,
      note: catEntry?.modernNote ?? catEntry?.description,
      error: catValid ? undefined : catFormatValid ? 'Unrecognised code' : 'Must be 3 letters',
    },
    {
      key: 'registrationNumber',
      label: 'ROC Reg. No.',
      position: '16–21',
      rawValue: regRaw || '—',
      valid: regValid,
      decoded: regValid ? `Sequential ROC number ${raw.registrationNumber}` : undefined,
      error: regValid ? undefined : 'Must be 6 digits',
    },
  ];

  const isValidFormat = normalized.length === 21 && issues.length === 0;

  return {
    id: `cin-${lineNumber}-${normalized}`,
    originalInput,
    normalized,
    type: 'CIN',
    isValidFormat,
    isDuplicate: false,
    lineNumber,
    segments,
    issues,
    warnings,
    summary: {
      listingStatus: listingDecoded,
      listingCode: listingValid ? raw.listingStatus : undefined,
      industryCode: industryValid ? raw.industryCode : undefined,
      industryDescription: industryInfo?.description,
      industryBasisNote: INDUSTRY_BASIS_DISCLAIMER,
      stateCode: stateValid ? raw.stateCode : undefined,
      stateName: stateEntry?.name,
      rocHint: stateEntry?.rocHint,
      incorporationYear: yearValid ? yearValue : undefined,
      companyCategoryCode: catValid ? raw.companyCategory : undefined,
      companyCategoryName: catEntry?.name,
      registrationNumber: regValid ? raw.registrationNumber : undefined,
    },
    verificationDisclaimer: MCA_FORMAT_DISCLAIMER,
  };
}

/**
 * Validates the official 8-character (AAA-9999) Indian LLPIN structure.
 * Deliberately does NOT extract state, year, listing status, or ownership,
 * because MCA LLPINs are sequential and do not encode those fields.
 */
export function validateLlpin(originalInput: string, lineNumber: number): DecodedIdentifierResult {
  const normalized = normalizeIdentifier(originalInput);
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (/\s/.test(normalized)) {
    issues.push(
      createIssue('format', 'Internal Whitespace', 'LLPIN must not contain internal spaces.')
    );
  }

  const parts = normalized.split('-');
  const hasHyphen = normalized.includes('-');
  const prefix = hasHyphen ? parts[0] ?? '' : normalized.slice(0, 3);
  const sequence = hasHyphen ? parts.slice(1).join('-') : normalized.slice(3);

  const prefixValid = /^[A-Z]{3}$/.test(prefix);
  const separatorValid = hasHyphen && parts.length === 2;
  const sequenceValid = /^\d{4}$/.test(sequence);

  if (!separatorValid) {
    issues.push(
      createIssue(
        'llpinSeparator',
        'Hyphen Separator',
        'Official MCA LLPIN format includes a single hyphen between the 3 letters and 4 digits (e.g., AAA-1234).'
      )
    );
  }
  if (!prefixValid) {
    issues.push(
      createIssue(
        'llpinPrefix',
        'Alphabetic Prefix (Pos 1–3)',
        `LLPIN must begin with exactly three uppercase letters (A–Z); found "${prefix || 'empty'}".`
      )
    );
  }
  if (!sequenceValid) {
    issues.push(
      createIssue(
        'llpinSequence',
        'Numeric Sequence (Last 4)',
        `LLPIN must end with exactly four digits; found "${sequence || 'empty'}".`
      )
    );
  }
  if (normalized.length !== 8 && hasHyphen) {
    issues.push(
      createIssue(
        'length',
        'Length',
        `LLPIN with hyphen must be 8 characters total in AAA-1234 format (received ${normalized.length}).`
      )
    );
  }

  const segments: SegmentDetail[] = [
    {
      key: 'llpinPrefix',
      label: 'Sequential Prefix',
      position: '1–3',
      rawValue: prefix || '—',
      valid: prefixValid,
      decoded: prefixValid ? '3-letter sequential series' : undefined,
      note: 'Does not encode state, industry, or ownership type.',
      error: prefixValid ? undefined : 'Must be 3 letters',
    },
    {
      key: 'llpinSeparator',
      label: 'Separator',
      position: '4',
      rawValue: hasHyphen ? '-' : 'Missing',
      valid: separatorValid,
      decoded: separatorValid ? 'Standard MCA hyphen separator' : undefined,
      error: separatorValid ? undefined : 'Expected single hyphen',
    },
    {
      key: 'llpinSequence',
      label: 'Serial Digits',
      position: '5–8',
      rawValue: sequence || '—',
      valid: sequenceValid,
      decoded: sequenceValid ? '4-digit sequential identifier' : undefined,
      note: 'Does not encode incorporation year.',
      error: sequenceValid ? undefined : 'Must be 4 digits',
    },
  ];

  const isValidFormat = issues.length === 0 && /^[A-Z]{3}-\d{4}$/.test(normalized);

  if (isValidFormat) {
    warnings.push(
      createIssue(
        'format',
        'MCA Lookup Required',
        'LLPINs do not encode state, incorporation year, listing status, or partner ownership. Retrieve official MCA LLP Master Data for those details.',
        'warning'
      )
    );
  }

  return {
    id: `llpin-${lineNumber}-${normalized}`,
    originalInput,
    normalized,
    type: 'LLPIN',
    isValidFormat,
    isDuplicate: false,
    lineNumber,
    segments,
    issues,
    warnings,
    summary: {
      llpinNote:
        'An LLPIN is a sequential identifier (AAA-1234) issued to Limited Liability Partnerships. Unlike a CIN, it does not encode state, industry, year, listing status, or ownership.',
    },
    verificationDisclaimer:
      'Structural format check only. Entity name, registered state, incorporation date, designated partners, and filing status require official MCA records.',
  };
}

/**
 * Decodes a single identifier (CIN, LLPIN, or unrecognized format).
 */
export function decodeSingleIdentifier(
  originalInput: string,
  lineNumber: number = 1,
  maxYear: number = getMaxIncorporationYear()
): DecodedIdentifierResult {
  const normalized = normalizeIdentifier(originalInput);
  const detected = detectIdentifierType(normalized);

  if (detected === 'CIN') {
    return validateCin(originalInput, lineNumber, maxYear);
  }
  if (detected === 'LLPIN') {
    return validateLlpin(originalInput, lineNumber);
  }

  return {
    id: `unk-${lineNumber}-${normalized}`,
    originalInput,
    normalized,
    type: 'UNKNOWN',
    isValidFormat: false,
    isDuplicate: false,
    lineNumber,
    segments: [],
    issues: [
      createIssue(
        'format',
        'Unrecognised Format',
        `Expected a 21-character CIN (e.g., L22210MH1995PLC084781) or an LLPIN in AAA-1234 format (received ${normalized.length} characters).`
      ),
    ],
    warnings: [],
    summary: {},
    verificationDisclaimer: MCA_FORMAT_DISCLAIMER,
  };
}

/**
 * Processes multiline raw input containing CINs, LLPINs, blank lines,
 * lowercase values, extra spaces, and duplicates.
 */
export function decodeBatch(rawInput: string, maxYear: number = getMaxIncorporationYear()): BatchDecodeOutput {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rawLines = rawInput.split(/\r?\n/);

  const seenLines = new Map<string, number>();
  const results: DecodedIdentifierResult[] = [];
  let blankLinesSkipped = 0;
  let duplicateCount = 0;
  let validCount = 0;
  let invalidCount = 0;
  let cinCount = 0;
  let llpinCount = 0;
  let unknownCount = 0;

  for (let idx = 0; idx < rawLines.length; idx++) {
    const line = rawLines[idx];
    const lineNumber = idx + 1;
    const normalized = normalizeIdentifier(line);
    if (!normalized) {
      blankLinesSkipped++;
      continue;
    }

    const decoded = decodeSingleIdentifier(line, lineNumber, maxYear);
    const firstSeenLine = seenLines.get(normalized);
    if (firstSeenLine !== undefined) {
      decoded.isDuplicate = true;
      decoded.duplicateOfLine = firstSeenLine;
      duplicateCount++;
    } else {
      seenLines.set(normalized, lineNumber);
    }

    if (decoded.isValidFormat) validCount++;
    else invalidCount++;

    if (decoded.type === 'CIN') cinCount++;
    else if (decoded.type === 'LLPIN') llpinCount++;
    else unknownCount++;

    results.push(decoded);
  }

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const summary: BatchDecodeSummary = {
    totalEntered: rawLines.length,
    nonEmptyCount: results.length,
    blankLinesSkipped,
    validCount,
    invalidCount,
    cinCount,
    llpinCount,
    unknownCount,
    duplicateCount,
    uniqueCount: seenLines.size,
    processingTimeMs: Math.max(0, Math.round((end - start) * 100) / 100),
  };

  return { results, summary };
}

/**
 * Formats a decoded result as a clean plain-text summary suitable for clipboard copy.
 */
export function formatResultText(result: DecodedIdentifierResult): string {
  const lines = [
    `Identifier: ${result.normalized}`,
    `Type: ${result.type}`,
    `Format Status: ${result.isValidFormat ? 'VALID FORMAT' : 'INVALID FORMAT'}`,
  ];

  if (result.isDuplicate && result.duplicateOfLine) {
    lines.push(`Duplicate: Yes (first appeared on line ${result.duplicateOfLine})`);
  }

  if (result.type === 'CIN' && result.segments.length > 0) {
    lines.push('Segments:');
    for (const seg of result.segments) {
      const value = seg.decoded ? `${seg.rawValue} -> ${seg.decoded}` : seg.rawValue;
      lines.push(`  - ${seg.label} (Pos ${seg.position}): ${value}${seg.error ? ` [Error: ${seg.error}]` : ''}`);
    }
  } else if (result.type === 'LLPIN') {
    lines.push(`Note: ${result.summary.llpinNote ?? ''}`);
  }

  if (result.issues.length > 0) {
    lines.push('Validation Errors:');
    for (const issue of result.issues) {
      lines.push(`  - ${issue.label}: ${issue.message}`);
    }
  }

  lines.push(`Disclaimer: ${result.verificationDisclaimer}`);
  return lines.join('\n');
}

/**
 * Neutralizes spreadsheet formula injection characters before CSV quoting.
 */
export function sanitizeCsvCell(value: string | number | boolean | undefined | null): string {
  const raw = value === undefined || value === null ? '' : String(value);
  const needsPrefix = /^[=+\-@\t\r]/.test(raw);
  const safe = needsPrefix ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildCsvContent(results: DecodedIdentifierResult[]): string {
  const headers = [
    'Line',
    'Normalized Identifier',
    'Type',
    'Format Status',
    'Duplicate',
    'Duplicate Of Line',
    'Listing Status',
    'Industry Code',
    'Industry Reference',
    'State Code',
    'State Name',
    'ROC Hint',
    'Incorporation Year',
    'Category Code',
    'Category Name',
    'ROC Reg Number',
    'Validation Errors',
    'Verification Note',
  ];

  const rows = results.map((r) => [
    r.lineNumber,
    r.normalized,
    r.type,
    r.isValidFormat ? 'VALID' : 'INVALID',
    r.isDuplicate ? 'Yes' : 'No',
    r.duplicateOfLine ?? '',
    r.summary.listingStatus ?? '',
    r.summary.industryCode ?? '',
    r.summary.industryDescription ?? '',
    r.summary.stateCode ?? '',
    r.summary.stateName ?? '',
    r.summary.rocHint ?? '',
    r.summary.incorporationYear ?? '',
    r.summary.companyCategoryCode ?? '',
    r.summary.companyCategoryName ?? '',
    r.summary.registrationNumber ?? '',
    r.issues.map((i) => `${i.label}: ${i.message}`).join(' | '),
    r.verificationDisclaimer,
  ]);

  return [headers.map(sanitizeCsvCell).join(','), ...rows.map((row) => row.map(sanitizeCsvCell).join(','))].join('\n');
}
