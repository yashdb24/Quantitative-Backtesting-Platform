import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { authenticateToken, AuthRequest } from '../middleware/auth.middleware';
import { getHistoricalData, alignTnxToStock } from '../services/yahoo.service';
import { BacktestingEngine, StockDataPoint } from '../engine/backtester';
import vm from 'vm';
import multer from 'multer';
import { parse } from 'csv-parse/sync';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/run', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const {
      ticker, startDate, endDate, strategyId, bitmask,
      normal_sl, normal_tp,
      trailing_sl_percent, trailing_tp_percent,
      atr_sl_multiplier, atr_tp_multiplier
    } = req.body;

    const userId = req.user?.id;

    if (!ticker || !startDate || !endDate || !strategyId || userId === undefined) {
      return res.status(400).json({ error: 'Missing required parameters' });
    }

    const strategy = await prisma.strategy.findUnique({ where: { id: Number(strategyId) } });
    if (!strategy) {
      return res.status(404).json({ error: 'Strategy not found' });
    }

    // Fetch stock data
    const stockData = await getHistoricalData(ticker, startDate, endDate);
    if (stockData.length === 0) {
      return res.status(400).json({ error: `No data found for ticker: ${ticker}` });
    }

    // Fetch ^TNX and align to same length as stock data
    const tnxRaw = await getHistoricalData('^TNX', startDate, endDate);
    const tnxData = alignTnxToStock(stockData, tnxRaw);

    // Execute strategy code in sandbox
    const sandbox = { data: JSON.parse(JSON.stringify(stockData)), console };
    vm.createContext(sandbox);

    let wrappedCode = strategy.code.trim();
    if (!wrappedCode.includes('hello(data)')) {
      wrappedCode += `\n\nhello(data);`;
    }

    try {
      vm.runInContext(wrappedCode, sandbox);
    } catch (err: any) {
      return res.status(400).json({ error: 'Error executing strategy code: ' + err.message });
    }

    const processedData = sandbox.data as StockDataPoint[];

    // Validate signals exist
    const hasSignals = processedData.some(d => d.signals !== undefined && d.signals !== 0);
    if (!hasSignals) {
      return res.status(400).json({ error: 'Strategy produced no trade signals. Check your strategy code.' });
    }

    // Run backtester with correct parameter names
    const engine = new BacktestingEngine(
      Number(bitmask) || 0,
      processedData,
      Number(normal_sl) || 0,
      Number(normal_tp) || 0,
      Number(trailing_sl_percent) || 0,
      Number(trailing_tp_percent) || 0,
      Number(atr_sl_multiplier) || 0,
      Number(atr_tp_multiplier) || 0,
      tnxData
    );

    const results = engine.start_backtest();

    // Save results
    const savedResult = await prisma.backtestResult.create({
      data: {
        ticker,
        strategy: strategy.name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        returnsPercent: results.returnsPercent,
        benchmarkReturn: results.benchmarkReturn,
        numTrades: results.numTrades,
        grossProfit: results.grossProfit,
        netProfit: results.netProfit,
        maxDrawdown: results.maxDrawdown,
        avgDrawdown: results.avgDrawdown,
        sharpeRatio: results.sharpeRatio,
        portfolioData: JSON.stringify(results.portfolioData),
        userId: userId
      }
    });

    res.json({ metrics: results, id: savedResult.id });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// CSV Upload endpoint
router.post('/csv', authenticateToken, upload.single('csv_file'), async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const { strategyId, bitmask, normal_sl, normal_tp, trailing_sl_percent, trailing_tp_percent, atr_sl_multiplier, atr_tp_multiplier } = req.body;

    if (!req.file || !strategyId || userId === undefined) {
      return res.status(400).json({ error: 'Missing required parameters (csv_file, strategyId)' });
    }

    const strategy = await prisma.strategy.findUnique({ where: { id: Number(strategyId) } });
    if (!strategy) {
      return res.status(404).json({ error: 'Strategy not found' });
    }

    // Parse CSV
    const csvContent = req.file.buffer.toString('utf-8');
    let records: any[];
    try {
      records = parse(csvContent, { columns: true, skip_empty_lines: true });
    } catch (err: any) {
      return res.status(400).json({ error: 'Invalid CSV format: ' + err.message });
    }

    // Normalize column names (case-insensitive)
    const stockData: StockDataPoint[] = records.map((row: any) => {
      const keys = Object.keys(row).reduce((acc: any, k) => {
        acc[k.toLowerCase()] = row[k];
        return acc;
      }, {});
      return {
        date: keys['date'] || keys['datetime'] || keys['timestamp'] || '',
        open: parseFloat(keys['open']) || 0,
        high: parseFloat(keys['high']) || 0,
        low: parseFloat(keys['low']) || 0,
        close: parseFloat(keys['close'] || keys['adj close'] || keys['adjclose']) || 0,
        volume: parseFloat(keys['volume']) || 0,
      };
    }).filter((d: StockDataPoint) => d.close > 0);

    if (stockData.length === 0) {
      return res.status(400).json({ error: 'CSV has no valid OHLCV data. Ensure columns: Date, Open, High, Low, Close, Volume' });
    }

    const startDate = stockData[0].date.split('T')[0];
    const endDate = stockData[stockData.length - 1].date.split('T')[0];

    // Fetch TNX for the date range
    const tnxRaw = await getHistoricalData('^TNX', startDate, endDate);
    const tnxData = alignTnxToStock(stockData, tnxRaw);

    // Execute strategy code
    const sandbox = { data: JSON.parse(JSON.stringify(stockData)), console };
    vm.createContext(sandbox);

    let wrappedCode = strategy.code.trim();
    if (!wrappedCode.includes('hello(data)')) {
      wrappedCode += `\n\nhello(data);`;
    }

    try {
      vm.runInContext(wrappedCode, sandbox);
    } catch (err: any) {
      return res.status(400).json({ error: 'Error executing strategy code: ' + err.message });
    }

    const processedData = sandbox.data as StockDataPoint[];

    const engine = new BacktestingEngine(
      Number(bitmask) || 0,
      processedData,
      Number(normal_sl) || 0,
      Number(normal_tp) || 0,
      Number(trailing_sl_percent) || 0,
      Number(trailing_tp_percent) || 0,
      Number(atr_sl_multiplier) || 0,
      Number(atr_tp_multiplier) || 0,
      tnxData
    );

    const results = engine.start_backtest();

    // Save results
    const savedResult = await prisma.backtestResult.create({
      data: {
        ticker: 'CSV Upload',
        strategy: strategy.name,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        returnsPercent: results.returnsPercent,
        benchmarkReturn: results.benchmarkReturn,
        numTrades: results.numTrades,
        grossProfit: results.grossProfit,
        netProfit: results.netProfit,
        maxDrawdown: results.maxDrawdown,
        avgDrawdown: results.avgDrawdown,
        sharpeRatio: results.sharpeRatio,
        portfolioData: JSON.stringify(results.portfolioData),
        userId: userId
      }
    });

    res.json({ metrics: results, id: savedResult.id });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

router.get('/history', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id;
    const history = await prisma.backtestResult.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
