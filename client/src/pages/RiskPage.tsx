const riskConcepts = [
  {
    name: 'Stop Loss',
    icon: '🛑',
    description: 'A stop loss automatically closes a position when the portfolio value falls below a predefined threshold, limiting maximum loss per trade.',
    how: 'Set as a percentage of your initial capital. If your capital is ₹10,00,000 and you set a 5% stop loss, the position will be closed when the portfolio value drops to ₹9,50,000.',
    bitmask: 'Bit 1 (value: 2)',
    color: 'text-red-400'
  },
  {
    name: 'Take Profit',
    icon: '🎯',
    description: 'Take profit automatically closes a position when the portfolio value rises above a target level, locking in profits.',
    how: 'Set as a percentage of initial capital. With a 10% target on ₹10,00,000, the position closes at ₹11,00,000.',
    bitmask: 'Bit 2 (value: 4)',
    color: 'text-green-400'
  },
  {
    name: 'Trailing Stop Loss',
    icon: '📉',
    description: 'A dynamic stop loss that adjusts upward as the portfolio value increases, protecting profits while still allowing the position to grow.',
    how: 'Set as a percentage. If portfolio reaches ₹11,00,000 and trailing SL is 5%, the stop adjusts to ₹10,45,000. If it then reaches ₹12,00,000, the stop moves to ₹11,40,000.',
    bitmask: 'Bit 3 (value: 8)',
    color: 'text-orange-400'
  },
  {
    name: 'Dynamic Exit Condition (Trailing TP)',
    icon: '📈',
    description: 'A trailing take profit that adjusts downward as the portfolio dips from its minimum, helping exit when momentum reverses.',
    how: 'Works inversely to trailing SL. Used to capture upswings in short positions.',
    bitmask: 'Bit 4 (value: 16)',
    color: 'text-purple-400'
  },
  {
    name: 'ATR-Based Stop Loss',
    icon: '📊',
    description: 'Uses the Average True Range (ATR) to set a volatility-adaptive stop loss. Wider stops in volatile markets, tighter stops in calm markets.',
    how: 'For a long position: SL = entry_price − (multiplier × ATR). A multiplier of 2 means stop is 2× the ATR below entry. This is compared to the portfolio value.',
    bitmask: 'Bit 5 (value: 32)',
    color: 'text-blue-400'
  },
  {
    name: 'ATR-Based Take Profit',
    icon: '💰',
    description: 'Sets take profit targets based on ATR, creating adaptive targets that scale with market volatility.',
    how: 'For a long position: TP = entry_price + (multiplier × ATR). A multiplier of 3 means profit target is 3× ATR above entry.',
    bitmask: 'Bit 6 (value: 64)',
    color: 'text-cyan-400'
  }
];

export default function RiskPage() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Risk Management</h2>
        <p className="text-slate-400 mt-1">Understand the risk management tools available in QuantWeb's backtesting engine.</p>
      </div>

      {/* Bitmask explanation */}
      <div className="bg-slate-800 rounded-xl border border-blue-500/30 p-6">
        <h3 className="text-lg font-bold text-white mb-3">🔢 How the Bitmask Works</h3>
        <p className="text-sm text-slate-300 leading-relaxed mb-4">
          QuantWeb uses a <strong className="text-blue-400">bitmask</strong> to enable combinations of risk management tools. 
          Each tool is assigned a bit. You can enable multiple tools simultaneously, and the backtester checks all enabled conditions at each step.
        </p>
        <div className="bg-slate-900 rounded-lg p-4 font-mono text-sm overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-400">
                <th className="text-left py-1 pr-4">Bit</th>
                <th className="text-left py-1 pr-4">Value</th>
                <th className="text-left py-1">Risk Tool</th>
              </tr>
            </thead>
            <tbody>
              {riskConcepts.map((r, i) => (
                <tr key={i} className="border-t border-slate-800">
                  <td className="py-1.5 pr-4 text-slate-500">{i + 1}</td>
                  <td className="py-1.5 pr-4 text-yellow-400">{Math.pow(2, i + 1)}</td>
                  <td className={`py-1.5 ${r.color}`}>{r.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-slate-500 mt-3 text-xs">Example: Enable Stop Loss + ATR Take Profit = 2 + 64 = bitmask 66</p>
        </div>
      </div>

      {/* Risk tools */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {riskConcepts.map((risk, i) => (
          <div key={i} className="bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-3 hover:border-slate-500 transition-colors">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{risk.icon}</span>
              <h3 className={`text-lg font-bold ${risk.color}`}>{risk.name}</h3>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{risk.description}</p>
            <div className="bg-slate-900/70 rounded-lg p-3 border border-slate-700/50">
              <p className="text-xs text-slate-500 mb-1 uppercase tracking-wide font-semibold">How it works</p>
              <p className="text-xs text-slate-300 leading-relaxed">{risk.how}</p>
            </div>
            <p className="text-xs text-slate-500">{risk.bitmask}</p>
          </div>
        ))}
      </div>

      {/* Key Principles */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
        <h3 className="text-xl font-bold text-white mb-4">📐 Key Risk Principles</h3>
        <div className="space-y-3 text-sm text-slate-300">
          {[
            ['Risk per Trade', 'Never risk more than 1-2% of your total capital on a single trade.'],
            ['Risk-Reward Ratio', 'Aim for at least a 1:2 risk-reward ratio (risk ₹1 to make ₹2).'],
            ['Sharpe Ratio', 'A Sharpe Ratio above 1 is good, above 2 is excellent. Below 0 means the strategy underperforms the risk-free rate.'],
            ['Max Drawdown', 'The largest peak-to-trough decline. A 20%+ drawdown is typically considered high risk.'],
            ['Position Sizing', 'QuantWeb uses your full available capital to buy as many shares as possible at each entry.'],
          ].map(([title, desc], i) => (
            <div key={i} className="flex gap-3 bg-slate-900/50 p-3 rounded-lg">
              <span className="text-blue-400 font-bold text-xs pt-0.5 w-36 shrink-0">{title}</span>
              <span className="text-xs text-slate-400 leading-relaxed">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
