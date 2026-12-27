import {
  ResearchRequestSchema,
  runCompanyResearch,
  ServiceError,
} from '../server/geminiService';

type VercelReq = { method?: string; body?: unknown };
type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
};

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const parsed = ResearchRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid research request payload.',
      details: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  try {
    const report = await runCompanyResearch(parsed.data);
    res.status(200).json({ report });
  } catch (err) {
    const status = err instanceof ServiceError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unable to complete company research.';
    const code = err instanceof ServiceError ? err.code : 'INTERNAL_ERROR';
    res.status(status).json({ error: message, code });
  }
}
