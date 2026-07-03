import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// Get all available strategies (global + user's own)
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const strategies = await prisma.strategy.findMany({
      where: {
        OR: [
          { isGlobal: true },
          { authorId: userId }
        ]
      },
      orderBy: [{ isGlobal: 'desc' }, { createdAt: 'desc' }]
    });
    res.json(strategies);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create a new strategy
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { name, code } = req.body;
    const userId = req.user?.id;

    if (!name || !code) {
      return res.status(400).json({ error: 'Name and code are required' });
    }

    const strategy = await prisma.strategy.create({
      data: {
        name,
        code,
        isGlobal: false,
        authorId: userId
      }
    });

    res.status(201).json(strategy);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete a user's own strategy
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const strategyId = parseInt(req.params.id as string);

    const strategy = await prisma.strategy.findUnique({ where: { id: strategyId } });
    if (!strategy) {
      return res.status(404).json({ error: 'Strategy not found' });
    }
    if (strategy.isGlobal || strategy.authorId !== userId) {
      return res.status(403).json({ error: 'Cannot delete this strategy' });
    }

    await prisma.strategy.delete({ where: { id: strategyId } });
    res.json({ message: 'Strategy deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
