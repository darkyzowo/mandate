import { Router } from 'express';
import { FCARegisterService } from '../services/FCARegisterService';
import { ClassifiedTrigger } from '../types';

const FIRM_TYPE_MAP: Record<string, string[]> = {
  CONSUMER_DUTY: ['Insurance Intermediary', 'Payment Institution', 'Retail Investment Firm'],
  OP_RES: ['Bank', 'Building Society', 'Insurer'],
  DORA: ['Bank', 'Electronic Money Institution', 'Payment Institution'],
  APP_FRAUD: ['Payment Institution', 'Electronic Money Institution', 'Bank'],
  BASEL_31: ['Bank', 'Building Society'],
};

export const firmsRouter = Router();
const svc = new FCARegisterService();

firmsRouter.get('/', async (req, res) => {
  try {
    const triggerId = (req.query.trigger_id as string) ?? '';
    const firmTypes = FIRM_TYPE_MAP[triggerId] ?? ['Insurance Intermediary'];
    const firms = await svc.resolveFirmCohort(firmTypes);
    res.json(firms);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});
