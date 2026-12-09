import { useState, useEffect } from 'react';
import { Users, ArrowUpDown, TrendingUp, TrendingDown, Activity, Calendar } from 'lucide-react';
import { adminApi } from './AdminDashboard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const StatCard = ({ label, value, icon: Icon, color, sub }) => (
  <div className={`card border-l-4 ${color}`}>
    <div className="flex items-center justify-between">
      <div>
        <p className="text-dark-400 text-xs font-semibold uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-extrabold text-white mt-1">{value}</p>
        {sub && <p className="text-dark-500 text-xs mt-1">{sub}</p>}
      </div>
      <div className="w-12 h-12 bg-dark-700 rounded-xl flex items-center justify-center">
        <Icon size={20} className="text-dark-300" />
      </div>
    </div>
  </div>
);

export default function AdminHome() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi('/dashboard').then(res => {
      if (res.success) setData(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-28 shimmer rounded-2xl" />)}
      </div>
    </div>
  );

  if (!data) return null;

  const { stats, recentUsers, topCategories } = data;

  // Build chart data
  const chartMap = {};
  data.monthlyTrend.forEach(item => {
    const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
    if (!chartMap[key]) chartMap[key] = { month: key, Income: 0, Expenses: 0 };
    if (item._id.type === 'income') chartMap[key].Income = item.total;
    else chartMap[key].Expenses = item.total;
  });
  const chartData = Object.values(chartMap).slice(-6);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Admin Dashboard</h1>
        <p className="text-dark-400 text-sm mt-1">System overview and statistics</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Users" value={stats.totalUsers} icon={Users} color="border-primary-500" sub="Registered students" />
        <StatCard label="Total Transactions" value={stats.totalTransactions.toLocaleString()} icon={ArrowUpDown} color="border-blue-500" sub={`${stats.todayTransactions} today`} />
        <StatCard label="Total Income" value={`KES ${stats.income.toLocaleString()}`} icon={TrendingUp} color="border-green-500" sub="All time" />
        <StatCard label="Total Expenses" value={`KES ${stats.expenses.toLocaleString()}`} icon={TrendingDown} color="border-red-500" sub="All time" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Trend Chart */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Transaction Trend (Last 6 Months)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip formatter={v => `KES ${v.toLocaleString()}`} contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Categories */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Top Spending Categories</h3>
          <div className="space-y-3">
            {topCategories.map((cat, i) => {
              const maxTotal = topCategories[0]?.total || 1;
              return (
                <div key={i}>
                  <div className="flex justify-between mb-1">
                    <span className="text-dark-200 text-sm">{cat._id}</span>
                    <span className="text-white font-semibold text-sm">KES {cat.total.toLocaleString()}</span>
                  </div>
                  <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                    <div className="h-full bg-primary-500 rounded-full" style={{ width: `${(cat.total / maxTotal) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Users */}
      <div className="card">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <Users size={16} className="text-primary-400" /> Recently Registered Students
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-dark-700">
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Name</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Email</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Joined</th>
              </tr>
            </thead>
            <tbody>
              {recentUsers.map((user, i) => (
                <tr key={i} className="border-b border-dark-700/50 hover:bg-dark-700/30">
                  <td className="py-3 px-4 text-white font-medium">{user.name}</td>
                  <td className="py-3 px-4 text-dark-400">{user.email}</td>
                  <td className="py-3 px-4 text-dark-400">{new Date(user.createdAt).toLocaleDateString('en-KE')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
