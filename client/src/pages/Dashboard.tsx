import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Backtester from '../components/Backtester';
import StrategyList from '../components/StrategyList';
import History from '../components/History';
import StockGraph from './StockGraph';
import Technical from './Technical';
import RiskPage from './RiskPage';
import Contact from './Contact';

type Tab = 'backtest' | 'strategies' | 'history' | 'graph' | 'technical' | 'risk' | 'contact';

const navItems: { id: Tab; label: string; icon: string }[] = [
  { id: 'backtest', label: 'Backtest', icon: '▶' },
  { id: 'strategies', label: 'Strategies', icon: '📝' },
  { id: 'history', label: 'History', icon: '📋' },
  { id: 'graph', label: 'Stock Graph', icon: '📈' },
  { id: 'technical', label: 'Technical Analysis', icon: '📊' },
  { id: 'risk', label: 'Risk Management', icon: '🛡' },
  { id: 'contact', label: 'Contact', icon: '✉' },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('backtest');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-screen bg-slate-950 text-white overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-56' : 'w-16'} flex flex-col bg-slate-900 border-r border-slate-800 transition-all duration-200 shrink-0`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-800">
          <span className="text-blue-500 text-xl font-extrabold font-mono shrink-0">QW</span>
          {sidebarOpen && <span className="text-white font-bold text-sm tracking-wide">QuantWeb</span>}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              title={!sidebarOpen ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left
                ${activeTab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
              <span className="text-base shrink-0 w-4 text-center">{item.icon}</span>
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </button>
          ))}
        </nav>

        {/* Collapse toggle */}
        <button onClick={() => setSidebarOpen(!sidebarOpen)}
          className="mx-2 mb-2 p-2 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800 transition-colors text-xs">
          {sidebarOpen ? '◀ Collapse' : '▶'}
        </button>

        {/* User */}
        <div className={`border-t border-slate-800 p-3 ${sidebarOpen ? '' : 'flex justify-center'}`}>
          {sidebarOpen ? (
            <div className="space-y-2">
              <div className="text-xs text-slate-500">Logged in as</div>
              <div className="text-sm font-semibold text-white truncate">{user?.username}</div>
              <button onClick={logout}
                className="w-full text-xs text-slate-400 hover:text-red-400 transition-colors text-left">
                Logout →
              </button>
            </div>
          ) : (
            <button onClick={logout} title="Logout" className="text-slate-500 hover:text-red-400 transition-colors text-sm">⏻</button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-6">
          {activeTab === 'backtest' && <Backtester />}
          {activeTab === 'strategies' && <StrategyList />}
          {activeTab === 'history' && <History />}
          {activeTab === 'graph' && <StockGraph />}
          {activeTab === 'technical' && <Technical />}
          {activeTab === 'risk' && <RiskPage />}
          {activeTab === 'contact' && <Contact />}
        </div>
      </main>
    </div>
  );
}
