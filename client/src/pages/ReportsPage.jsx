import { useEffect, useState } from 'react';
import api from '../api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import { BarChart3, Download, FileText, Calendar, CalendarDays, CalendarRange } from 'lucide-react';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const COLORS = ['#22c55e','#3b82f6','#f97316','#a855f7','#ec4899','#14b8a6','#eab308','#ef4444','#06b6d4','#84cc16'];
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

export default function ReportsPage() {
  const [reportType, setReportType] = useState('monthly');
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [day, setDay] = useState(new Date().getDate());
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [monthly, setMonthly] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      try {
        const [monthlyRes, catRes] = await Promise.all([
          api.get(`/transactions/summary/monthly?year=${year}`),
          api.get(`/transactions/summary/categories?month=${month}&year=${year}`)
        ]);

        const monthMap = {};
        monthlyRes.data.data.forEach(item => {
          const m = item._id.month;
          if (!monthMap[m]) monthMap[m] = { month: MONTHS[m - 1], Income: 0, Expenses: 0 };
          if (item._id.type === 'income') monthMap[m].Income = item.total;
          else monthMap[m].Expenses = item.total;
        });

        const allMonths = MONTHS.map((name, i) => ({
          month: name,
          Income: monthMap[i + 1]?.Income || 0,
          Expenses: monthMap[i + 1]?.Expenses || 0,
          Net: (monthMap[i + 1]?.Income || 0) - (monthMap[i + 1]?.Expenses || 0)
        }));

        setMonthly(allMonths);
        setCategoryData(catRes.data.data.map(c => ({ name: c._id, value: c.total })));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [year, month]);

  const totalIncome = monthly.reduce((s, m) => s + m.Income, 0);
  const totalExpenses = monthly.reduce((s, m) => s + m.Expenses, 0);
  const netSavings = totalIncome - totalExpenses;

  const handleDownload = (format) => {
    const token = localStorage.getItem('pfms_token');
    let url = `http://localhost:5000/api/reports/download/${format}?token=${token}&type=${reportType}`;

    if (reportType === 'daily') {
      url += `&day=${day}&month=${month}&year=${year}`;
    } else if (reportType === 'monthly') {
      url += `&month=${month}&year=${year}`;
    } else if (reportType === 'custom') {
      if (!startDate || !endDate) { alert('Please select start and end dates'); return; }
      url += `&startDate=${startDate}&endDate=${endDate}`;
    }

    if (format === 'pdf') {
      window.open(url, '_blank');
    } else {
      window.location.href = url;
    }
  };

  // Get days in selected month
  const daysInMonth = new Date(year, month, 0).getDate();

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-48 shimmer rounded-lg" />
      <div className="grid grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-24 shimmer rounded-2xl" />)}
      </div>
      <div className="h-80 shimmer rounded-2xl" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Financial Reports</h1>
          <p className="text-dark-400 text-sm mt-1">View and download your financial reports</p>
        </div>
      </div>

      {/* Report Type Selector */}
      <div className="card">
        <h3 className="font-bold text-white mb-4 text-sm">Report Type & Period</h3>

        {/* Type tabs */}
        <div className="flex gap-2 mb-4">
          {[
            { value: 'daily', label: 'Daily', icon: CalendarDays },
            { value: 'monthly', label: 'Monthly', icon: Calendar },
            { value: 'custom', label: 'Custom Range', icon: CalendarRange }
          ].map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              onClick={() => setReportType(value)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                reportType === value
                  ? 'gradient-green text-white'
                  : 'bg-dark-700 text-dark-400 hover:text-white'
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {/* Date selectors */}
        <div className="flex flex-wrap gap-3 items-end">
          {reportType === 'daily' && (
            <>
              <div>
                <label className="label text-xs">Day</label>
                <select value={day} onChange={e => setDay(parseInt(e.target.value))} className="input py-2 text-sm w-20">
                  {[...Array(daysInMonth)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label text-xs">Month</label>
                <select value={month} onChange={e => setMonth(parseInt(e.target.value))} className="input py-2 text-sm">
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label text-xs">Year</label>
                <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="input py-2 text-sm w-24">
                  {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </>
          )}

          {reportType === 'monthly' && (
            <>
              <div>
                <label className="label text-xs">Month</label>
                <select value={month} onChange={e => setMonth(parseInt(e.target.value))} className="input py-2 text-sm">
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="label text-xs">Year</label>
                <select value={year} onChange={e => setYear(parseInt(e.target.value))} className="input py-2 text-sm w-24">
                  {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </>
          )}

          {reportType === 'custom' && (
            <>
              <div>
                <label className="label text-xs">Start Date</label>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input py-2 text-sm" />
              </div>
              <div>
                <label className="label text-xs">End Date</label>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="input py-2 text-sm" />
              </div>
            </>
          )}

          {/* Download buttons */}
          <div className="flex gap-2 ml-auto">
            <button onClick={() => handleDownload('pdf')} className="btn-primary py-2 text-sm flex items-center gap-2">
              <FileText size={15} /> PDF
            </button>
            <button onClick={() => handleDownload('csv')} className="btn-secondary py-2 text-sm flex items-center gap-2">
              <Download size={15} /> CSV
            </button>
          </div>
        </div>
      </div>

      {/* Annual Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card bg-primary-500/5 border-primary-500/20">
          <p className="text-primary-400 text-xs font-semibold uppercase tracking-wider">Annual Income</p>
          <p className="text-2xl font-extrabold text-white mt-1">{formatKES(totalIncome)}</p>
          <p className="text-dark-400 text-xs mt-1">{year} total</p>
        </div>
        <div className="card bg-red-500/5 border-red-500/20">
          <p className="text-red-400 text-xs font-semibold uppercase tracking-wider">Annual Expenses</p>
          <p className="text-2xl font-extrabold text-white mt-1">{formatKES(totalExpenses)}</p>
          <p className="text-dark-400 text-xs mt-1">{year} total</p>
        </div>
        <div className={`card ${netSavings >= 0 ? 'bg-primary-500/5 border-primary-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
          <p className={`text-xs font-semibold uppercase tracking-wider ${netSavings >= 0 ? 'text-primary-400' : 'text-red-400'}`}>Net Savings</p>
          <p className={`text-2xl font-extrabold mt-1 ${netSavings >= 0 ? 'text-primary-400' : 'text-red-400'}`}>{formatKES(netSavings)}</p>
          <p className="text-dark-400 text-xs mt-1">{year} total</p>
        </div>
      </div>

      {/* Monthly Bar Chart */}
      <div className="card">
        <h3 className="font-bold text-white mb-4 flex items-center gap-2">
          <BarChart3 size={16} className="text-primary-400" />
          Monthly Income vs Expenses — {year}
        </h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={monthly} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
            <Bar dataKey="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
            <Bar dataKey="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Pie Chart */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">
            Spending by Category — {MONTH_NAMES[month - 1]}
          </h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                  {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(value) => formatKES(value)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-dark-500">No expense data for this month</div>
          )}
        </div>

        {/* Net Savings Line Chart */}
        <div className="card">
          <h3 className="font-bold text-white mb-4">Net Savings Trend — {year}</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={monthly} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="Net" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e', r: 4 }} name="Net Savings" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
