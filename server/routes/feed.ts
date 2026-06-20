import { Router } from 'express';
import { RegulatoryFeedService } from '../services/RegulatoryFeedService';

export const feedRouter = Router();
const svc = new RegulatoryFeedService();

feedRouter.get('/', async (_req, res) => {
  try {
    const items = await svc.fetchFeed();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: String(err), fallback_used: false });
  }
});
