const indicators = [
  {
    name: 'Simple Moving Average (SMA)',
    description: 'The SMA calculates the average price of a security over a specified number of periods. It smooths out price data to identify trend direction.',
    formula: 'SMA = (P₁ + P₂ + ... + Pₙ) / n',
    use: 'Used to identify support/resistance levels and crossover signals.',
    example: 'If the 20-day SMA crosses above the 50-day SMA, it is a "Golden Cross" — a bullish signal.'
  },
  {
    name: 'Exponential Moving Average (EMA)',
    description: 'EMA gives more weight to recent prices, making it more responsive than the SMA to new price changes.',
    formula: 'EMA = Price × k + Previous EMA × (1 − k), where k = 2 / (n + 1)',
    use: 'Faster to react to price changes, widely used in MACD calculation.',
    example: 'A 12-period EMA and 26-period EMA crossover is the basis of MACD.'
  },
  {
    name: 'Relative Strength Index (RSI)',
    description: 'RSI is a momentum oscillator that measures the speed and change of price movements. It ranges from 0 to 100.',
    formula: 'RSI = 100 - (100 / (1 + RS)), where RS = Avg Gain / Avg Loss',
    use: 'RSI > 70 indicates overbought; RSI < 30 indicates oversold.',
    example: 'When RSI drops below 30 and then rises back above it, it can signal a buying opportunity.'
  },
  {
    name: 'Bollinger Bands',
    description: 'Bollinger Bands consist of a middle band (SMA) and two outer bands that are standard deviations away from the middle band.',
    formula: 'Upper = SMA + 2σ, Lower = SMA − 2σ',
    use: 'When price touches the upper band, it may be overbought; lower band may be oversold.',
    example: 'A "Bollinger Squeeze" (bands narrowing) often precedes a large price move.'
  },
  {
    name: 'MACD (Moving Average Convergence Divergence)',
    description: 'MACD is a trend-following momentum indicator that shows the relationship between two EMAs. The MACD line crosses the signal line for buy/sell signals.',
    formula: 'MACD = 12-period EMA − 26-period EMA\nSignal = 9-period EMA of MACD',
    use: 'Bullish crossover when MACD line crosses above signal line.',
    example: 'When the MACD crosses above the signal line from below, traders often consider going long.'
  },
  {
    name: 'ATR (Average True Range)',
    description: 'ATR measures market volatility. It is the average of the true ranges over a given period. It does not indicate price direction — only volatility.',
    formula: 'TR = max(H−L, |H−C_prev|, |L−C_prev|)\nATR = 14-period SMA of TR',
    use: 'Used for setting stop-loss levels — e.g., stop at 2× ATR below entry.',
    example: 'If ATR is ₹10, a 2× ATR stop-loss would be placed ₹20 below entry price.'
  }
];

export default function Technical() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Technical Analysis</h2>
        <p className="text-slate-400 mt-1">Learn how technical indicators work and how to use them in your strategies.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {indicators.map((ind, i) => (
          <div key={i} className="bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-3 hover:border-blue-500/40 transition-colors">
            <h3 className="text-lg font-bold text-white">{ind.name}</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{ind.description}</p>
            <div className="bg-slate-900/70 rounded-lg p-3 border border-slate-700/50">
              <p className="text-xs text-slate-500 mb-1 uppercase tracking-wide font-semibold">Formula</p>
              <pre className="text-xs text-blue-300 font-mono whitespace-pre-wrap">{ind.formula}</pre>
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1 uppercase tracking-wide font-semibold">How to Use</p>
              <p className="text-sm text-slate-300">{ind.use}</p>
            </div>
            <div className="border-t border-slate-700 pt-3">
              <p className="text-xs text-slate-500 mb-1 uppercase tracking-wide font-semibold">💡 Example</p>
              <p className="text-sm text-slate-400 italic">{ind.example}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Strategy Writing Guide */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 space-y-4">
        <h3 className="text-xl font-bold text-white">📝 Writing Strategies on QuantWeb</h3>
        <p className="text-slate-300 text-sm leading-relaxed">
          Strategies on QuantWeb are written in <strong className="text-blue-400">JavaScript</strong>. 
          Each strategy must define a <code className="bg-slate-900 px-1.5 py-0.5 rounded text-green-400 font-mono text-xs">function hello(data)</code> that 
          receives an array of OHLCV data and sets a <code className="bg-slate-900 px-1.5 py-0.5 rounded text-green-400 font-mono text-xs">signals</code> field on each data point.
        </p>
        <div className="bg-slate-950 rounded-lg p-4 border border-slate-700">
          <pre className="text-xs text-green-400 font-mono leading-relaxed">{`function hello(data) {
  // data[i] = { date, open, high, low, close, volume }
  // Set data[i].signals = 1 (Buy), -1 (Sell), or 0 (Hold)
  
  const period = 14; // RSI period
  
  for (let i = 0; i < data.length; i++) {
    if (i < period) { data[i].signals = 0; continue; }
    
    let gains = 0, losses = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const change = data[j].close - data[j - 1].close;
      if (change > 0) gains += change;
      else losses -= change;
    }
    const rs = gains / (losses || 0.0001);
    const rsi = 100 - (100 / (1 + rs));
    
    data[i].signals = rsi < 30 ? 1 : rsi > 70 ? -1 : 0;
  }
  return data;
}`}</pre>
        </div>
      </div>
    </div>
  );
}
