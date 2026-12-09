import { useEffect, useState } from 'react';
import api from '../api';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Info, RefreshCw, Loader } from 'lucide-react';

const ScoreGauge = ({ score }) => {
  const getColor = (s) => s >= 80 ? '#22c55e' : s >= 60 ? '#eab308' : s >= 40 ? '#f97316' : '#ef4444';
  const getGrade = (s) => s >= 80 ? 'Excellent' : s >= 60 ? 'Good' : s >= 40 ? 'Fair' : 'Poor';
  const getEmoji = (s) => s >= 80 ? '🟢' : s >= 60 ? '🟡' : s >= 40 ? '🟠' : '🔴';
  const color = getColor(score);
  const circumference = 2 * Math.PI * 70;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-48 h-48">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
          <circle cx="80" cy="80" r="70" fill="none" stroke="#1e293b" strokeWidth="12" />
          <circle
            cx="80" cy="80" r="70" fill="none"
            stroke={color} strokeWidth="12"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-extrabold text-white">{score}</span>
          <span className="text-dark-400 text-sm">out of 100</span>
        </div>
      </div>
      <div className="mt-3 text-center">
        <span className="text-xl">{getEmoji(score)}</span>
        <span className="text-white font-bold text-xl ml-2">{getGrade(score)}</span>
      </div>
    </div>
  );
};

const FactorBar = ({ label, score, maxScore, description, tip }) => {
  const percentage = (score / maxScore) * 100;
  const color = percentage >= 80 ? 'bg-primary-500' : percentage >= 60 ? 'bg-yellow-500' : percentage >= 40 ? 'bg-orange-500' : 'bg-red-500';
  const [showTip, setShowTip] = useState(false);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-white text-sm font-semibold">{label}</span>
          <button onClick={() => setShowTip(!showTip)} className="text-dark-500 hover:text-dark-300">
            <Info size={14} />
          </button>
        </div>
        <span className="text-white font-bold text-sm">{score}/{maxScore}</span>
      </div>
      <div className="h-2.5 bg-dark-700 rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-1000`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-dark-500 text-xs">{description}</p>
      {showTip && (
        <div className="bg-dark-700 rounded-lg p-3 text-xs text-dark-300 border border-dark-600">
          💡 {tip}
        </div>
      )}
    </div>
  );
};

export default function HealthScorePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchScore = async () => {
    try {
      const res = await api.get('/health-score');
      setData(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchScore(); }, []);

  const refresh = () => { setRefreshing(true); fetchScore(); };

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-64 shimmer rounded-lg" />
      <div className="h-64 shimmer rounded-2xl" />
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => <div key={i} className="h-16 shimmer rounded-xl" />)}
      </div>
    </div>
  );

  if (!data) return (
    <div className="card text-center py-16">
      <p className="text-dark-400">Could not load health score. Make sure you have transactions recorded.</p>
    </div>
  );

  const { score, factors, insights, recommendations } = data;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Financial Health Score</h1>
          <p className="text-dark-400 text-sm mt-1">Your overall financial wellness rating</p>
        </div>
        <button onClick={refresh} disabled={refreshing} className="btn-secondary py-2">
          {refreshing ? <Loader size={16} className="animate-spin" /> : <><RefreshCw size={16} /> Refresh</>}
        </button>
      </div>

      {/* Score Card */}
      <div className="card">
        <div className="flex flex-col md:flex-row items-center gap-8">
          <ScoreGauge score={score} />
          <div className="flex-1 space-y-3">
            <h3 className="text-white font-bold text-lg">
              {score >= 80 ? '🎉 Excellent financial management!' :
               score >= 60 ? '👍 You\'re on the right track!' :
               score >= 40 ? '📈 Room for improvement' :
               '⚠️ Your finances need attention'}
            </h3>
            <p className="text-dark-400 text-sm leading-relaxed">
              {score >= 80 ? 'You are managing your finances very well. Keep maintaining your budget discipline and saving habits.' :
               score >= 60 ? 'You\'re doing well overall but there are a few areas you can improve to reach excellent status.' :
               score >= 40 ? 'You\'re making progress but need to work on budgeting and saving more consistently.' :
               'Focus on tracking all expenses, setting budgets, and reducing unnecessary spending.'}
            </p>
            <div className="grid grid-cols-2 gap-3 mt-4">
              {insights.map((insight, i) => (
                <div key={i} className={`flex items-start gap-2 p-3 rounded-xl text-xs ${
                  insight.type === 'positive' ? 'bg-primary-500/10 text-primary-400' :
                  insight.type === 'warning' ? 'bg-yellow-500/10 text-yellow-400' :
                  'bg-red-500/10 text-red-400'
                }`}>
                  {insight.type === 'positive' ? <CheckCircle size={14} className="flex-shrink-0 mt-0.5" /> :
                   <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />}
                  {insight.message}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Score Factors */}
      <div className="card space-y-5">
        <h3 className="font-bold text-white">Score Breakdown</h3>
        {factors.map((factor, i) => (
          <FactorBar key={i} {...factor} />
        ))}
      </div>

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <div className="card">
          <h3 className="font-bold text-white mb-4">💡 How to Improve Your Score</h3>
          <div className="space-y-3">
            {recommendations.map((rec, i) => (
              <div key={i} className="flex items-start gap-3 p-3 bg-dark-700/50 rounded-xl">
                <div className="w-6 h-6 gradient-green rounded-lg flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
                  {i + 1}
                </div>
                <div>
                  <p className="text-white text-sm font-semibold">{rec.title}</p>
                  <p className="text-dark-400 text-xs mt-0.5">{rec.description}</p>
                  <span className="text-primary-400 text-xs font-semibold">+{rec.points} points potential</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Score History placeholder */}
      <div className="card bg-dark-800/50">
        <p className="text-dark-400 text-xs text-center">
          💡 Your score updates automatically as you add transactions, set budgets and track your spending.
          Aim for <span className="text-primary-400 font-bold">80+</span> for excellent financial health!
        </p>
      </div>
    </div>
  );
}
