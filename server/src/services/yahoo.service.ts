import yahooFinance from 'yahoo-finance2';
import { StockDataPoint } from '../engine/backtester';

export const getHistoricalData = async (ticker: string, period1: string, period2: string): Promise<StockDataPoint[]> => {
  try {
    const queryOptions = { period1, period2, interval: '1d' as const };
    const result = await yahooFinance.historical(ticker, queryOptions) as any[];
    
    return result
      .filter((d: any) => d.close != null && !isNaN(d.close) && d.close > 0)
      .map((d: any) => ({
        date: (d.date instanceof Date ? d.date : new Date(d.date)).toISOString(),
        open: d.open || 0,
        high: d.high || 0,
        low: d.low || 0,
        close: d.close || 0,
        volume: d.volume || 0,
      }));
  } catch (err: any) {
    console.error(`Failed to fetch data for ${ticker}:`, err.message);
    return [];
  }
};

/**
 * Align TNX data to have the same length as stock data.
 * If TNX has fewer rows, pad the end with the last known value.
 * This ensures index-based access for Sharpe ratio calculation works correctly.
 */
export const alignTnxToStock = (stockData: StockDataPoint[], tnxData: StockDataPoint[]): StockDataPoint[] => {
  if (tnxData.length === 0) {
    // Return dummy TNX data (0% rate)
    return stockData.map(d => ({ ...d, close: 0 }));
  }

  const result: StockDataPoint[] = [];
  const tnxMap = new Map<string, number>();

  // Build a map of date -> close
  for (const t of tnxData) {
    const dateKey = t.date.split('T')[0];
    tnxMap.set(dateKey, t.close);
  }

  let lastKnownRate = tnxData[0].close;

  for (const s of stockData) {
    const dateKey = s.date.split('T')[0];
    const rate = tnxMap.get(dateKey);
    if (rate !== undefined) {
      lastKnownRate = rate;
    }
    result.push({ ...s, close: lastKnownRate });
  }

  return result;
};
