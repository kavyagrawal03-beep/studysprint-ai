import express from 'express';
// Vercel's Node runtime resolves ESM imports by their emitted .js name.
import { createAiRouter } from '../../server/ai-routes.js';

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(createAiRouter());
app.use((_req, res) => {
  res.status(404).json({ error: 'Unknown AI endpoint.' });
});

export default app;
