import { decodeSingleIdentifier } from '../src/lib/validation/cinParser';
import { isGeminiConfigured } from '../server/geminiService';

type VercelReq = { method?: string; body?: Record<string, unknown> };
type VercelRes = {
  status: (code: number) => VercelRes;
  json: (data: unknown) => void;
};

export default function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed. Use POST.' });
    return;
  }

  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier : '';
  if (!identifier.trim()) {
    res.status(400).json({ error: 'Please provide a CIN or LLPIN identifier.' });
    return;
  }
  if (identifier.length > 64) {
    res.status(400).json({ error: 'Identifier exceeds maximum allowed length.' });
    return;
  }

  const decoded = decodeSingleIdentifier(identifier);
  res.status(200).json({
    decoded,
    aiConfigured: isGeminiConfigured(),
    mcaLiveNote:
      'Direct live MCA portal lookup is not configured in this standalone deployment. Structural decoding runs locally without AI.',
  });
}
