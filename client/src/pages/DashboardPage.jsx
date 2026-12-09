import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  TrendingUp, TrendingDown, Wallet, PiggyBank,
  ArrowUpRight, ArrowDownRight, Target, AlertTriangle
} from 'lucide-react';
import { format, subMonths } from 'date-fns';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PIE_COLORS = ['#22c55e','#3b82f6','#f97316','#a855f7','#ec4899','#14b8a6','#eab308'];

const formatKES = (n) => `KES ${Number(n || 0).toLocaleString()}`;

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-dark-800 border border-dark-600 rounded-xl p-3 shadow-xl">
        <p className="text-dark-300 text-xs mb-2 font-medium">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="text-sm font-semibold">
            {p.name}: {formatKES(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/summary')
      .then(res => setData(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Build 6-month chart data
  const buildTrendData = () => {
    if (!data?.trend) return [];
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = subMonths(new Date(), i);
      const m = d.getMonth() + 1;
      const y = d.getFullYear();
      const inc = data.trend.find(t => t._id.month === m && t._id.year === y && t._id.type === 'income')?.total || 0;
      const exp = data.trend.find(t => t._id.month === m && t._id.year === y && t._id.type === 'expense')?.total || 0;
      months.push({ name: MONTHS[m - 1], Income: inc, Expenses: exp });
    }
    return months;
  };

  const trendData = buildTrendData();
  const pieData = data?.topCategories?.map(c => ({ name: c._id, value: c.total })) || [];

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-48 shimmer rounded-lg" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-32 shimmer rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-64 shimmer rounded-2xl" />
        <div className="h-64 shimmer rounded-2xl" />
      </div>
    </div>
  );

  const { summary, budgetOverview, recentTransactions } = data || {};

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
            <span className="text-primary-400">{user?.name?.split(' ')[0]}</span> 👋
          </h1>
          <p className="text-dark-400 text-sm mt-1">{format(new Date(), 'EEEE, MMMM do yyyy')}</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-dark-400 text-sm font-medium">Income</span>
            <div className="w-8 h-8 bg-primary-500/10 rounded-lg flex items-center justify-center">
              <TrendingUp size={15} className="text-primary-400" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{formatKES(summary?.income)}</p>
            <p className="text-primary-400 text-xs flex items-center gap-1 mt-1">
              <ArrowUpRight size={12} /> This month
            </p>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-dark-400 text-sm font-medium">Expenses</span>
            <div className="w-8 h-8 bg-red-500/10 rounded-lg flex items-center justify-center">
              <TrendingDown size={15} className="text-red-400" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{formatKES(summary?.expenses)}</p>
            <p className="text-red-400 text-xs flex items-center gap-1 mt-1">
              <ArrowDownRight size={12} /> This month
            </p>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-dark-400 text-sm font-medium">Balance</span>
            <div className="w-8 h-8 bg-blue-500/10 rounded-lg flex items-center justify-center">
              <Wallet size={15} className="text-blue-400" />
            </div>
          </div>
          <div>
            <p className={`text-2xl font-extrabold ${(summary?.balance || 0) >= 0 ? 'text-white' : 'text-red-400'}`}>
              {formatKES(summary?.balance)}
            </p>
            <p className="text-dark-400 text-xs mt-1">Net this month</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex items-center justify-between">
            <span className="text-dark-400 text-sm font-medium">Savings Rate</span>
            <div className="w-8 h-8 bg-purple-500/10 rounded-lg flex items-center justify-center">
              <PiggyBank size={15} className="text-purple-400" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-white">{summary?.savingsRate}%</p>
            <p className="text-dark-400 text-xs mt-1">Of income saved</p>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Income vs Expenses Trend */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-bold text-white">Income vs Expenses</h2>
              <p className="text-dark-400 text-xs mt-0.5">Last 6 months</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="Income" stroke="#22c55e" strokeWidth={2.5} fill="url(#colorIncome)" />
              <Area type="monotone" dataKey="Expenses" stroke="#ef4444" strokeWidth={2.5} fill="url(#colorExpenses)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Top Spending Categories */}
        <div className="card">
          <div className="mb-4">
            <h2 className="font-bold text-white">Spending Breakdown</h2>
            <p className="text-dark-400 text-xs mt-0.5">This month</p>
          </div>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatKES(v)} contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 12 }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-48 flex items-center justify-center">
              <p className="text-dark-500 text-sm">No expenses this month</p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white">Recent Transactions</h2>
            <a href="/transactions" className="text-primary-400 text-xs hover:text-primary-300">View all →</a>
          </div>
          <div className="space-y-3">
            {recentTransactions?.length > 0 ? recentTransactions.map(tx => (
              <div key={tx._id} className="flex items-center gap-3 p-3 bg-dark-700 rounded-xl hover:bg-dark-600 transition-colors">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-primary-500/10' : 'bg-red-500/10'}`}>
                  {tx.type === 'income' ? <ArrowUpRight size={16} className="text-primary-400" /> : <ArrowDownRight size={16} className="text-red-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">{tx.description || tx.category}</p>
                  <p className="text-dark-400 text-xs">{format(new Date(tx.date), 'MMM d')} · {tx.category}</p>
                </div>
                <span className={`font-bold text-sm ${tx.type === 'income' ? 'text-primary-400' : 'text-red-400'}`}>
                  {tx.type === 'income' ? '+' : '-'}{formatKES(tx.amount)}
                </span>
              </div>
            )) : (
              <p className="text-dark-500 text-sm text-center py-6">No transactions yet</p>
            )}
          </div>
        </div>

        {/* Budget Overview */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white">Budget Overview</h2>
            <a href="/budgets" className="text-primary-400 text-xs hover:text-primary-300">Manage →</a>
          </div>
          {budgetOverview ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-dark-700 rounded-xl p-3">
                  <p className="text-dark-400 text-xs">Total Budgeted</p>
                  <p className="text-white font-bold mt-1">{formatKES(budgetOverview.totalBudgeted)}</p>
                </div>
                <div className="bg-dark-700 rounded-xl p-3">
                  <p className="text-dark-400 text-xs">Total Spent</p>
                  <p className="text-white font-bold mt-1">{formatKES(budgetOverview.totalBudgetSpent)}</p>
                </div>
              </div>

              {budgetOverview.totalBudgeted > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-dark-400 text-xs">Overall Budget Usage</span>
                    <span className="text-dark-300 text-xs font-medium">
                      {Math.round((budgetOverview.totalBudgetSpent / budgetOverview.totalBudgeted) * 100)}%
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, (budgetOverview.totalBudgetSpent / budgetOverview.totalBudgeted) * 100)}%`,
                        background: budgetOverview.totalBudgetSpent > budgetOverview.totalBudgeted ? '#ef4444' : '#22c55e'
                      }}
                    />
                  </div>
                </div>
              )}

              {budgetOverview.overBudgetCount > 0 && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <AlertTriangle size={15} className="text-red-400 flex-shrink-0" />
                  <p className="text-red-400 text-sm">
                    <span className="font-bold">{budgetOverview.overBudgetCount}</span> category{budgetOverview.overBudgetCount > 1 ? 'ies' : 'y'} over budget
                  </p>
                </div>
              )}

              {budgetOverview.budgetCount === 0 && (
                <div className="flex items-center gap-2 p-3 bg-dark-700 rounded-xl">
                  <Target size={15} className="text-dark-400 flex-shrink-0" />
                  <p className="text-dark-400 text-sm">No budgets set for this month</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-dark-500 text-sm text-center py-6">Loading budget data...</p>
          )}
        </div>
      </div>
    </div>
  );
}
