import './load-env';
import express from 'express';
import cors from 'cors';
import { feedRouter } from './routes/feed';
import { classifyRouter } from './routes/classify';
import { firmsRouter } from './routes/firms';
import { generateRouter } from './routes/generate';
import { enrichRouter } from './routes/enrich';
import { pushRouter } from './routes/push';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/feed', feedRouter);
app.use('/api/classify', classifyRouter);
app.use('/api/firms', firmsRouter);
app.use('/api/generate', generateRouter);
app.use('/api/enrich', enrichRouter);
app.use('/api/push', pushRouter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT ?? 3001;
const llmProvider = process.env.LLM_PROVIDER?.toLowerCase() === 'anthropic' ? 'anthropic' : 'cursor';
app.listen(PORT, () => {
  console.log(`Mandate server running on :${PORT}`);
  console.log(`LLM provider: ${llmProvider}`);
});
