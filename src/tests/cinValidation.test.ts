import { describe, expect, it } from 'vitest';
import {
  buildCsvContent,
  decodeBatch,
  decodeSingleIdentifier,
  normalizeIdentifier,
  sanitizeCsvCell,
  validateCin,
  validateLlpin,
} from '../lib/validation/cinParser';
import { chunkTextDocument, retrieveRelevantChunks } from '../lib/research/retrieval';
import { sanitizeExternalUrl, sanitizeFilename } from '../lib/security';

describe('CINOVA CIN & LLPIN Validation Engine', () => {
  it('validates authoritative documented 21-character CINs', () => {
    const tcs = validateCin('L22210MH1995PLC084781', 1, 2026);
    expect(tcs.type).toBe('CIN');
    expect(tcs.isValidFormat).toBe(true);
    expect(tcs.issues).toHaveLength(0);
    expect(tcs.summary.listingStatus).toBe('Listed Company');
    expect(tcs.summary.stateCode).toBe('MH');
    expect(tcs.summary.stateName).toBe('Maharashtra');
    expect(tcs.summary.incorporationYear).toBe(1995);
    expect(tcs.summary.companyCategoryCode).toBe('PLC');
    expect(tcs.summary.registrationNumber).toBe('084781');

    const infosys = validateCin('L85110KA1981PLC013115', 2, 2026);
    expect(infosys.isValidFormat).toBe(true);
    expect(infosys.summary.stateName).toBe('Karnataka');
    expect(infosys.summary.incorporationYear).toBe(1981);

    const reliance = validateCin('L17110MH1973PLC019786', 3, 2026);
    expect(reliance.isValidFormat).toBe(true);

    const wipro = validateCin('L32102KA1945PLC020800', 4, 2026);
    expect(wipro.isValidFormat).toBe(true);
  });

  it('rejects incorrect-length CINs with explicit length error', () => {
    const shortCin = validateCin('U62011MH2021OPC12345', 1, 2026);
    expect(shortCin.isValidFormat).toBe(false);
    expect(shortCin.issues.some((i) => i.segment === 'length' && i.message.includes('21 characters'))).toBe(true);
  });

  it('normalizes lowercase CIN and leading/trailing whitespace', () => {
    expect(normalizeIdentifier('  l17110mh1973plc019786  ')).toBe('L17110MH1973PLC019786');
    const result = decodeSingleIdentifier('   l17110mh1973plc019786\t ', 1, 2026);
    expect(result.type).toBe('CIN');
    expect(result.isValidFormat).toBe(true);
    expect(result.normalized).toBe('L17110MH1973PLC019786');
  });

  it('flags invalid listing status (must be L or U)', () => {
    const res = validateCin('X72200DL2020PTC123456', 1, 2026);
    expect(res.isValidFormat).toBe(false);
    expect(res.issues.some((i) => i.segment === 'listingStatus')).toBe(true);
  });

  it('flags non-digit industry code characters', () => {
    const res = validateCin('U72A00MH2020PTC123456', 1, 2026);
    expect(res.isValidFormat).toBe(false);
    expect(res.issues.some((i) => i.segment === 'industryCode')).toBe(true);
  });

  it('flags unknown state/jurisdiction code', () => {
    const res = validateCin('U72200ZZ2020PTC123456', 1, 2026);
    expect(res.isValidFormat).toBe(false);
    expect(res.issues.some((i) => i.segment === 'stateCode' && i.message.includes('ZZ'))).toBe(true);
  });

  it('supports historical state aliases with warning note', () => {
    const odishaOld = validateCin('U72200OR2005PTC123456', 1, 2026);
    expect(odishaOld.isValidFormat).toBe(true);
    expect(odishaOld.warnings.some((w) => w.segment === 'stateCode')).toBe(true);
  });

  it('flags invalid incorporation years (future or malformed)', () => {
    const futureYear = validateCin('U72200MH2099PTC123456', 1, 2026);
    expect(futureYear.isValidFormat).toBe(false);
    expect(futureYear.issues.some((i) => i.segment === 'incorporationYear')).toBe(true);

    const alphaYear = validateCin('U72200MH20ABPTC123456', 1, 2026);
    expect(alphaYear.isValidFormat).toBe(false);
    expect(alphaYear.issues.some((i) => i.segment === 'incorporationYear')).toBe(true);
  });

  it('flags unknown company ownership/category code while accepting OPC', () => {
    const badCat = validateCin('U72200MH2020XYZ123456', 1, 2026);
    expect(badCat.isValidFormat).toBe(false);
    expect(badCat.issues.some((i) => i.segment === 'companyCategory')).toBe(true);

    const opc = validateCin('U72200MH2020OPC123456', 1, 2026);
    expect(opc.isValidFormat).toBe(true);
    expect(opc.summary.companyCategoryName).toBe('One Person Company');
  });

  it('flags invalid ROC registration number', () => {
    const badReg = validateCin('U72200MH2020PTC12AB56', 1, 2026);
    expect(badReg.isValidFormat).toBe(false);
    expect(badReg.issues.some((i) => i.segment === 'registrationNumber')).toBe(true);
  });

  it('validates format-correct LLPIN without extracting state/year/ownership', () => {
    const llpin = decodeSingleIdentifier('aab-1234', 1, 2026);
    expect(llpin.type).toBe('LLPIN');
    expect(llpin.isValidFormat).toBe(true);
    expect(llpin.normalized).toBe('AAB-1234');
    expect(llpin.summary.stateCode).toBeUndefined();
    expect(llpin.summary.incorporationYear).toBeUndefined();
    expect(llpin.summary.listingStatus).toBeUndefined();
    expect(llpin.summary.companyCategoryCode).toBeUndefined();
  });

  it('rejects malformed LLPINs with segment errors', () => {
    const missingHyphen = validateLlpin('AAB1234', 1);
    expect(missingHyphen.isValidFormat).toBe(false);
    expect(missingHyphen.issues.some((i) => i.segment === 'llpinSeparator')).toBe(true);

    const badDigits = validateLlpin('AAB-12A4', 1);
    expect(badDigits.isValidFormat).toBe(false);
    expect(badDigits.issues.some((i) => i.segment === 'llpinSequence')).toBe(true);
  });

  it('handles duplicates, blank lines, and mixed CIN + LLPIN batches', () => {
    const batch = decodeBatch(
      [
        'L22210MH1995PLC084781',
        '',
        '  l22210mh1995plc084781 ',
        'AAB-1234',
        'INVALID',
      ].join('\n'),
      2026
    );
    expect(batch.summary.nonEmptyCount).toBe(4);
    expect(batch.summary.blankLinesSkipped).toBe(1);
    expect(batch.summary.duplicateCount).toBe(1);
    expect(batch.summary.cinCount).toBe(2);
    expect(batch.summary.llpinCount).toBe(1);
    expect(batch.summary.unknownCount).toBe(1);
    expect(batch.results[1].isDuplicate).toBe(true);
    expect(batch.results[1].duplicateOfLine).toBe(1);
  });

  it('handles empty input cleanly', () => {
    const batch = decodeBatch('   \n\n\t  ', 2026);
    expect(batch.summary.nonEmptyCount).toBe(0);
    expect(batch.results).toHaveLength(0);
  });

  it('processes large batches (500 identifiers) quickly', () => {
    const lines = Array.from({ length: 500 }, (_, i) =>
      i % 2 === 0 ? 'L22210MH1995PLC084781' : `AAB-${String(i).padStart(4, '0')}`
    ).join('\n');
    const batch = decodeBatch(lines, 2026);
    expect(batch.summary.nonEmptyCount).toBe(500);
    expect(batch.summary.validCount).toBe(500);
    expect(batch.summary.processingTimeMs).toBeLessThan(2000);
  });

  it('protects CSV export against formula injection and sanitizes URLs/filenames', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    const batch = decodeBatch('L22210MH1995PLC084781', 2026);
    const csv = buildCsvContent(batch.results);
    expect(csv).toContain('L22210MH1995PLC084781');
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeExternalUrl('https://www.mca.gov.in')).toBe('https://www.mca.gov.in/');
    expect(sanitizeFilename('TCS Ltd / FY2025?')).toBe('TCS_Ltd_FY2025');
  });

  it('chunks documents and retrieves relevant passages for RAG Copilot', () => {
    const chunks = chunkTextDocument('Annual Report', 'Revenue grew sharply in FY2025. '.repeat(35));
    expect(chunks.length).toBeGreaterThan(1);
    const picked = retrieveRelevantChunks(
      [
        { id: '1', title: 'Directors', content: 'Board of directors appointed in 2024.', sourceTitle: 'Filing' },
        { id: '2', title: 'Financials', content: 'Consolidated revenue was INR 250000 crore.', sourceTitle: 'AR' },
        { id: '3', title: 'Risks', content: 'Currency fluctuation risk in overseas markets.', sourceTitle: 'AR' },
      ],
      'What was the revenue?',
      2
    );
    expect(picked[0].id).toBe('2');
  });
});
