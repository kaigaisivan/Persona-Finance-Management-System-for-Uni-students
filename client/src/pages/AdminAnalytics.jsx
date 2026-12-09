import { useState, useEffect } from 'react';
import { adminApi } from './AdminDashboard';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';

const COLORS = ['#22c55e','#3b82f6','#f97316','#a855f7','#ec4899','#14b8a6','#eab308','#ef4444','#06b6d4','#84cc16'];

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi('/analytics').then(res => {
      if (res.success) setData(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-48 shimmer rounded-lg" />
      <div className="grid grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => <div key={i} className="h-64 shimmer rounded-2xl" />)}
      </div>
    </div>
  );

  if (!data) return null;

  const { categoryBreakdown, paymentMethods, dailyVolume, userActivity } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Analytics</h1>
        <p className="text-dark-400 text-sm mt-1">System-wide spending patterns and insights</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Pie */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Spending by Category</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={categoryBreakdown.slice(0, 8)}
                dataKey="total"
                nameKey="_id"
                cx="50%" cy="50%"
                outerRadius={90}
                label={({ _id, percent }) => `${_id} ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
                fontSize={10}
              >
                {categoryBreakdown.slice(0, 8).map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={v => `KES ${v.toLocaleString()}`} contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Payment Methods */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Payment Methods</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={paymentMethods}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="_id" tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip formatter={v => v.toLocaleString()} contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} name="Transactions" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Daily Volume */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Daily Transaction Volume (Last 30 Days)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={dailyVolume}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="_id" tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={v => v.slice(5)} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }} />
              <Line type="monotone" dataKey="count" stroke="#22c55e" strokeWidth={2} dot={false} name="Transactions" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Most Active Users */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Most Active Students</h3>
          <div className="space-y-3">
            {userActivity.map((u, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-dark-700/50 rounded-xl">
                <div className="w-8 h-8 gradient-green rounded-lg flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-xs">{u.user.name[0].toUpperCase()}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium text-sm truncate">{u.user.name}</p>
                  <p className="text-dark-400 text-xs">{u.user.email}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-white font-bold text-sm">{u.txnCount} txns</p>
                  <p className="text-dark-400 text-xs">KES {u.totalSpent.toLocaleString()}</p>
                </div>
              </div>
            ))}
            {userActivity.length === 0 && (
              <p className="text-dark-500 text-sm text-center py-8">No activity data yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
