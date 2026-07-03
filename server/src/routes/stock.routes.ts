import { Router } from 'express';
import { getHistoricalData } from '../services/yahoo.service';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.get('/:ticker', authenticateToken, async (req, res) => {
  try {
    const { ticker } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate query parameters are required' });
    }

    const data = await getHistoricalData(ticker as string, startDate as any, endDate as any);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

export default router;
