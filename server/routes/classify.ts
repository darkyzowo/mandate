import { Router } from 'express';
import { TriggerClassificationService } from '../services/TriggerClassificationService';

export const classifyRouter = Router();
const svc = new TriggerClassificationService();

classifyRouter.post('/', async (req, res) => {
  try {
    const items = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: 'Expected array' });
    const classified = await svc.classify(items);
    res.json(classified);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
