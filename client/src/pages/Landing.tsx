import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-[url('/b6.jpg')] bg-cover bg-center opacity-30 z-0"></div>
      
      <div className="z-10 text-center max-w-4xl px-4">
        <h1 className="text-6xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
          QuantWeb
        </h1>
        <p className="text-2xl text-slate-300 mb-10 leading-relaxed">
          The ultimate platform for quantitative finance and backtesting. Test your trading strategies on historical data without risking real capital.
        </p>
        
        <div className="flex gap-6 justify-center">
          <Link to="/login" className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors">
            Login
          </Link>
          <Link to="/register" className="px-8 py-3 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-lg border border-slate-500 transition-colors">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
