import type { CompanyReport, EvidenceChunk } from '../../types/cinova';

const STOP_WORDS = new Set([
  'the', 'is', 'at', 'which', 'on', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'for',
  'with', 'as', 'by', 'from', 'that', 'this', 'it', 'its', 'are', 'was', 'were', 'be',
  'been', 'being', 'has', 'have', 'had', 'do', 'does', 'did', 'about', 'what', 'who',
  'how', 'why', 'when', 'where', 'can', 'could', 'tell', 'me', 'give', 'explain', 'company',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * Splits long plain-text user documents into overlapping chunks for RAG retrieval.
 */
export function chunkTextDocument(
  title: string,
  text: string,
  sourceTitle: string = 'User-supplied document',
  maxChunkChars: number = 700,
  overlapChars: number = 100
): EvidenceChunk[] {
  const cleaned = text.replace(/\r\n/g, '\n').trim();
  if (!cleaned) return [];

  const chunks: EvidenceChunk[] = [];
  let cursor = 0;
  let index = 1;

  while (cursor < cleaned.length) {
    let end = Math.min(cursor + maxChunkChars, cleaned.length);
    if (end < cleaned.length) {
      const lastParagraph = cleaned.lastIndexOf('\n\n', end);
      const lastSentence = cleaned.lastIndexOf('. ', end);
      if (lastParagraph > cursor + maxChunkChars * 0.4) {
        end = lastParagraph;
      } else if (lastSentence > cursor + maxChunkChars * 0.4) {
        end = lastSentence + 1;
      }
    }

    const slice = cleaned.slice(cursor, end).trim();
    if (slice) {
      chunks.push({
        id: `doc-${index}-${slice.length}`,
        title: `${title} (Part ${index})`,
        content: slice,
        sourceTitle,
        pageNumber: `Chunk ${index}`,
      });
      index++;
    }

    if (end >= cleaned.length) break;
    cursor = Math.max(end - overlapChars, cursor + 1);
  }

  return chunks;
}

/**
 * Builds structured retrieval chunks from a generated CompanyReport so
 * CINOVA Copilot retrieves only the most relevant evidence per question.
 */
export function buildReportEvidenceChunks(report: CompanyReport): EvidenceChunk[] {
  const chunks: EvidenceChunk[] = [];

  if (report.decodedIdentity) {
    const d = report.decodedIdentity;
    const summaryText =
      d.type === 'CIN'
        ? `Identifier ${d.normalized} (CIN). Format status: ${d.isValidFormat ? 'Valid' : 'Invalid'}. Listing status: ${d.summary.listingStatus ?? 'N/A'}. State: ${d.summary.stateName ?? 'N/A'} (${d.summary.stateCode ?? ''}). Incorporation year: ${d.summary.incorporationYear ?? 'N/A'}. Category: ${d.summary.companyCategoryName ?? 'N/A'} (${d.summary.companyCategoryCode ?? ''}). Industry NIC code: ${d.summary.industryCode ?? 'N/A'} (${d.summary.industryDescription ?? 'N/A'}). ROC hint: ${d.summary.rocHint ?? 'N/A'}. Note: ${d.verificationDisclaimer}`
        : `Identifier ${d.normalized} (${d.type}). Format status: ${d.isValidFormat ? 'Valid' : 'Invalid'}. Note: ${d.verificationDisclaimer}`;

    chunks.push({
      id: 'identity-decoded',
      title: 'Decoded Corporate Identifier (CIN/LLPIN)',
      content: summaryText,
      sourceTitle: 'CINOVA Structural Validation Engine',
      publicationDate: report.generatedAt,
    });
  }

  if (report.overview || report.whatCompanyDoes) {
    chunks.push({
      id: 'overview',
      title: 'Company Overview & Core Business',
      content: `${report.overview}\n\nWhat the company does: ${report.whatCompanyDoes}\nIndustry: ${report.industry}\nBusiness model: ${report.businessModel}`,
      sourceTitle: report.sources[0]?.title ?? 'Company Intelligence Report',
      sourceUrl: report.sources[0]?.url,
      publicationDate: report.generatedAt,
    });
  }

  if (report.mainBusinessActivities.length > 0 || report.productsAndServices.length > 0) {
    chunks.push({
      id: 'activities-products',
      title: 'Business Activities, Products & Services',
      content: `Main activities: ${report.mainBusinessActivities.join('; ') || 'Not available'}.\nProducts & services: ${report.productsAndServices.join('; ') || 'Not available'}.`,
      sourceTitle: report.sources[0]?.title ?? 'Company Intelligence Report',
      sourceUrl: report.sources[0]?.url,
      publicationDate: report.generatedAt,
    });
  }

  if (report.financials.available && report.financials.points.length > 0) {
    const lines = report.financials.points.map(
      (p) =>
        `${p.period} (${p.basis ?? 'Unspecified'}): Revenue ${p.revenueCr !== null ? `${p.revenueCr} ${p.currency ?? report.financials.unit}` : 'Not available'}, Net Profit ${p.netProfitCr !== null ? `${p.netProfitCr} ${p.currency ?? report.financials.unit}` : 'Not available'} [Source: ${p.sourceTitle}]`
    );
    chunks.push({
      id: 'financials',
      title: 'Financial Performance & Trends',
      content: `${report.financials.summary}\n${lines.join('\n')}`,
      sourceTitle: report.financials.points[0]?.sourceTitle ?? 'Retrieved Financial Disclosures',
      sourceUrl: report.financials.points[0]?.sourceUrl,
      publicationDate: report.generatedAt,
    });
  } else {
    chunks.push({
      id: 'financials-unavailable',
      title: 'Financial Performance Status',
      content: report.financials.summary || 'Financial figures are not available from the retrieved sources.',
      sourceTitle: 'Company Intelligence Report',
      publicationDate: report.generatedAt,
    });
  }

  if (report.directors.length > 0) {
    chunks.push({
      id: 'directors',
      title: 'Directors & Management',
      content: report.directors
        .map(
          (d) =>
            `${d.name} — ${d.role}${d.din ? ` (DIN: ${d.din})` : ''}${d.appointmentDate ? `, appointed ${d.appointmentDate}` : ''}${d.sourceTitle ? ` [Source: ${d.sourceTitle}]` : ''}`
        )
        .join('\n'),
      sourceTitle: report.directors[0]?.sourceTitle ?? 'Company Filings / Retrieved Sources',
      publicationDate: report.generatedAt,
    });
  }

  report.historicalDevelopments.forEach((evt, idx) => {
    chunks.push({
      id: `history-${idx}`,
      title: `Historical Event (${evt.year}): ${evt.title}`,
      content: `${evt.date ? `${evt.date} — ` : ''}${evt.title} (${evt.category}): ${evt.description}`,
      sourceTitle: evt.sourceTitle ?? 'Retrieved Historical Sources',
      sourceUrl: evt.sourceUrl,
      publicationDate: evt.date ?? evt.year,
    });
  });

  if (report.corporateFilings.length > 0) {
    chunks.push({
      id: 'filings',
      title: 'Important Corporate Filings',
      content: report.corporateFilings
        .map((f) => `${f.formType ? `[${f.formType}] ` : ''}${f.title}${f.date ? ` (${f.date})` : ''}: ${f.summary}`)
        .join('\n'),
      sourceTitle: 'Retrieved Corporate Filings',
      sourceUrl: report.corporateFilings[0]?.sourceUrl,
      publicationDate: report.corporateFilings[0]?.date,
    });
  }

  if (report.expansionsAndAcquisitions.length > 0) {
    chunks.push({
      id: 'expansions',
      title: 'Expansions & Acquisitions',
      content: report.expansionsAndAcquisitions.join('\n'),
      sourceTitle: report.sources[0]?.title ?? 'Company Intelligence Report',
      publicationDate: report.generatedAt,
    });
  }

  if (report.risks.length > 0) {
    chunks.push({
      id: 'risks',
      title: 'Noteworthy Risks & Limitations',
      content: report.risks.join('\n'),
      sourceTitle: 'Company Intelligence Risk Notes',
      publicationDate: report.generatedAt,
    });
  }

  // Append any extra custom chunks (e.g. user-uploaded/pasted filings)
  for (const extra of report.evidenceChunks) {
    if (!chunks.some((c) => c.id === extra.id)) {
      chunks.push(extra);
    }
  }

  return chunks;
}

/**
 * Ranks and retrieves the top K evidence chunks relevant to a user's question
 * using lightweight term-frequency overlap with field-title boosting.
 */
export function retrieveRelevantChunks(
  chunks: EvidenceChunk[],
  question: string,
  topK: number = 6
): EvidenceChunk[] {
  if (chunks.length <= topK) return chunks;

  const queryTokens = tokenize(question);
  if (queryTokens.length === 0) return chunks.slice(0, topK);

  const scored = chunks.map((chunk) => {
    const titleTokens = new Set(tokenize(chunk.title));
    const bodyTokens = tokenize(chunk.content);
    const freq = new Map<string, number>();
    for (const token of bodyTokens) {
      freq.set(token, (freq.get(token) ?? 0) + 1);
    }

    let score = 0;
    for (const q of queryTokens) {
      if (titleTokens.has(q)) score += 4;
      const tf = freq.get(q) ?? 0;
      if (tf > 0) score += 1 + Math.log(1 + tf);
    }

    // Always gently boost core identity/overview chunk for grounding
    if (chunk.id === 'identity-decoded' || chunk.id === 'overview') {
      score += 0.75;
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((entry) => entry.chunk);
}
