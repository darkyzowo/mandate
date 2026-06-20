import { Router } from 'express';
import { unifyService } from '../services/UnifyEnrichmentService';
import { ClassifiedTrigger, FCAFirm } from '../types';

export const enrichRouter = Router();

enrichRouter.post('/cohort', async (req, res) => {
  try {
    const { trigger, firms } = req.body as {
      trigger: ClassifiedTrigger;
      firms: FCAFirm[];
    };

    if (!trigger || !Array.isArray(firms) || firms.length === 0) {
      return res.status(400).json({ error: 'Missing trigger or firms' });
    }

    const enriched = await unifyService.enrichCohort(trigger, firms);
    res.json({ firms: enriched });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
