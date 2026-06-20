import { Router } from 'express';
import { ZeroCRMService } from '../services/ZeroCRMService';

export const pushRouter = Router();
const svc = new ZeroCRMService();

pushRouter.post('/', async (req, res) => {
  try {
    const sequence = req.body;
    const result = await svc.pushPlay(sequence);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
