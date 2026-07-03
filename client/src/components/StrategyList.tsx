import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface Strategy {
  id: number;
  name: string;
  code: string;
  isGlobal: boolean;
  authorId: number | null;
}

const DEFAULT_CODE = `function hello(data) {
  // Moving Average Crossover Example
  // data is an array of { date, open, high, low, close, volume }
  // Set data[i].signals = 1 (Buy), -1 (Sell), or 0 (Hold)
  
  const shortWindow = 20;
  const longWindow = 50;
  
  for (let i = 0; i < data.length; i++) {
    // Calculate short and long SMA
    let shortSum = 0, longSum = 0;
    for (let j = Math.max(0, i - shortWindow + 1); j <= i; j++) shortSum += data[j].close;
    for (let j = Math.max(0, i - longWindow + 1); j <= i; j++) longSum += data[j].close;
    
    const shortSMA = shortSum / Math.min(i + 1, shortWindow);
    const longSMA = longSum / Math.min(i + 1, longWindow);
    
    if (i < longWindow - 1) {
      data[i].signals = 0;
    } else if (shortSMA > longSMA) {
      data[i].signals = 1;  // Buy
    } else if (shortSMA < longSMA) {
      data[i].signals = -1; // Sell
    } else {
      data[i].signals = 0;
    }
  }
  return data;
}`;

export default function StrategyList() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState(DEFAULT_CODE);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');
  const { token, user } = useAuth();

  const fetchStrategies = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/strategies', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStrategies(res.data);
    } catch (err) {
      console.error(err);
    }
  }, [token]);

  useEffect(() => { fetchStrategies(); }, [fetchStrategies]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await axios.post('http://localhost:5000/api/strategies', { name, code }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsCreating(false);
      setName('');
      setCode(DEFAULT_CODE);
      fetchStrategies();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create strategy');
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this strategy?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/strategies/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchStrategies();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to delete');
    }
  };

  const globalStrategies = strategies.filter(s => s.isGlobal);
  const myStrategies = strategies.filter(s => !s.isGlobal);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Strategies</h2>
          <p className="text-sm text-slate-400 mt-1">Write JavaScript strategies — define a <code className="text-blue-400">function hello(data)</code> that sets <code className="text-blue-400">data[i].signals</code> to 1 (Buy), -1 (Sell), or 0 (Hold).</p>
        </div>
        <button onClick={() => setIsCreating(!isCreating)}
          className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors">
          {isCreating ? 'Cancel' : '+ New Strategy'}
        </button>
      </div>

      {isCreating && (
        <form onSubmit={handleCreate} className="bg-slate-800 p-6 rounded-xl border border-blue-500/40 space-y-4">
          <h3 className="text-lg font-semibold text-white">Create New Strategy</h3>
          {error && <div className="text-red-400 text-sm bg-red-900/20 border border-red-500/30 p-3 rounded">{error}</div>}
          <div>
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Strategy Name</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} required
              placeholder="My SMA Crossover"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1 uppercase tracking-wide">Strategy Code (JavaScript)</label>
            <textarea value={code} onChange={e => setCode(e.target.value)} required rows={20}
              className="w-full font-mono text-sm bg-slate-950 border border-slate-600 rounded-lg px-4 py-3 text-green-400 focus:ring-1 focus:ring-blue-500 outline-none resize-y" />
          </div>
          <button type="submit"
            className="bg-green-600 hover:bg-green-500 text-white px-6 py-2 rounded-lg font-medium text-sm">
            Save Strategy
          </button>
        </form>
      )}

      {/* Global Strategies */}
      {globalStrategies.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">📚 Global Strategies</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {globalStrategies.map(s => (
              <div key={s.id} className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-white">{s.name}</h4>
                  <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">Global</span>
                </div>
                <div className="flex-1 bg-slate-950 rounded-lg p-3 overflow-y-auto max-h-40">
                  <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">{s.code}</pre>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* User Strategies */}
      <div>
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-3">
          👤 My Strategies {myStrategies.length === 0 && <span className="text-slate-600 normal-case font-normal">(none yet)</span>}
        </h3>
        {myStrategies.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {myStrategies.map(s => (
              <div key={s.id} className="bg-slate-800 p-5 rounded-xl border border-slate-700 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-semibold text-white">{s.name}</h4>
                  {s.authorId === user?.id && (
                    <button onClick={() => handleDelete(s.id)}
                      className="text-xs text-red-400 hover:text-red-300 transition-colors">✕ Delete</button>
                  )}
                </div>
                <div className="flex-1 bg-slate-950 rounded-lg p-3 overflow-y-auto max-h-40">
                  <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">{s.code}</pre>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
