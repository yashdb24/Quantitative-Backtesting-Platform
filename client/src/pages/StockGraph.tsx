import { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend
} from 'recharts';

interface ChartEntry {
  date: string;
  [key: string]: number | string;
}

const COLORS = ['#38bdf8', '#f97316', '#a78bfa', '#34d399', '#fb7185', '#fbbf24'];

export default function StockGraph() {
  const { token } = useAuth();
  const [ticker, setTicker] = useState('AAPL');
  const [startDate, setStartDate] = useState('2022-01-01');
  const [endDate, setEndDate] = useState('2024-01-01');
  const [tickers, setTickers] = useState<string[]>([]);
  const [chartData, setChartData] = useState<ChartEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchAndAdd = async () => {
    const sym = ticker.trim().toUpperCase();
    if (!sym) return;
    setLoading(true); setError('');
    try {
      const res = await axios.get(`http://localhost:5000/api/stocks/${sym}`, {
        params: { startDate, endDate },
        headers: { Authorization: `Bearer ${token}` }
      });
      const data: { date: string; close: number }[] = res.data;
      if (data.length === 0) { setError(`No data found for ${sym}`); return; }

      // Normalize to percent change from first price
      const firstClose = data[0].close;
      const normalized = data.map(d => ({
        date: new Date(d.date).toLocaleDateString('en-IN'),
        [sym]: parseFloat((((d.close - firstClose) / firstClose) * 100).toFixed(2))
      }));

      if (tickers.includes(sym)) { setError(`${sym} already added`); return; }

      // Merge into existing chartData by date
      if (chartData.length === 0) {
        setChartData(normalized);
      } else {
        const merged: Record<string, ChartEntry> = {};
        chartData.forEach(d => { merged[d.date as string] = { ...d }; });
        normalized.forEach(d => {
          if (merged[d.date]) merged[d.date] = { ...merged[d.date], ...d };
          else merged[d.date] = { ...d };
        });
        setChartData(Object.values(merged).sort((a, b) => a.date.localeCompare(b.date)));
      }
      setTickers(prev => [...prev, sym]);
      setTicker('');
    } catch (err: any) {
      setError(err.response?.data?.error || `Failed to fetch ${sym}`);
    } finally { setLoading(false); }
  };

  const removeTicker = (sym: string) => {
    setTickers(prev => prev.filter(t => t !== sym));
    setChartData(prev => prev.map(d => {
      const copy = { ...d };
      delete copy[sym];
      return copy;
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Stock Graph</h2>
        <p className="text-sm text-slate-400 mt-1">Plot multiple stocks normalized to % change for comparison.</p>
      </div>

      <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Ticker</label>
            <input type="text" value={ticker} onChange={e => setTicker(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), fetchAndAdd())}
              placeholder="AAPL, TSLA..."
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Start Date</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">End Date</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white" />
          </div>
          <div className="flex items-end">
            <button onClick={fetchAndAdd} disabled={loading || !ticker}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900 text-white px-4 py-2 rounded-lg font-medium transition-colors">
              {loading ? 'Loading...' : '+ Add Ticker'}
            </button>
          </div>
        </div>

        {error && <div className="text-red-400 text-sm">{error}</div>}

        {tickers.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tickers.map((sym, i) => (
              <span key={sym} className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
                style={{ backgroundColor: `${COLORS[i % COLORS.length]}20`, color: COLORS[i % COLORS.length], border: `1px solid ${COLORS[i % COLORS.length]}40` }}>
                {sym}
                <button onClick={() => removeTicker(sym)} className="opacity-60 hover:opacity-100">✕</button>
              </span>
            ))}
          </div>
        )}
      </div>

      {chartData.length > 0 && tickers.length > 0 && (
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
          <h3 className="text-base font-semibold text-white mb-1">Normalized Returns (%)</h3>
          <p className="text-xs text-slate-500 mb-4">Base 0% = first day price of each ticker</p>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 30, left: 5, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 10 }}
                  interval={Math.floor(chartData.length / 6)} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: 8 }}
                  formatter={(val: any) => [`${Number(val).toFixed(2)}%`]} />
                <Legend />
                {tickers.map((sym, i) => (
                  <Line key={sym} type="monotone" dataKey={sym}
                    stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tickers.length === 0 && (
        <div className="flex flex-col items-center justify-center h-64 text-slate-600 gap-2">
          <span className="text-5xl">📈</span>
          <span>Add a ticker symbol above to start plotting</span>
        </div>
      )}
    </div>
  );
}
