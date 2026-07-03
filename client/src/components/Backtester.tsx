import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';

interface Strategy { id: number; name: string; }

interface BacktestMetrics {
  returnsPercent: number;
  benchmarkReturn: number;
  numTrades: number;
  maxHoldingTime: number;
  avgHoldingTime: number;
  grossProfit: number;
  netProfit: number;
  maxDrawdown: number;
  avgDrawdown: number;
  maxDip: number;
  avgDip: number;
  sharpeRatio: number;
  portfolioData: number[];
  dates: string[];
}

type InputMode = 'ticker' | 'csv';

export default function Backtester() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const { token } = useAuth();
  const [inputMode, setInputMode] = useState<InputMode>('ticker');

  // Ticker mode
  const [ticker, setTicker] = useState('AAPL');
  const [startDate, setStartDate] = useState('2020-01-01');
  const [endDate, setEndDate] = useState('2023-01-01');
  // CSV mode
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Shared form state
  const [strategyId, setStrategyId] = useState('');
  const [normalSl, setNormalSl] = useState('5');
  const [normalTp, setNormalTp] = useState('10');
  const [trailingSl, setTrailingSl] = useState('5');
  const [trailingTp, setTrailingTp] = useState('10');
  const [atrSl, setAtrSl] = useState('2');
  const [atrTp, setAtrTp] = useState('2');
  const [useSl, setUseSl] = useState(false);
  const [useTp, setUseTp] = useState(false);
  const [useTrailSl, setUseTrailSl] = useState(false);
  const [useTrailTp, setUseTrailTp] = useState(false);
  const [useAtrSl, setUseAtrSl] = useState(false);
  const [useAtrTp, setUseAtrTp] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<BacktestMetrics | null>(null);
  const [chartData, setChartData] = useState<{ date: string; value: number }[]>([]);

  useEffect(() => {
    axios.get('http://localhost:5000/api/strategies', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => {
      setStrategies(res.data);
      if (res.data.length > 0) setStrategyId(String(res.data[0].id));
    }).catch(console.error);
  }, [token]);

  const getBitmask = () => {
    let bitmask = 0;
    if (useSl) bitmask |= (1 << 1);
    if (useTp) bitmask |= (1 << 2);
    if (useTrailSl) bitmask |= (1 << 3);
    if (useTrailTp) bitmask |= (1 << 4);
    if (useAtrSl) bitmask |= (1 << 5);
    if (useAtrTp) bitmask |= (1 << 6);
    return bitmask;
  };

  const commonRiskParams = () => ({
    bitmask: getBitmask(),
    normal_sl: parseFloat(normalSl) / 100,
    normal_tp: parseFloat(normalTp) / 100,
    trailing_sl_percent: parseFloat(trailingSl) / 100,
    trailing_tp_percent: parseFloat(trailingTp) / 100,
    atr_sl_multiplier: parseFloat(atrSl),
    atr_tp_multiplier: parseFloat(atrTp),
    strategyId: parseInt(strategyId),
  });

  const handleTickerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setResults(null); setError(''); setChartData([]);
    try {
      const res = await axios.post('http://localhost:5000/api/backtest/run', {
        ticker, startDate, endDate, ...commonRiskParams()
      }, { headers: { Authorization: `Bearer ${token}` } });
      processResults(res.data.metrics);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Backtest failed. See console.');
      console.error(err);
    } finally { setLoading(false); }
  };

  const handleCsvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) { setError('Please select a CSV file.'); return; }
    setLoading(true); setResults(null); setError(''); setChartData([]);
    try {
      const formData = new FormData();
      formData.append('csv_file', csvFile);
      const params = commonRiskParams();
      Object.entries(params).forEach(([k, v]) => formData.append(k, String(v)));

      const res = await axios.post('http://localhost:5000/api/backtest/csv', formData, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
      });
      processResults(res.data.metrics);
    } catch (err: any) {
      setError(err.response?.data?.error || 'CSV backtest failed.');
      console.error(err);
    } finally { setLoading(false); }
  };

  const processResults = (metrics: BacktestMetrics) => {
    setResults(metrics);
    if (metrics.portfolioData && metrics.dates && metrics.portfolioData.length > 0) {
      const len = Math.min(metrics.portfolioData.length, metrics.dates.length);
      const cData = Array.from({ length: len }, (_, i) => ({
        date: new Date(metrics.dates[i]).toLocaleDateString('en-IN'),
        value: Math.round(metrics.portfolioData[i] * 100) / 100
      }));
      setChartData(cData);
    }
  };

  const MetricCard = ({ label, value, color = 'text-white', prefix = '', suffix = '' }: {
    label: string; value: string | number; color?: string; prefix?: string; suffix?: string;
  }) => (
    <div className="bg-slate-900/70 border border-slate-700 rounded-xl p-4">
      <p className="text-xs text-slate-400 mb-1 uppercase tracking-wide">{label}</p>
      <p className={`text-xl font-bold ${color}`}>{prefix}{typeof value === 'number' ? value.toFixed(2) : value}{suffix}</p>
    </div>
  );

  const RiskBlock = ({ useFlag, setUse, label, value, setValue, type = 'percent' }: {
    useFlag: boolean; setUse: (v: boolean) => void; label: string;
    value: string; setValue: (v: string) => void; type?: 'percent' | 'multiplier';
  }) => (
    <div className="space-y-2">
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={useFlag} onChange={e => setUse(e.target.checked)}
          className="w-4 h-4 rounded accent-blue-500" />
        <span className="text-sm font-medium text-slate-300">{label}</span>
      </label>
      <div className="flex items-center gap-2">
        <input type="number" min="0" step="0.1" disabled={!useFlag} value={value}
          onChange={e => setValue(e.target.value)}
          className="w-full bg-slate-950 border border-slate-600 rounded px-3 py-1.5 text-sm text-white disabled:opacity-40 disabled:cursor-not-allowed" />
        <span className="text-xs text-slate-500 w-8">{type === 'percent' ? '%' : 'x'}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Mode Toggle */}
      <div className="flex gap-2 bg-slate-800 p-1 rounded-lg w-fit border border-slate-700">
        {(['ticker', 'csv'] as InputMode[]).map(mode => (
          <button key={mode} onClick={() => setInputMode(mode)}
            className={`px-5 py-2 rounded-md text-sm font-medium transition-colors capitalize ${inputMode === mode ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}>
            {mode === 'csv' ? 'CSV Upload' : 'Stock Ticker'}
          </button>
        ))}
      </div>

      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
        <h2 className="text-xl font-bold text-white mb-6">
          {inputMode === 'ticker' ? '📈 Backtest by Ticker' : '📂 Backtest from CSV'}
        </h2>

        <form onSubmit={inputMode === 'ticker' ? handleTickerSubmit : handleCsvSubmit} className="space-y-6">
          {/* Input Section */}
          {inputMode === 'ticker' ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Ticker Symbol</label>
                <input type="text" value={ticker} onChange={e => setTicker(e.target.value.toUpperCase())} required
                  placeholder="AAPL, TSLA, INFY.NS..."
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Start Date</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">End Date</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} required
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white" />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">CSV File (Date, Open, High, Low, Close, Volume)</label>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-300 hover:bg-slate-600 transition-colors">
                  Choose File
                </button>
                <span className="text-sm text-slate-400">{csvFile ? csvFile.name : 'No file chosen'}</span>
                <input ref={fileRef} type="file" accept=".csv" className="hidden"
                  onChange={e => setCsvFile(e.target.files?.[0] || null)} />
              </div>
            </div>
          )}

          {/* Strategy */}
          <div>
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Strategy</label>
            <select value={strategyId} onChange={e => setStrategyId(e.target.value)} required
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-2 text-white max-w-xs">
              {strategies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          {/* Risk Management */}
          <div className="border-t border-slate-700 pt-5">
            <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider">⚙️ Risk Management</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 space-y-4">
                <p className="text-xs font-semibold text-blue-400 uppercase tracking-widest">Fixed Thresholds</p>
                <RiskBlock useFlag={useSl} setUse={setUseSl} label="Stop Loss" value={normalSl} setValue={setNormalSl} />
                <RiskBlock useFlag={useTp} setUse={setUseTp} label="Take Profit" value={normalTp} setValue={setNormalTp} />
              </div>
              <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 space-y-4">
                <p className="text-xs font-semibold text-purple-400 uppercase tracking-widest">Trailing</p>
                <RiskBlock useFlag={useTrailSl} setUse={setUseTrailSl} label="Trailing Stop Loss" value={trailingSl} setValue={setTrailingSl} />
                <RiskBlock useFlag={useTrailTp} setUse={setUseTrailTp} label="Dynamic Exit (Trail TP)" value={trailingTp} setValue={setTrailingTp} />
              </div>
              <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 space-y-4">
                <p className="text-xs font-semibold text-green-400 uppercase tracking-widest">ATR Based</p>
                <RiskBlock useFlag={useAtrSl} setUse={setUseAtrSl} label="ATR Stop Loss" value={atrSl} setValue={setAtrSl} type="multiplier" />
                <RiskBlock useFlag={useAtrTp} setUse={setUseAtrTp} label="ATR Take Profit" value={atrTp} setValue={setAtrTp} type="multiplier" />
              </div>
            </div>
          </div>

          {error && <div className="bg-red-900/30 border border-red-500 text-red-400 p-3 rounded-lg text-sm">{error}</div>}

          <button disabled={loading} type="submit"
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-900 disabled:cursor-not-allowed text-white px-8 py-3 rounded-lg font-semibold transition-all">
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Running Backtest...
              </span>
            ) : '▶ Execute Backtest'}
          </button>
        </form>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-6 animate-in">
          <h2 className="text-xl font-bold text-white border-b border-slate-700 pb-3">📊 Backtest Results</h2>

          {/* 12 Metrics - full parity with Python */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <MetricCard label="Total Returns"
              value={results.returnsPercent}
              color={results.returnsPercent >= 0 ? 'text-green-400' : 'text-red-400'}
              suffix="%" />
            <MetricCard label="Benchmark P&L (₹)"
              value={results.benchmarkReturn.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              color="text-slate-300" />
            <MetricCard label="No. of Trades"
              value={results.numTrades}
              color="text-white" />
            <MetricCard label="Sharpe Ratio"
              value={results.sharpeRatio}
              color={results.sharpeRatio >= 1 ? 'text-green-400' : results.sharpeRatio >= 0 ? 'text-yellow-400' : 'text-red-400'} />
            <MetricCard label="Gross Profit (₹)"
              value={results.grossProfit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              color={results.grossProfit >= 0 ? 'text-green-400' : 'text-red-400'} />
            <MetricCard label="Net Profit (₹)"
              value={results.netProfit.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              color={results.netProfit >= 0 ? 'text-green-400' : 'text-red-400'} />
            <MetricCard label="Max Drawdown"
              value={results.maxDrawdown}
              color="text-red-400"
              suffix="%" />
            <MetricCard label="Avg Drawdown"
              value={results.avgDrawdown}
              color="text-orange-400"
              suffix="%" />
            <MetricCard label="Max Dip"
              value={results.maxDip}
              color="text-red-300"
              suffix="%" />
            <MetricCard label="Avg Dip"
              value={results.avgDip}
              color="text-orange-300"
              suffix="%" />
            <MetricCard label="Max Holding (days)"
              value={results.maxHoldingTime}
              color="text-slate-300" />
            <MetricCard label="Avg Holding (days)"
              value={results.avgHoldingTime}
              color="text-slate-300" />
          </div>

          {/* Equity Curve Chart */}
          {chartData.length > 0 && (
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700">
              <h3 className="text-base font-semibold text-white mb-4">Portfolio Equity Curve</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="date" stroke="#94a3b8" tick={{ fontSize: 11 }}
                      interval={Math.floor(chartData.length / 8)} />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }}
                      tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                    <RechartsTooltip
                      contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff', borderRadius: 8 }}
                      formatter={(val: any) => [`₹${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 'Portfolio Value']} />
                    <ReferenceLine y={1000000} stroke="#64748b" strokeDasharray="6 3" label={{ value: 'Start', fill: '#94a3b8', fontSize: 11 }} />
                    <Line type="monotone" dataKey="value" stroke="#38bdf8" strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
