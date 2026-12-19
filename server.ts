import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_MODELS = new Set(['gemini-4-hydrogen', 'gemini-3.5-flash-lite']);
const DEFAULT_MODEL = 'gemini-4-hydrogen';

function resolveModel(requested?: unknown): string {
  if (typeof requested === 'string' && ALLOWED_MODELS.has(requested)) {
    return requested;
  }
  return DEFAULT_MODEL;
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

async function runWithRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('timeout');
    if (retries > 0 && isTransient) {
      await new Promise((r) => setTimeout(r, 900));
      return runWithRetry(fn, retries - 1);
    }
    throw err;
  }
}

async function runInteractionWithFallback<T>(
  requestedModel: unknown,
  createFn: (modelName: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  const primary = resolveModel(requestedModel);
  try {
    const result = await runWithRetry(() => createFn(primary), 1);
    return { result, modelUsed: primary };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('timeout');
    if (isTransient && primary === 'gemini-4-hydrogen') {
      const fallback = 'gemini-3.5-flash-lite';
      const result = await runWithRetry(() => createFn(fallback), 1);
      return { result, modelUsed: fallback };
    }
    throw err;
  }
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
      ? 'Respond primarily in clear, student-friendly Hindi (Devanagari) while keeping standard scientific/technical terms understandable.'
      : lang === 'Hinglish'
      ? 'Respond in natural, easy-to-read Hinglish (Hindi written in Latin script mixed smoothly with English academic terms).'
      : 'Respond in clear, encouraging academic English.';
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

  // AI Connectivity Status
  app.get('/api/ai/status', (_req: Request, res: Response) => {
    const client = getGeminiClient();
    res.json({
      configured: Boolean(client),
      defaultModel: DEFAULT_MODEL,
      availableModels: Array.from(ALLOWED_MODELS),
      message: client
        ? 'Connected to server-side Gemini AI service.'
        : 'GEMINI_API_KEY is not configured in environment secrets. Core StudySprint tools remain fully usable offline.',
    });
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

  // 2. AI Study Assistant Chat (Multi-turn stateless context replay + difficulty level)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Study Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { messages, studentContext, subjectFocus, difficultyLevel, model } = req.body || {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const transcript = messages
        .slice(-14)
        .map((m: { role?: string; content?: string }) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content || ''}`)
        .join('\n\n');

      const levelInstruction =
        difficultyLevel === 'foundational'
          ? 'Explanation Depth: FOUNDATIONAL — explain from first principles using intuitive everyday analogies, small steps, and clear definitions.'
          : difficultyLevel === 'advanced'
          ? 'Explanation Depth: ADVANCED / EXAM-RIGOR — provide rigorous derivations, edge cases, formal notation, and exam-level problem-solving techniques.'
          : 'Explanation Depth: STANDARD — clear textbook-grade explanation with key formulas and a concise worked example.';

      const personalizationNote = getPersonalizationDirective(studentContext as Record<string, unknown>);
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction: `You are StudySprint AI Study Assistant. Tailor explanations clearly to the student's class (6-12), board, and subjects. ${levelInstruction}${personalizationNote} Use clean Markdown and readable equations. Never invent student performance facts not present in the context. If data is missing, say so plainly.\n\nStudent Context:\n${JSON.stringify(
            studentContext || {}
          )}\nSelected Subject Focus: ${subjectFocus || 'General'}`,
          input: `${transcript}\n\nRespond clearly to the student's latest message above.`,
        })
      );

      res.json({
        reply: interaction.output_text || '',
        model: resolveModel(model),
      });
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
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
