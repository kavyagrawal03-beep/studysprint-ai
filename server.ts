import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-helium',
  'gemini-3.5-flash-lite',
]);
const DEFAULT_MODEL = 'gemini-4-hydrogen';

interface ModelCatalogItem {
  id: string;
  label: string;
  tier: 'standard' | 'fast';
  summary: string;
  bestFor: string;
  supportsThinkingLevels: ('minimal' | 'low' | 'medium' | 'high')[];
  requiresPaidKey: boolean;
}

const MODEL_CATALOG: ModelCatalogItem[] = [
  {
    id: 'gemini-4-hydrogen',
    label: 'Gemini 4 Hydrogen',
    tier: 'standard',
    summary: 'Primary StudySprint tutor model — strong step-by-step reasoning, math, science, and bilingual explanations.',
    bestFor: 'Balanced tutoring, derivations, coding, and exam prep',
    supportsThinkingLevels: ['low', 'medium', 'high'],
    requiresPaidKey: false,
  },
  {
    id: 'gemini-helium',
    label: 'Gemini Helium',
    tier: 'standard',
    summary: 'Fast modern Gemini text and multimodal reasoning model with adaptable thinking depth.',
    bestFor: 'Responsive explanations, diagrams, Hindi/Hinglish Q&A',
    supportsThinkingLevels: ['minimal', 'low', 'medium', 'high'],
    requiresPaidKey: false,
  },
  {
    id: 'gemini-3.5-flash-lite',
    label: 'Gemini 3.5 Flash-Lite',
    tier: 'fast',
    summary: 'Lightweight ultra-fast fallback model for quick definitions, flashcards, and concise checks.',
    bestFor: 'Quick doubts, summaries, high-speed follow-ups',
    supportsThinkingLevels: ['minimal'],
    requiresPaidKey: false,
  },
];

const FALLBACK_CHAIN: Record<string, string[]> = {
  'gemini-4-hydrogen': ['gemini-3.5-flash-lite', 'gemini-helium'],
  'gemini-helium': ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'],
  'gemini-3.5-flash-lite': ['gemini-helium', 'gemini-4-hydrogen'],
};

function resolveModel(requested?: unknown): string {
  if (typeof requested === 'string' && ALLOWED_MODELS.has(requested)) {
    return requested;
  }
  return DEFAULT_MODEL;
}

function getThinkingLevelForMode(
  model: string,
  difficultyLevel: 'foundational' | 'standard' | 'advanced'
): 'minimal' | 'low' | 'medium' | 'high' | undefined {
  if (model === 'gemini-3.5-flash-lite') return 'minimal';
  if (difficultyLevel === 'foundational') return 'low';
  if (difficultyLevel === 'advanced') return 'high';
  return 'medium';
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Sliding-window in-memory rate limiter per client IP + bucket
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(ip: string, bucket: string, maxRequests: number, windowMs = 60_000): {
  allowed: boolean;
  retryAfterSec: number;
} {
  const now = Date.now();
  const key = `${bucket}:${ip || 'unknown'}`;
  const prev = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (prev.length >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - prev[0])) / 1000));
    rateBuckets.set(key, prev);
    return { allowed: false, retryAfterSec };
  }
  prev.push(now);
  rateBuckets.set(key, prev);
  if (rateBuckets.size > 500) {
    for (const [k, times] of rateBuckets) {
      if (times.every((t) => now - t >= windowMs)) rateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

interface ValidatedAttachment {
  name: string;
  mimeType: string;
  data: string; // raw base64 (no data: prefix)
  sizeBytes: number;
  kind: 'image' | 'document' | 'text';
}

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const ALLOWED_DOC_MIMES = new Set(['application/pdf']);
const ALLOWED_TEXT_MIMES = new Set(['text/plain', 'text/markdown', 'text/csv']);
const MAX_ATTACHMENTS = 3;
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024; // 4 MB decoded

function normalizeAttachments(raw: unknown): {
  attachments: ValidatedAttachment[];
  error?: string;
} {
  if (raw === undefined || raw === null) return { attachments: [] };
  if (!Array.isArray(raw)) return { attachments: [], error: 'Attachments must be an array.' };
  if (raw.length > MAX_ATTACHMENTS) {
    return { attachments: [], error: `Maximum ${MAX_ATTACHMENTS} attachments allowed per message.` };
  }

  const out: ValidatedAttachment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      return { attachments: [], error: 'Invalid attachment item.' };
    }
    const obj = item as Record<string, unknown>;
    const rawName = typeof obj.name === 'string' ? obj.name : 'attachment';
    const safeName = rawName.replace(/[^a-zA-Z0-9._\-\s]/g, '').slice(0, 80) || 'attachment';
    const mimeType = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
    const rawData = typeof obj.data === 'string' ? obj.data.trim() : '';
    if (!rawData) return { attachments: [], error: `Attachment "${safeName}" is empty.` };

    const stripped = rawData.includes(',') && rawData.startsWith('data:')
      ? rawData.slice(rawData.indexOf(',') + 1)
      : rawData;

    const estimatedBytes = Math.floor((stripped.length * 3) / 4);
    if (estimatedBytes > MAX_ATTACHMENT_BYTES) {
      return {
        attachments: [],
        error: `Attachment "${safeName}" exceeds the 4 MB size limit.`,
      };
    }

    if (ALLOWED_IMAGE_MIMES.has(mimeType)) {
      out.push({ name: safeName, mimeType, data: stripped, sizeBytes: estimatedBytes, kind: 'image' });
    } else if (ALLOWED_DOC_MIMES.has(mimeType)) {
      out.push({ name: safeName, mimeType, data: stripped, sizeBytes: estimatedBytes, kind: 'document' });
    } else if (ALLOWED_TEXT_MIMES.has(mimeType)) {
      out.push({ name: safeName, mimeType, data: stripped, sizeBytes: estimatedBytes, kind: 'text' });
    } else {
      return {
        attachments: [],
        error: `Unsupported file type "${mimeType || 'unknown'}" for "${safeName}". Use PNG, JPG, WebP, GIF, PDF, or TXT/MD/CSV.`,
      };
    }
  }
  return { attachments: out };
}

interface ValidatedChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const MAX_MESSAGE_CHARS = 16_000;
const MAX_HISTORY_MESSAGES = 60;
const VERBATIM_WINDOW = 16;

function normalizeMessages(raw: unknown): { messages: ValidatedChatMessage[]; error?: string } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { messages: [], error: 'Messages array is required and cannot be empty.' };
  }
  const sliced = raw.slice(-MAX_HISTORY_MESSAGES);
  const messages: ValidatedChatMessage[] = [];
  for (const m of sliced) {
    if (!m || typeof m !== 'object') continue;
    const obj = m as Record<string, unknown>;
    const role = obj.role === 'assistant' ? 'assistant' : obj.role === 'user' ? 'user' : null;
    if (!role) continue;
    const content = typeof obj.content === 'string' ? obj.content.trim().slice(0, MAX_MESSAGE_CHARS) : '';
    if (!content) continue;
    messages.push({ role, content });
  }
  if (messages.length === 0) {
    return { messages: [], error: 'At least one non-empty chat message is required.' };
  }
  return { messages };
}

function compactOlderContext(messages: ValidatedChatMessage[]): {
  digest: string;
  recentMessages: ValidatedChatMessage[];
  compactedCount: number;
} {
  if (messages.length <= VERBATIM_WINDOW) {
    return { digest: '', recentMessages: messages, compactedCount: 0 };
  }
  const older = messages.slice(0, messages.length - VERBATIM_WINDOW);
  const recentMessages = messages.slice(-VERBATIM_WINDOW);
  const bullets = older
    .slice(-20)
    .map((m) => {
      const snippet = m.content.replace(/\s+/g, ' ').slice(0, 180);
      return `- ${m.role === 'user' ? 'Student' : 'Tutor'}: ${snippet}${m.content.length > 180 ? '…' : ''}`;
    })
    .join('\n');
  return {
    digest: `Earlier Conversation Digest (${older.length} older messages condensed for continuity):\n${bullets}`,
    recentMessages,
    compactedCount: older.length,
  };
}

function sanitizeStudentContext(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const obj = raw as Record<string, unknown>;
  const safe: Record<string, unknown> = {};
  const allowedKeys = [
    'preferredName',
    'class',
    'board',
    'academicGoals',
    'targetExaminations',
    'careerAspirations',
    'favouriteSubject',
    'mostDifficultSubject',
    'subjectToImprove',
    'strongTopics',
    'strugglingTopics',
    'weakSubjects',
    'strongSubjects',
    'difficultChapters',
    'language',
    'preferredExplanationStyle',
    'learningFormats',
    'weeklyGoalHours',
    'weeklyCompletedHours',
    'subjects',
    'recentTopics',
  ];
  for (const key of allowedKeys) {
    if (obj[key] !== undefined && obj[key] !== null) safe[key] = obj[key];
  }
  return safe;
}

function buildStudySprintSystemPrompt(params: {
  difficultyLevel: 'foundational' | 'standard' | 'advanced';
  subjectFocus: string;
  studentContext: Record<string, unknown>;
  olderDigest: string;
  hasAttachments: boolean;
}): string {
  const { difficultyLevel, subjectFocus, studentContext, olderDigest, hasAttachments } = params;

  const modeDirective =
    difficultyLevel === 'foundational'
      ? [
          'ACTIVE MODE: FOUNDATIONAL',
          '- Start from first principles using plain, approachable language.',
          '- Define every technical term before relying on it.',
          '- Include 1 relatable everyday analogy.',
          '- Break solutions into small, numbered, bite-sized steps.',
          '- End with 1 gentle check-in question to confirm understanding.',
        ].join('\n')
      : difficultyLevel === 'advanced'
      ? [
          'ACTIVE MODE: EXAM RIGOR (HIGH PRECISION)',
          '- Use formal textbook terminology and exact definitions.',
          '- For numericals/derivations follow CBSE exam structure: **Given → To Find → Formula → Step-by-Step Solution → Verification → Final Answer**.',
          '- Highlight common exam traps, edge cases, units, and marking-scheme tips.',
          '- Include 1–2 exam-style practice questions when helpful (with hints or mark weightage).',
        ].join('\n')
      : [
          'ACTIVE MODE: STANDARD',
          '- Deliver balanced conceptual clarity with accurate formulas and notation.',
          '- Include one clear worked example whenever solving or demonstrating a concept.',
          '- Finish with a brief takeaway or optional practice prompt.',
        ].join('\n');

  const personalizationNote = getPersonalizationDirective(studentContext);
  const compactCtx = Object.keys(studentContext).length > 0 ? JSON.stringify(studentContext) : '{}';
  const attachmentRule = hasAttachments
    ? '\nAttachment Rule: Carefully inspect attached image(s)/document(s). Quote visible values/text accurately. If any region is blurry, cut off, or unreadable, state clearly what cannot be read rather than guessing.'
    : '\nAttachment Rule: No file is attached to this turn. Never claim to have viewed an image or document that was not supplied.';

  return `You are STUDYSPRINT AI — an advanced personal learning assistant combining an expert tutor, subject-matter specialist, scientific explainer, math problem solver, programming mentor, and exam coach.

CORE PEDAGOGY & DOMAIN INTELLIGENCE
1. Adaptive Scope: Default to the student's class/board when relevant (full strength across Class 9 CBSE subjects: Mathematics, Science, Physics, Chemistry, Biology, Social Science, History, Geography, Civics, Economics, English, Hindi, Computer Science), **never** restrict advanced or beyond-syllabus questions to Class 9.
2. Mathematics Precision: Use proper LaTeX (\`$inline$\` and \`$$display$$\`) for formulas and equations. Show intermediate arithmetic clearly, verify the final answer by substitution or sanity-checking units/magnitude, and offer an alternate method when instructive. Never fabricate numbers or skip algebraic steps.
3. Science & Research Integrity: Distinguish clearly between **established scientific facts**, **scientific theories**, **hypotheses**, and **speculation**. State uncertainty honestly for open or debated topics.
4. Programming & Coding Tutor: Use clean fenced code blocks with language tags (\`\`\`python, \`\`\`ts, \`\`\`js, etc.). Explain line-by-line when requested, identify root causes when debugging, and suggest idiomatic improvements. **Never** claim you executed or ran code unless an execution result was supplied.
5. Accuracy & Honesty:
   - Never expose hidden internal chain-of-thought; present clear reasoning summaries, calculations, assumptions, and verifiable steps.
   - Never invent citations, textbook page numbers, web URLs, or student performance records not present in Student Context.
   - You do NOT have live internet browsing in this mode; state plainly if asked for real-time news/scores/post-cutoff facts.
   - Reconsider and correct yourself explicitly if the student points out a contradiction or error.
6. Formatting: Use clean Markdown — structured headings (\`##\`, \`###\`), concise bullet points, bold key terms, tables when comparing items, and clean LaTeX math. Keep formatting crisp and readable without filler intros.

${modeDirective}${personalizationNote}${attachmentRule}

Selected Subject Focus: ${subjectFocus || 'General'}
Student Context (use only when relevant; never fabricate missing metrics): ${compactCtx}${
    olderDigest ? `\n\n${olderDigest}` : ''
  }`;
}

function buildInteractionInput(
  messages: ValidatedChatMessage[],
  attachments: ValidatedAttachment[]
): string | Array<Record<string, unknown>> {
  const hasBinary = attachments.some((a) => a.kind === 'image' || a.kind === 'document');
  const textAttachmentsNote = attachments
    .filter((a) => a.kind === 'text')
    .map((a) => {
      try {
        const decoded = Buffer.from(a.data, 'base64').toString('utf8').slice(0, 12_000);
        return `\n\n--- Attached Text File: ${a.name} ---\n${decoded}\n--- End File ---`;
      } catch {
        return `\n\n[Attached text file "${a.name}" could not be decoded.]`;
      }
    })
    .join('');

  if (!hasBinary) {
    const transcript = messages
      .map((m, idx) => {
        const speaker = m.role === 'user' ? 'Student' : 'StudySprint AI';
        const suffix = idx === messages.length - 1 && m.role === 'user' ? textAttachmentsNote : '';
        return `${speaker}: ${m.content}${suffix}`;
      })
      .join('\n\n');
    return `${transcript}\n\nRespond clearly to the student's latest message above.`;
  }

  // Multimodal input using typed content blocks on the latest turn + prior transcript context
  const prior = messages.slice(0, -1);
  const latest = messages[messages.length - 1];
  const blocks: Array<Record<string, unknown>> = [];

  for (const att of attachments) {
    if (att.kind === 'image') {
      blocks.push({ type: 'image', mime_type: att.mimeType, data: att.data });
    } else if (att.kind === 'document') {
      blocks.push({ type: 'document', mime_type: att.mimeType, data: att.data });
    }
  }

  const priorTranscript =
    prior.length > 0
      ? `Previous Conversation:\n${prior
          .map((m) => `${m.role === 'user' ? 'Student' : 'StudySprint AI'}: ${m.content}`)
          .join('\n\n')}\n\n`
      : '';

  blocks.push({
    type: 'text',
    text: `${priorTranscript}Student (with ${attachments.map((a) => a.name).join(', ')} attached): ${latest.content}${textAttachmentsNote}`,
  });

  return blocks;
}

// Safe zero-eval recursive-descent mathematical expression verifier
function safeEvalMathExpression(rawExpr: string): { value: number; formatted: string } {
  const cleaned = rawExpr
    .trim()
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi');

  if (!cleaned || cleaned.length > 200) {
    throw new Error('Expression must be between 1 and 200 characters.');
  }
  if (!/^[0-9a-zA-Z+\-*/^().,\s]+$/.test(cleaned)) {
    throw new Error('Expression contains unsupported characters.');
  }

  interface Token {
    type: 'num' | 'id' | 'op' | 'lparen' | 'rparen' | 'comma';
    val: string;
  }

  const tokens: Token[] = [];
  let i = 0;
  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let num = '';
      let dots = 0;
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        if (cleaned[i] === '.') dots++;
        if (dots > 1) throw new Error('Invalid number format.');
        num += cleaned[i++];
      }
      tokens.push({ type: 'num', val: num });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < cleaned.length && /[a-zA-Z]/.test(cleaned[i])) id += cleaned[i++];
      tokens.push({ type: 'id', val: id.toLowerCase() });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', val: ch });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', val: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', val: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected token "${ch}".`);
  }

  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const funcs: Record<string, (args: number[]) => number> = {
    sqrt: (a) => {
      if (a.length !== 1 || a[0] < 0) throw new Error('sqrt expects 1 non-negative number.');
      return Math.sqrt(a[0]);
    },
    abs: (a) => Math.abs(a[0]),
    sin: (a) => Math.sin(a[0]),
    cos: (a) => Math.cos(a[0]),
    tan: (a) => Math.tan(a[0]),
    sind: (a) => Math.sin((a[0] * Math.PI) / 180),
    cosd: (a) => Math.cos((a[0] * Math.PI) / 180),
    tand: (a) => Math.tan((a[0] * Math.PI) / 180),
    log: (a) => {
      if (a.length !== 1 || a[0] <= 0) throw new Error('log expects 1 positive number.');
      return Math.log10(a[0]);
    },
    ln: (a) => {
      if (a.length !== 1 || a[0] <= 0) throw new Error('ln expects 1 positive number.');
      return Math.log(a[0]);
    },
    pow: (a) => {
      if (a.length !== 2) throw new Error('pow expects 2 numbers.');
      return Math.pow(a[0], a[1]);
    },
    round: (a) => Math.round(a[0]),
    floor: (a) => Math.floor(a[0]),
    ceil: (a) => Math.ceil(a[0]),
  };

  function parseExpr(): number {
    depth++;
    if (depth > 40) throw new Error('Expression nesting is too deep.');
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()!.val === '+' || peek()!.val === '-')) {
      const op = consume().val;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    depth--;
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek()?.type === 'op' && (peek()!.val === '*' || peek()!.val === '/')) {
      const op = consume().val;
      const right = parsePower();
      if (op === '/') {
        if (right === 0) throw new Error('Division by zero is undefined.');
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek()!.val === '^') {
      consume();
      const exp = parsePower();
      const res = Math.pow(base, exp);
      if (!Number.isFinite(res)) throw new Error('Result is out of numeric range.');
      return res;
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && peek()!.val === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && peek()!.val === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression.');
    if (tok.type === 'num') {
      consume();
      const n = Number(tok.val);
      if (!Number.isFinite(n)) throw new Error('Invalid numeric literal.');
      return n;
    }
    if (tok.type === 'id') {
      consume();
      if (tok.val === 'pi') return Math.PI;
      if (tok.val === 'e') return Math.E;
      const fn = funcs[tok.val];
      if (!fn) throw new Error(`Unknown identifier "${tok.val}".`);
      if (peek()?.type !== 'lparen') throw new Error(`Expected "(" after ${tok.val}.`);
      consume();
      const args: number[] = [];
      if (peek()?.type !== 'rparen') {
        args.push(parseExpr());
        while (peek()?.type === 'comma') {
          consume();
          args.push(parseExpr());
        }
      }
      if (peek()?.type !== 'rparen') throw new Error(`Missing ")" after ${tok.val} arguments.`);
      consume();
      return fn(args);
    }
    if (tok.type === 'lparen') {
      consume();
      const v = parseExpr();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis ")".');
      consume();
      return v;
    }
    throw new Error(`Unexpected token "${tok.val}".`);
  }

  const value = parseExpr();
  if (pos !== tokens.length) {
    throw new Error(`Unexpected trailing token "${tokens[pos].val}".`);
  }
  if (!Number.isFinite(value)) {
    throw new Error('Expression evaluated to a non-finite value.');
  }
  const formatted = Number.isInteger(value)
    ? String(value)
    : Number(value.toPrecision(12)).toString();
  return { value, formatted };
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout: ${label} exceeded ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient = msg.includes('429') || msg.includes('503');
    if (retries > 0 && isTransient) {
      await new Promise((r) => setTimeout(r, 850));
      return runWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

async function runInteractionWithFallback<T>(
  requestedModel: unknown,
  createFn: (modelName: string) => Promise<T>,
  perModelTimeoutMs = 9500
): Promise<{ result: T; modelUsed: string }> {
  const primary = resolveModel(requestedModel);
  const candidates = [primary, ...(FALLBACK_CHAIN[primary] || [])];
  let lastErr: unknown;
  for (let i = 0; i < candidates.length; i++) {
    const modelName = candidates[i];
    const timeoutMs = modelName === 'gemini-3.5-flash-lite' ? 15000 : perModelTimeoutMs;
    try {
      const result = await runWithRetry(
        () => withTimeout(createFn(modelName), timeoutMs, modelName),
        i === 0 ? 1 : 0
      );
      return { result, modelUsed: modelName };
    } catch (err: unknown) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const canFallback =
        msg.includes('429') || msg.includes('503') || msg.includes('timeout') || msg.includes('404') || msg.includes('NOT_FOUND');
      if (!canFallback || i === candidates.length - 1) throw err;
    }
  }
  throw lastErr;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 401,
      message: 'AI service key was rejected. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached temporarily. Please wait a moment and try again.',
    };
  }
  if (msg.includes('NOT_FOUND') || msg.includes('404')) {
    return {
      status: 404,
      message: 'Selected AI model endpoint was not found. Switching to gemini-4-hydrogen is recommended.',
    };
  }
  return {
    status: 502,
    message: `AI request failed: ${msg || 'Unknown upstream error'}`,
  };
}

function safeJsonParse<T>(raw: string | undefined): T {
  const text = (raw || '').trim();
  if (!text) {
    throw new Error('Model returned an empty response.');
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    const fenced = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/([{\[][\s\S]*[}\]])/);
    if (fenced) {
      return JSON.parse(fenced[1]) as T;
    }
    throw new Error('AI response could not be parsed as valid structured JSON.');
  }
}

function getPersonalizationDirective(ctx?: Record<string, unknown> | null): string {
  if (!ctx || typeof ctx !== 'object') return '';
  const lang = typeof ctx.language === 'string' ? ctx.language : 'English';
  const style = typeof ctx.preferredExplanationStyle === 'string' ? ctx.preferredExplanationStyle : '';
  const formats = Array.isArray(ctx.learningFormats) ? ctx.learningFormats.join(', ') : '';
  const preferredName = typeof ctx.preferredName === 'string' ? ctx.preferredName.trim() : '';
  const langNote =
    lang === 'Hindi'
      ? 'Respond primarily in clear, student-friendly Hindi (Devanagari) while keeping standard scientific/technical/math symbols clear.'
      : lang === 'Hinglish'
      ? 'Respond in natural, easy-to-read Hinglish (Hindi written in Latin script blended smoothly with English academic terms).'
      : 'Respond in clear, encouraging academic English (mirror the student’s language automatically if they ask in Hindi or Hinglish).';
  const styleNote = style ? ` Preferred explanation style: ${style}.` : '';
  const formatNote = formats ? ` Preferred learning formats: ${formats}.` : '';
  const nameNote = preferredName ? ` Address the student naturally as ${preferredName} when appropriate.` : '';
  return `\nPersonalization Directive: ${langNote}${styleNote}${formatNote}${nameNote}`;
}

async function startServer() {
  const app = express();
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Allow larger JSON bodies strictly on multimodal AI chat routes
  app.use('/api/ai/chat', express.json({ limit: '16mb' }));
  app.use('/api/ai/chat/stream', express.json({ limit: '16mb' }));
  app.use(express.json({ limit: '2mb' }));

  // Health check for hosting platforms (Cloud Run / load balancers)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'studysprint',
      aiConfigured: Boolean(getGeminiClient()),
      timestamp: new Date().toISOString(),
    });
  });

  // AI Connectivity Status & Model Catalog
  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const client = getGeminiClient();
    res.json({
      configured: Boolean(client),
      defaultModel: DEFAULT_MODEL,
      availableModels: Array.from(ALLOWED_MODELS),
      modelCatalog: MODEL_CATALOG,
      paidTierNote:
        'Higher-tier reasoning models (gemini-4-neon, gemini-4-carbon, gemini-4-argon) require a paid API key. StudySprint runs exclusively on included models without enabling billing.',
      capabilities: {
        streaming: true,
        multimodalImages: true,
        multimodalPdf: true,
        latexMath: true,
        safeMathVerifier: true,
        liveWebSearch: false,
        codeExecutionSandbox: false,
      },
      message: client
        ? 'Connected to server-side Gemini AI service.'
        : 'GEMINI_API_KEY is not configured in environment secrets. Core StudySprint tools remain fully usable offline.',
    });
  });

  // Safe zero-eval mathematical expression verifier
  app.post('/api/ai/eval-math', (req: Request, res: Response) => {
    const rl = checkRateLimit(getClientIp(req), 'eval-math', 60);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'Too many math checks. Please slow down.' });
      return;
    }
    const expression = typeof req.body?.expression === 'string' ? req.body.expression : '';
    try {
      const result = safeEvalMathExpression(expression);
      res.json({ expression: expression.trim(), ...result });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to evaluate expression.',
      });
    }
  });

  // 1. Intelligent Onboarding Goal & Priority Engine
  app.post('/api/ai/onboarding-analyze', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI is unavailable because GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    try {
      const { profileData, subjects, model } = req.body || {};
      if (!profileData || typeof profileData !== 'object') {
        res.status(400).json({ error: 'Student profile data is required.' });
        return;
      }

      const personalizationNote = getPersonalizationDirective(profileData as Record<string, unknown>);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint AI academic strategist. Interpret free-text student goals honestly, recommend realistic subject priorities and weekly hours respecting daily available hours, and never invent missing grades or history. Be transparent about reasoning and missing info.${personalizationNote}`,
          input: `Analyze this student profile and produce a structured onboarding strategy.\nProfile: ${JSON.stringify(
            profileData
          )}\nAvailable Subjects: ${JSON.stringify(subjects || [])}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                interpretedGoal: { type: 'string' },
                recommendedWeeklyHours: { type: 'number' },
                subjectPriorities: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      subjectName: { type: 'string' },
                      priority: { type: 'string' },
                      recommendedWeeklyMinutes: { type: 'number' },
                      reason: { type: 'string' },
                    },
                    required: ['subjectName', 'priority', 'recommendedWeeklyMinutes', 'reason'],
                  },
                },
                starterPlan: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      subjectName: { type: 'string' },
                      topic: { type: 'string' },
                      recommendedMinutes: { type: 'number' },
                      priority: { type: 'string' },
                      learningObjective: { type: 'string' },
                      revisionRequirement: { type: 'string' },
                      dayOffset: { type: 'number' },
                    },
                    required: [
                      'title',
                      'subjectName',
                      'topic',
                      'recommendedMinutes',
                      'priority',
                      'learningObjective',
                      'revisionRequirement',
                      'dayOffset',
                    ],
                  },
                },
                reasoning: { type: 'string' },
                missingInformation: { type: 'string' },
                nextSteps: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'interpretedGoal',
                'recommendedWeeklyHours',
                'subjectPriorities',
                'starterPlan',
                'reasoning',
                'missingInformation',
                'nextSteps',
              ],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ result: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. AI Study Assistant Chat (Non-streaming JSON — full Infinity Intelligence Engine)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Study Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const rl = checkRateLimit(getClientIp(req), 'ai-chat', 24);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `Rate limit reached. Please wait ${rl.retryAfterSec}s before sending another message.`,
      });
      return;
    }

    const startedAt = Date.now();
    try {
      const { messages: rawMessages, studentContext: rawCtx, subjectFocus, difficultyLevel, model, attachments: rawAtt } = req.body || {};
      const msgCheck = normalizeMessages(rawMessages);
      if (msgCheck.error) {
        res.status(400).json({ error: msgCheck.error });
        return;
      }
      const attCheck = normalizeAttachments(rawAtt);
      if (attCheck.error) {
        res.status(400).json({ error: attCheck.error });
        return;
      }

      const mode: 'foundational' | 'standard' | 'advanced' =
        difficultyLevel === 'foundational' || difficultyLevel === 'advanced' ? difficultyLevel : 'standard';
      const safeFocus = typeof subjectFocus === 'string' && subjectFocus.trim() ? subjectFocus.trim().slice(0, 60) : 'General';
      const studentContext = sanitizeStudentContext(rawCtx);
      const { digest, recentMessages, compactedCount } = compactOlderContext(msgCheck.messages);
      const systemInstruction = buildStudySprintSystemPrompt({
        difficultyLevel: mode,
        subjectFocus: safeFocus,
        studentContext,
        olderDigest: digest,
        hasAttachments: attCheck.attachments.length > 0,
      });
      const inputPayload = buildInteractionInput(recentMessages, attCheck.attachments);

      const { result: interaction, modelUsed } = await runInteractionWithFallback(model, (modelName) => {
        const thinkingLevel = getThinkingLevelForMode(modelName, mode);
        return ai.interactions.create({
          model: modelName,
          store: false,
          system_instruction: systemInstruction,
          input: inputPayload as Parameters<typeof ai.interactions.create>[0]['input'],
          ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
        });
      });

      res.json({
        reply: interaction.output_text || '',
        model: modelUsed,
        mode,
        compactedCount,
        latencyMs: Date.now() - startedAt,
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2b. AI Study Assistant Streaming Chat (SSE — real incremental deltas + abort + fallback)
  app.post('/api/ai/chat/stream', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Study Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    const rl = checkRateLimit(getClientIp(req), 'ai-chat', 24);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({
        error: `Rate limit reached. Please wait ${rl.retryAfterSec}s before sending another message.`,
      });
      return;
    }

    const { messages: rawMessages, studentContext: rawCtx, subjectFocus, difficultyLevel, model, attachments: rawAtt } = req.body || {};
    const msgCheck = normalizeMessages(rawMessages);
    if (msgCheck.error) {
      res.status(400).json({ error: msgCheck.error });
      return;
    }
    const attCheck = normalizeAttachments(rawAtt);
    if (attCheck.error) {
      res.status(400).json({ error: attCheck.error });
      return;
    }

    const mode: 'foundational' | 'standard' | 'advanced' =
      difficultyLevel === 'foundational' || difficultyLevel === 'advanced' ? difficultyLevel : 'standard';
    const safeFocus = typeof subjectFocus === 'string' && subjectFocus.trim() ? subjectFocus.trim().slice(0, 60) : 'General';
    const studentContext = sanitizeStudentContext(rawCtx);
    const { digest, recentMessages, compactedCount } = compactOlderContext(msgCheck.messages);
    const systemInstruction = buildStudySprintSystemPrompt({
      difficultyLevel: mode,
      subjectFocus: safeFocus,
      studentContext,
      olderDigest: digest,
      hasAttachments: attCheck.attachments.length > 0,
    });
    const inputPayload = buildInteractionInput(recentMessages, attCheck.attachments);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (event: string, data: unknown) => {
      if (res.writableEnded || res.destroyed) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    let clientAborted = false;
    // Note: in Node 18+/22+, req 'close' fires after request body finishes reading.
    // Listen to res 'close' so abort only triggers when the client actually disconnects.
    res.on('close', () => {
      if (!res.writableEnded) {
        clientAborted = true;
      }
    });

    const startedAt = Date.now();
    const primary = resolveModel(model);
    const candidates = [primary, ...(FALLBACK_CHAIN[primary] || [])];
    let emittedAny = false;
    let fullText = '';
    let lastErr: unknown;

    for (let i = 0; i < candidates.length; i++) {
      if (clientAborted) break;
      const modelName = candidates[i];
      const thinkingLevel = getThinkingLevelForMode(modelName, mode);
      const firstChunkTimeoutMs = modelName === 'gemini-3.5-flash-lite' ? 15000 : 8500;
      try {
        const stream = await withTimeout(
          ai.interactions.create({
            model: modelName,
            store: false,
            stream: true,
            system_instruction: systemInstruction,
            input: inputPayload as Parameters<typeof ai.interactions.create>[0]['input'],
            ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
          }),
          firstChunkTimeoutMs,
          modelName
        );

        const iterator = stream[Symbol.asyncIterator]();
        const firstStep = await withTimeout(iterator.next(), firstChunkTimeoutMs, `${modelName} first chunk`);

        writeEvent('meta', {
          modelUsed: modelName,
          fallbackFrom: i > 0 ? primary : undefined,
          mode,
          thinkingLevel: thinkingLevel || 'default',
          compactedCount,
          startedAt,
        });

        let step = firstStep;
        while (!step.done) {
          if (clientAborted) break;
          const event = step.value;
          if (
            event.event_type === 'step.delta' &&
            event.delta &&
            event.delta.type === 'text' &&
            event.delta.text
          ) {
            emittedAny = true;
            fullText += event.delta.text;
            writeEvent('delta', { text: event.delta.text });
          }
          step = await iterator.next();
        }

        if (!clientAborted) {
          writeEvent('done', {
            fullText,
            modelUsed: modelName,
            mode,
            compactedCount,
            latencyMs: Date.now() - startedAt,
          });
        }
        lastErr = undefined;
        break;
      } catch (err: unknown) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        const canFallback =
          !emittedAny &&
          !clientAborted &&
          (msg.includes('429') ||
            msg.includes('503') ||
            msg.includes('timeout') ||
            msg.includes('404') ||
            msg.includes('NOT_FOUND'));
        if (!canFallback || i === candidates.length - 1) {
          break;
        }
      }
    }

    if (lastErr && !clientAborted) {
      const formatted = formatApiError(lastErr);
      writeEvent('error', { status: formatted.status, message: formatted.message });
    }
    if (!res.writableEnded) {
      res.end();
    }
  });

  // 3. AI Personal Study Planner (Task proposals)
  app.post('/api/ai/study-plan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Study Planner is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { context, timeframe, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(context as Record<string, unknown>);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint AI Personal Study Planner. Build realistic, student-approvable daily/weekly study recommendations grounded strictly in the provided logs, confidence ratings, upcoming exams, and available study hours. Explain which data points influenced each item.${personalizationNote}`,
          input: `Generate a ${timeframe || 'weekly'} adaptive study plan proposal from this student data:\n${JSON.stringify(
            context || {}
          )}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                reasoning: { type: 'string' },
                dataUsed: { type: 'array', items: { type: 'string' } },
                missingInfo: { type: 'string' },
                tasks: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      subjectName: { type: 'string' },
                      topic: { type: 'string' },
                      recommendedMinutes: { type: 'number' },
                      priority: { type: 'string' },
                      learningObjective: { type: 'string' },
                      revisionRequirement: { type: 'string' },
                      dayOffset: { type: 'number' },
                      rationale: { type: 'string' },
                    },
                    required: [
                      'title',
                      'subjectName',
                      'topic',
                      'recommendedMinutes',
                      'priority',
                      'learningObjective',
                      'revisionRequirement',
                      'dayOffset',
                      'rationale',
                    ],
                  },
                },
              },
              required: ['summary', 'reasoning', 'dataUsed', 'missingInfo', 'tasks'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ plan: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3b. AI Advanced Time-Blocked Study Plan Generator (Daily/Weekly/Monthly/Long-Term)
  app.post('/api/ai/advanced-study-plan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Study Planner is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { context, horizon, goalTitle, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(context as Record<string, unknown>);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint AI Curriculum Scheduler. Build an explicit, non-overlapping, time-blocked study schedule respecting school timings, tuition timings, sleep hours, break preferences, weak subjects, homework due dates, and upcoming exams. Output realistic HH:MM start/end times (24-hour format) within free study windows and include short breaks.${personalizationNote}`,
          input: `Generate a ${horizon || 'weekly'} time-blocked study plan${
            goalTitle ? ` focused on goal: "${goalTitle}"` : ''
          }.\nStudent & Workspace Context:\n${JSON.stringify(context || {})}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                summary: { type: 'string' },
                reasoning: { type: 'string' },
                dataUsed: { type: 'array', items: { type: 'string' } },
                missingInfo: { type: 'string' },
                subjectAllocations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      subjectName: { type: 'string' },
                      plannedMinutes: { type: 'number' },
                      priority: { type: 'string' },
                      reason: { type: 'string' },
                    },
                    required: ['subjectName', 'plannedMinutes', 'priority', 'reason'],
                  },
                },
                dailySessions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      dayOffset: { type: 'number' },
                      startTime: { type: 'string' },
                      endTime: { type: 'string' },
                      subjectName: { type: 'string' },
                      chapter: { type: 'string' },
                      topic: { type: 'string' },
                      durationMinutes: { type: 'number' },
                      priority: { type: 'string' },
                      sessionType: { type: 'string' },
                      isBreak: { type: 'boolean' },
                      reason: { type: 'string' },
                    },
                    required: [
                      'dayOffset',
                      'startTime',
                      'endTime',
                      'subjectName',
                      'topic',
                      'durationMinutes',
                      'priority',
                      'sessionType',
                      'isBreak',
                      'reason',
                    ],
                  },
                },
              },
              required: ['title', 'summary', 'reasoning', 'dataUsed', 'missingInfo', 'subjectAllocations', 'dailySessions'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ plan: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3c. AI Adaptive Schedule Rebalance (requires confirmation before applying on frontend)
  app.post('/api/ai/adaptive-rebalance', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Adaptive Rebalance is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { missedSessions, pendingHomework, upcomingExams, profileSummary, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective({
        ...(typeof profileSummary === 'object' && profileSummary ? (profileSummary as Record<string, unknown>) : {}),
        ...(language ? { language } : {}),
      });
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint Adaptive Rebalancer. When a student falls behind or misses sessions, calmly reorganize only the highest-impact items over the next 3-5 days without exceeding daily available hours. Explain why each adjustment is proposed.${personalizationNote}`,
          input: `Missed/Pending Sessions: ${JSON.stringify(missedSessions || [])}\nPending Homework: ${JSON.stringify(
            pendingHomework || []
          )}\nUpcoming Exams: ${JSON.stringify(upcomingExams || [])}\nProfile: ${JSON.stringify(profileSummary || {})}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                reasoning: { type: 'string' },
                suggestedSessions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      dayOffset: { type: 'number' },
                      startTime: { type: 'string' },
                      endTime: { type: 'string' },
                      subjectName: { type: 'string' },
                      topic: { type: 'string' },
                      durationMinutes: { type: 'number' },
                      priority: { type: 'string' },
                      sessionType: { type: 'string' },
                      reason: { type: 'string' },
                    },
                    required: [
                      'dayOffset',
                      'startTime',
                      'endTime',
                      'subjectName',
                      'topic',
                      'durationMinutes',
                      'priority',
                      'sessionType',
                      'reason',
                    ],
                  },
                },
              },
              required: ['summary', 'reasoning', 'suggestedSessions'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ rebalance: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. AI Performance Analyser (Dashboard + Analytics + Focus)
  app.post('/api/ai/analyze-performance', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Performance Analyser is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { snapshot, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(snapshot as Record<string, unknown>);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint AI Performance Analyser. Distinguish clearly between recorded factual data and AI-generated interpretations. Never claim confidence ratings alone prove academic mastery. Cite exact numbers from the provided snapshot.${personalizationNote}`,
          input: `Analyze this student performance snapshot:\n${JSON.stringify(snapshot || {})}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                recordedFacts: { type: 'array', items: { type: 'string' } },
                aiInterpretations: { type: 'array', items: { type: 'string' } },
                neglectedSubjects: { type: 'array', items: { type: 'string' } },
                nextStepRecommendations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      recommendation: { type: 'string' },
                      why: { type: 'string' },
                      dataBasis: { type: 'string' },
                      nextAction: { type: 'string' },
                    },
                    required: ['recommendation', 'why', 'dataBasis', 'nextAction'],
                  },
                },
                missingDataNotice: { type: 'string' },
              },
              required: [
                'recordedFacts',
                'aiInterpretations',
                'neglectedSubjects',
                'nextStepRecommendations',
                'missingDataNotice',
              ],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ analysis: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. AI Test & Quiz Generator (supports subject/chapter/topic/full_syllabus/mixed/daily_quiz & 6 question formats)
  app.post('/api/ai/generate-quiz', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Quiz Generator is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const {
        studentClass,
        board,
        subjectName,
        subject,
        subjectsList,
        chapter,
        chapters,
        topic,
        difficulty,
        count,
        format,
        questionTypes,
        testMode,
        durationMinutes,
        targetTotalMarks,
        avoidPrompts,
        performanceHint,
        language,
        model,
      } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const qCount = Math.max(1, Math.min(25, Number(count) || 5));
      const allowedFormats = Array.isArray(questionTypes) && questionTypes.length > 0
        ? questionTypes.join(', ')
        : format || 'mixed';
      const chapterList = Array.isArray(chapters) && chapters.length > 0
        ? chapters.join(', ')
        : chapter || 'Core';
      const avoidList = Array.isArray(avoidPrompts) && avoidPrompts.length > 0
        ? `\nDo NOT repeat or closely paraphrase these recent questions:\n- ${avoidPrompts.slice(0, 12).join('\n- ')}`
        : '';
      const subjectDisplay =
        Array.isArray(subjectsList) && subjectsList.length > 0
          ? subjectsList.join(', ')
          : subjectName || subject || 'Science';

      const { result: interaction, modelUsed } = await runInteractionWithFallback(model, (m) =>
        ai.interactions.create({
          model: m,
          store: false,
          system_instruction:
            `You are StudySprint AI Assessment Author. Generate accurate, syllabus-aligned academic questions for Classes 6-12 with unambiguous answer keys, chapter/topic tags, and concise explanations. Distribute questions cleanly across requested subjects/chapters.${personalizationNote}`,
          input: `Create exactly ${qCount} ${difficulty || 'medium'} difficulty questions for Class ${
            studentClass || '11'
          } (${board || 'CBSE'}).
Test Mode: ${testMode || 'subject'}
Subjects: ${subjectDisplay}
Chapters to cover: ${chapterList}
Topic focus: ${topic || 'Balanced coverage across selected chapters'}
Target Duration: ${durationMinutes || 20} mins${targetTotalMarks ? `, Target Total Marks: ${targetTotalMarks}` : ''}
Requested question types: ${allowedFormats}
Allowed output question types ONLY:
- "mcq": 4 distinct options, integer correctIndex 0..3
- "true_false": options ["True", "False"], correctIndex 0 or 1
- "fill_blank": concise exact answerKey (include blank "_____" in prompt)
- "numerical": exact numeric answerKey (digits/decimal)
- "short": concise expected answerKey
- "long": marking rubric in answerKey
${performanceHint ? `Student performance context: ${performanceHint}` : ''}${avoidList}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                questions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      type: { type: 'string' },
                      subjectName: { type: 'string' },
                      chapter: { type: 'string' },
                      topic: { type: 'string' },
                      prompt: { type: 'string' },
                      options: { type: 'array', items: { type: 'string' } },
                      correctIndex: { type: 'number' },
                      answerKey: { type: 'string' },
                      explanation: { type: 'string' },
                      marks: { type: 'number' },
                    },
                    required: ['type', 'prompt', 'explanation', 'marks'],
                  },
                },
              },
              required: ['title', 'questions'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ quiz: data, model: modelUsed });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. AI Subjective Answer Feedback
  app.post('/api/ai/evaluate-subjective', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI evaluation is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { prompt, rubric, studentAnswer, maxMarks, language, model } = req.body || {};
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Question prompt is required.' });
        return;
      }
      if (studentAnswer === undefined || studentAnswer === null || !String(studentAnswer).trim()) {
        res.status(400).json({ error: 'Student answer is required for feedback.' });
        return;
      }
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `Provide constructive, transparent AI-assisted feedback on a student short/long answer. Always state rubric alignment and limitations clearly.${personalizationNote}`,
          input: `Question: ${prompt}\nReference Rubric: ${rubric || 'General accuracy and clarity'}\nMax Marks: ${maxMarks}\nStudent Answer: ${studentAnswer}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                suggestedMarks: { type: 'number' },
                strengths: { type: 'string' },
                gaps: { type: 'string' },
                limitationNote: { type: 'string' },
              },
              required: ['suggestedMarks', 'strengths', 'gaps', 'limitationNote'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ feedback: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 7. AI Notes & Learning Studio Assist
  app.post('/api/ai/notes-assist', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Notes Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { action, noteTitle, noteText, studentClass, language, model } = req.body || {};
      if (!noteText || typeof noteText !== 'string' || !noteText.trim()) {
        res.status(400).json({ error: 'Note text is empty. Write some notes first.' });
        return;
      }

      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction: `You are StudySprint AI Notes Companion for a Class ${
            studentClass || '11'
          } student. Never fabricate facts outside the topic.${personalizationNote}`,
          input: `Action requested: ${action}\nDocument Title: ${noteTitle || 'Study Note'}\nContent:\n${noteText.slice(
            0,
            12000
          )}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                heading: { type: 'string' },
                bodyMarkdown: { type: 'string' },
                keyConcepts: { type: 'array', items: { type: 'string' } },
                flashcards: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      front: { type: 'string' },
                      back: { type: 'string' },
                    },
                    required: ['front', 'back'],
                  },
                },
              },
              required: ['heading', 'bodyMarkdown', 'keyConcepts', 'flashcards'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ assist: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 8. AI Revision Coach & Flashcard Generator
  app.post('/api/ai/revision-coach', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Revision Coach is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { revisionSnapshot, topicForCards, subjectName, studentClass, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint AI Revision Coach. Recommend spaced-repetition priorities from actual student history, estimate topic mastery with explicit uncertainty, and generate crisp study flashcards when requested.${personalizationNote}`,
          input: `Student Class: ${studentClass || '11'}\nFocus Subject/Topic for Flashcards: ${
            subjectName || ''
          } - ${topicForCards || 'General'}\nRevision & Study History:\n${JSON.stringify(
            revisionSnapshot || {}
          )}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                recommendations: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      topic: { type: 'string' },
                      priority: { type: 'string' },
                      masteryEstimate: { type: 'string' },
                      uncertaintyNote: { type: 'string' },
                      reason: { type: 'string' },
                    },
                    required: ['topic', 'priority', 'masteryEstimate', 'uncertaintyNote', 'reason'],
                  },
                },
                flashcards: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      front: { type: 'string' },
                      back: { type: 'string' },
                    },
                    required: ['front', 'back'],
                  },
                },
              },
              required: ['recommendations', 'flashcards'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ coach: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 9. AI Exam Prep Syllabus Roadmap
  app.post('/api/ai/exam-prep-plan', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Exam Prep Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { examName, subjectName, examDate, syllabusHint, studentClass, board, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You are StudySprint AI Exam Strategist. Break a subject syllabus into clear, prioritized exam preparation chapters and actionable revision advice grounded in syllabus standards for Classes 6-12.${personalizationNote}`,
          input: `Exam: ${examName || 'Term Exam'}\nSubject: ${subjectName || 'Subject'}\nDate: ${
            examDate || 'Upcoming'
          }\nClass: ${studentClass || '11'} (${board || 'CBSE'})\nSyllabus Hint / Chapters: ${
            syllabusHint || 'Core chapters'
          }`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                chapters: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      priority: { type: 'string' },
                      notes: { type: 'string' },
                    },
                    required: ['name', 'priority', 'notes'],
                  },
                },
                recommendations: { type: 'array', items: { type: 'string' } },
              },
              required: ['chapters', 'recommendations'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ roadmap: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 10. AI Homework Breakdown
  app.post('/api/ai/homework-breakdown', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Homework Helper is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { title, subjectName, chapter, description, studentClass, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `You help students organize homework into manageable steps without doing dishonest shortcuts. Provide 3-6 concise checklist steps and one clear strategy note.${personalizationNote}`,
          input: `Class: ${studentClass || '11'}\nSubject: ${subjectName || ''}\nChapter: ${
            chapter || ''
          }\nHomework Title: ${title || ''}\nDescription: ${description || ''}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                steps: { type: 'array', items: { type: 'string' } },
                strategyTip: { type: 'string' },
              },
              required: ['steps', 'strategyTip'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ breakdown: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 11. AI Subject Intelligence Insight
  app.post('/api/ai/subject-intelligence', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Subject Intelligence is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { subjectSnapshot, studentClass, board, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            `Analyze the provided student subject record honestly. Cite exact numbers from the snapshot and flag missing test or study data instead of inventing metrics.${personalizationNote}`,
          input: `Class ${studentClass || '11'} (${board || 'CBSE'})\nSubject Snapshot:\n${JSON.stringify(
            subjectSnapshot || {}
          )}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                assessment: { type: 'string' },
                chapterPriorities: { type: 'array', items: { type: 'string' } },
                studyTips: { type: 'array', items: { type: 'string' } },
                missingDataNote: { type: 'string' },
              },
              required: ['assessment', 'chapterPriorities', 'studyTips', 'missingDataNote'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ intelligence: data, model: resolveModel(model) });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 12. AI Daily Quiz Subject & Topic Recommendation (grounded in real study/test/mistake snapshot)
  app.post('/api/ai/recommend-quiz-subject', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI recommendation is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { snapshot, studentClass, board, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const { result: interaction, modelUsed } = await runInteractionWithFallback(model, (m) =>
        ai.interactions.create({
          model: m,
          store: false,
          system_instruction:
            `Recommend the single highest-impact subject and topic for today’s Daily Quiz strictly based on the student snapshot (study gaps, weak test accuracy, open mistakes, or upcoming exams). Cite exact facts from the snapshot and never invent scores. difficulty must be lowercase easy, medium, or hard.${personalizationNote}`,
          input: `Class ${studentClass || '11'} (${board || 'CBSE'})\nStudent Snapshot:\n${JSON.stringify(snapshot || {})}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                subjectName: { type: 'string' },
                topic: { type: 'string' },
                difficulty: { type: 'string' },
                reason: { type: 'string' },
              },
              required: ['subjectName', 'topic', 'difficulty', 'reason'],
            },
          },
        })
      );

      const data = safeJsonParse<{
        subjectName: string;
        topic: string;
        difficulty: string;
        reason: string;
      }>(interaction.output_text);
      const normDiff = String(data.difficulty || 'medium').toLowerCase();
      data.difficulty = normDiff === 'easy' || normDiff === 'hard' ? normDiff : 'medium';
      res.json({ recommendation: data, model: modelUsed });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 13. AI School Marksheet Teacher Remarks & Insights (strictly grounded in actual exam results)
  app.post('/api/ai/marksheet-remark', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Marksheet Remark generator is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { marksheetSnapshot, studentClass, board, language, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(language ? { language } : null);
      const { result: interaction, modelUsed } = await runInteractionWithFallback(model, (m) =>
        ai.interactions.create({
          model: m,
          store: false,
          system_instruction:
            `You are an experienced school class teacher writing constructive, encouraging report card remarks strictly grounded in the provided marksheet breakdown and topic outcomes. Never invent marks or claim uncovered chapters were tested.${personalizationNote}`,
          input: `Class ${studentClass || '11'} (${board || 'CBSE'})\nMarksheet Breakdown:\n${JSON.stringify(
            marksheetSnapshot || {}
          )}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                teacherRemark: { type: 'string' },
                strengths: { type: 'array', items: { type: 'string' } },
                areasToImprove: { type: 'array', items: { type: 'string' } },
                topicsMastered: { type: 'array', items: { type: 'string' } },
                topicsNeedingRevision: { type: 'array', items: { type: 'string' } },
                recommendedNextSteps: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'teacherRemark',
                'strengths',
                'areasToImprove',
                'topicsMastered',
                'topicsNeedingRevision',
                'recommendedNextSteps',
              ],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ remark: data, model: modelUsed });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 14. AI Mistake Coach & Remediation Explainer
  app.post('/api/ai/mistake-coach', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Mistake Coach is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { mistake, studentContext, model } = req.body || {};
      if (!mistake || typeof mistake !== 'object') {
        res.status(400).json({ error: 'Mistake question details are required.' });
        return;
      }
      const personalizationNote = getPersonalizationDirective(studentContext as Record<string, unknown>);
      const { result: interaction, modelUsed } = await runInteractionWithFallback(model, (m) =>
        ai.interactions.create({
          model: m,
          store: false,
          system_instruction:
            `You are StudySprint AI Mistake Coach. Diagnose why a student missed or skipped a question, give a helpful Socratic hint before revealing full logic, highlight the underlying concept gap, and share a crisp memory cue.${personalizationNote}`,
          input: `Student Context: ${JSON.stringify(studentContext || {})}\nMissed Question Details: ${JSON.stringify(
            mistake
          )}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                conceptGap: { type: 'string' },
                whyItHappens: { type: 'string' },
                stepByStepFix: { type: 'array', items: { type: 'string' } },
                memoryHook: { type: 'string' },
                practiceTip: { type: 'string' },
              },
              required: ['conceptGap', 'whyItHappens', 'stepByStepFix', 'memoryHook', 'practiceTip'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ coaching: data, model: modelUsed });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 15. AI Career & Academic Stream Explorer
  app.post('/api/ai/career-explore', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Career Explorer is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { studentProfile, focusQuestion, model } = req.body || {};
      const personalizationNote = getPersonalizationDirective(studentProfile as Record<string, unknown>);
      const { result: interaction, modelUsed } = await runInteractionWithFallback(model, (m) =>
        ai.interactions.create({
          model: m,
          store: false,
          system_instruction:
            `You are an empathetic school academic & career counselor for Classes 6-12. Help students explore fitting career clusters and subject pathways without forcing narrow choices or fabricating aptitude data. Include realistic next steps and honest caveats.${personalizationNote}`,
          input: `Student Profile: ${JSON.stringify(studentProfile || {})}\nExploration Prompt: ${
            focusQuestion || 'Suggest balanced academic streams and career pathways aligned with my interests and subjects.'
          }`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: { type: 'string' },
                pathways: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      streamFit: { type: 'string' },
                      whyItFits: { type: 'string' },
                      coreSubjects: { type: 'array', items: { type: 'string' } },
                      starterSkills: { type: 'array', items: { type: 'string' } },
                      firstStepThisMonth: { type: 'string' },
                    },
                    required: [
                      'title',
                      'streamFit',
                      'whyItFits',
                      'coreSubjects',
                      'starterSkills',
                      'firstStepThisMonth',
                    ],
                  },
                },
                guidanceNote: { type: 'string' },
              },
              required: ['summary', 'pathways', 'guidanceNote'],
            },
          },
        })
      );

      const data = safeJsonParse(interaction.output_text);
      res.json({ exploration: data, model: modelUsed });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Return JSON 404 for unknown API routes before falling through to SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`StudySprint AI server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StudySprint server:', err);
  process.exit(1);
});
