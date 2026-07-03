export default function Contact() {
  return (
    <div className="space-y-8 max-w-2xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold text-white">Contact Us</h2>
        <p className="text-slate-400 mt-1">Have questions, feedback, or want to contribute? Reach out!</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-8 space-y-6">
        <form className="space-y-5" onSubmit={e => { e.preventDefault(); alert('Message sent! (Demo - no backend yet)'); }}>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wide">Name</label>
            <input type="text" required placeholder="Your name"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wide">Email</label>
            <input type="email" required placeholder="you@example.com"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:ring-1 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wide">Subject</label>
            <select className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white">
              <option>Bug Report</option>
              <option>Feature Request</option>
              <option>Strategy Help</option>
              <option>General Inquiry</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1.5 uppercase tracking-wide">Message</label>
            <textarea required rows={5} placeholder="Describe your issue or question..."
              className="w-full bg-slate-900 border border-slate-600 rounded-lg px-4 py-2.5 text-white focus:ring-1 focus:ring-blue-500 outline-none resize-none" />
          </div>
          <button type="submit"
            className="w-full bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-lg font-semibold transition-colors">
            Send Message
          </button>
        </form>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
        <h3 className="text-base font-semibold text-white mb-4">Project Info</h3>
        <div className="space-y-3 text-sm text-slate-400">
          <p>QuantWeb is an open-source algorithmic trading backtest platform built with <span className="text-blue-400">React + TypeScript + Express</span> (ported from the original Django Python version).</p>
          <p>The backtesting engine supports custom JavaScript strategies with bitmask-based risk management (Stop Loss, Take Profit, Trailing SL/TP, ATR-based exits).</p>
          <p className="text-xs text-slate-500">Initial capital: ₹10,00,000 · Transaction cost: ₹20/trade · Risk-free rate: 10Y US Treasury (^TNX)</p>
        </div>
      </div>
    </div>
  );
}
