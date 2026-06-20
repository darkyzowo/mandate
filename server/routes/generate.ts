import { Router } from 'express';
import { SequenceGenerationService } from '../services/SequenceGenerationService';
import { PersonaType } from '../types';

export const generateRouter = Router();
const svc = new SequenceGenerationService();

generateRouter.post('/', async (req, res) => {
  try {
    const { trigger, vendorDescription, persona, firm } = req.body;
    if (!trigger || !vendorDescription || !persona || !firm) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    const sequence = await svc.generate(trigger, vendorDescription, persona as PersonaType, firm);
    res.json(sequence);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
