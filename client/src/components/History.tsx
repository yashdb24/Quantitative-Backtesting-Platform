import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface BacktestResult {
  id: number;
  ticker: string;
  strategy: string;
  startDate: string;
  endDate: string;
  returnsPercent: number;
  benchmarkReturn: number;
  numTrades: number;
  grossProfit: number;
  netProfit: number;
  maxDrawdown: number;
  sharpeRatio: number;
  createdAt: string;
}

export default function History() {
  const [history, setHistory] = useState<BacktestResult[]>([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/backtest/history', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setHistory(res.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [token]);

  if (loading) return (
    <div className="flex items-center justify-center h-48 text-slate-400">Loading history...</div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Backtest History</h2>
        <p className="text-sm text-slate-400 mt-1">All your past backtests, most recent first.</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-900/60">
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Date Run</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Ticker</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Strategy</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Period</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Returns</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Net Profit (₹)</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Max DD</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Sharpe</th>
              <th className="px-5 py-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">Trades</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {history.map(item => (
              <tr key={item.id} className="hover:bg-slate-700/30 transition-colors">
                <td className="px-5 py-3 text-slate-400 text-xs">{new Date(item.createdAt).toLocaleDateString('en-IN')}</td>
                <td className="px-5 py-3 font-bold text-white">{item.ticker}</td>
                <td className="px-5 py-3 text-slate-300">{item.strategy}</td>
                <td className="px-5 py-3 text-slate-400 text-xs">
                  {new Date(item.startDate).toISOString().split('T')[0]} → {new Date(item.endDate).toISOString().split('T')[0]}
                </td>
                <td className={`px-5 py-3 font-bold ${item.returnsPercent >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {item.returnsPercent >= 0 ? '+' : ''}{item.returnsPercent.toFixed(2)}%
                </td>
                <td className={`px-5 py-3 font-medium ${item.netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {item.netProfit >= 0 ? '+' : ''}₹{Math.round(item.netProfit).toLocaleString('en-IN')}
                </td>
                <td className="px-5 py-3 text-red-400">{item.maxDrawdown.toFixed(2)}%</td>
                <td className={`px-5 py-3 font-medium ${item.sharpeRatio >= 1 ? 'text-green-400' : item.sharpeRatio >= 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {item.sharpeRatio.toFixed(2)}
                </td>
                <td className="px-5 py-3 text-slate-300">{item.numTrades}</td>
              </tr>
            ))}
            {history.length === 0 && (
              <tr>
                <td colSpan={9} className="px-5 py-16 text-center text-slate-500">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-4xl">📊</span>
                    <span>No backtest history yet. Run your first backtest!</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
