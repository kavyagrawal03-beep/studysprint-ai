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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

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

      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            'You are StudySprint AI academic strategist. Interpret free-text student goals honestly, recommend realistic subject priorities and weekly hours respecting daily available hours, and never invent missing grades or history. Be transparent about reasoning and missing info.',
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

  // 2. AI Study Assistant Chat (Multi-turn stateless context replay)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Study Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { messages, studentContext, subjectFocus, model } = req.body || {};
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const transcript = messages
        .slice(-14)
        .map((m: { role?: string; content?: string }) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content || ''}`)
        .join('\n\n');

      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction: `You are StudySprint AI Study Assistant. Tailor explanations clearly to the student's class, board, and subjects. Use clean Markdown and readable equations. Never invent student performance facts not present in the context. If data is missing, say so plainly.\n\nStudent Context:\n${JSON.stringify(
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

  // 3. AI Personal Study Planner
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
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            'You are StudySprint AI Personal Study Planner. Build realistic, student-approvable daily/weekly study recommendations grounded strictly in the provided logs, confidence ratings, upcoming exams, and available study hours. Explain which data points influenced each item.',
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
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            'You are StudySprint AI Performance Analyser. Distinguish clearly between recorded factual data and AI-generated interpretations. Never claim confidence ratings alone prove academic mastery. Cite exact numbers from the provided snapshot.',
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

  // 5. AI Test & Quiz Generator
  app.post('/api/ai/generate-quiz', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI Quiz Generator is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }

    try {
      const { studentClass, board, subjectName, chapter, topic, difficulty, count, format, model } =
        req.body || {};
      const qCount = Math.max(1, Math.min(15, Number(count) || 5));

      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            'You are StudySprint AI Assessment Author. Generate accurate, syllabus-aligned academic questions with unambiguous answer keys and explanations.',
          input: `Create ${qCount} ${difficulty || 'medium'} difficulty questions for Class ${
            studentClass || '11'
          } (${board || 'CBSE'}), Subject: ${subjectName || 'Science'}, Chapter: ${
            chapter || 'Core'
          }, Topic: ${topic || 'General'}. Requested format: ${
            format || 'mixed'
          }. Allowed types in output: "mcq" (4 options, correctIndex 0..3), "true_false" (2 options ["True","False"], correctIndex 0 or 1), "short" (concise answerKey), "long" (rubric answerKey).`,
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
      res.json({ quiz: data, model: resolveModel(model) });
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
      const { prompt, rubric, studentAnswer, maxMarks, model } = req.body || {};
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            'Provide constructive, transparent AI-assisted feedback on a student short/long answer. Always state rubric alignment and limitations clearly.',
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
      const { action, noteTitle, noteText, studentClass, model } = req.body || {};
      if (!noteText || typeof noteText !== 'string' || !noteText.trim()) {
        res.status(400).json({ error: 'Note text is empty. Write some notes first.' });
        return;
      }

      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction: `You are StudySprint AI Notes Companion for a Class ${
            studentClass || '11'
          } student. Never fabricate facts outside the topic.`,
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
      const { revisionSnapshot, topicForCards, subjectName, studentClass, model } = req.body || {};
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: resolveModel(model),
          store: false,
          system_instruction:
            'You are StudySprint AI Revision Coach. Recommend spaced-repetition priorities from actual student history, estimate topic mastery with explicit uncertainty, and generate crisp study flashcards when requested.',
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
