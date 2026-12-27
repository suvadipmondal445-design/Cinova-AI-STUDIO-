import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { decodeSingleIdentifier } from './src/lib/validation/cinParser';
import {
  ChatRequestSchema,
  isGeminiConfigured,
  ResearchRequestSchema,
  runCompanyResearch,
  runCopilotChat,
  ServiceError,
} from './server/geminiService';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health / config capability check (never exposes secrets)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    aiConfigured: isGeminiConfigured(),
  });
});

// Deterministic company identifier lookup & structural decoding endpoint
app.post('/api/company', (req: Request, res: Response) => {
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
  res.json({
    decoded,
    aiConfigured: isGeminiConfigured(),
    mcaLiveNote:
      'Direct live MCA portal scraping is not enabled in this standalone app. Structural decoding is deterministic; Company Intelligence uses grounded public web search or user-supplied documents.',
  });
});

// Grounded Company Intelligence research endpoint
app.post('/api/research', async (req: Request, res: Response) => {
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
    res.json({ report });
  } catch (err) {
    const status = err instanceof ServiceError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unable to complete company research.';
    const code = err instanceof ServiceError ? err.code : 'INTERNAL_ERROR';
    res.status(status).json({ error: message, code });
  }
});

// Grounded CINOVA Copilot chat endpoint
app.post('/api/chat', async (req: Request, res: Response) => {
  const parsed = ChatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid chat request payload.',
      details: parsed.error.issues.map((i) => i.message),
    });
    return;
  }

  try {
    const response = await runCopilotChat(parsed.data);
    res.json(response);
  } catch (err) {
    const status = err instanceof ServiceError ? err.status : 500;
    const message = err instanceof Error ? err.message : 'Unable to reach CINOVA Copilot.';
    const code = err instanceof ServiceError ? err.code : 'INTERNAL_ERROR';
    res.status(status).json({ error: message, code });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const distDir = path.resolve(__dirname, 'dist');

  if (process.env.NODE_ENV === 'production' && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`CINOVA server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CINOVA server:', err);
  process.exit(1);
});
