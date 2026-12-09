import { useEffect, useState } from 'react';
import api from '../api';
import { Plus, X, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const formatKES = (n) => `KES ${Number(n || 0).toLocaleString()}`;

function BudgetModal({ onClose, onSave }) {
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    category: '',
    limit: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data.data.expense || []));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/budgets', { ...form, limit: parseFloat(form.limit) });
      toast.success('Budget saved!');
      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save budget');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-dark-800 border border-dark-700 rounded-2xl w-full max-w-sm p-6 shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Set Budget</h2>
          <button onClick={onClose} className="text-dark-400 hover:text-white p-1"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Category</label>
            <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className="input" required>
              <option value="">Select category</option>
              {categories.map(c => <option key={c.name} value={c.name}>{c.icon} {c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Monthly Limit (KES)</label>
            <input type="number" min="1" value={form.limit} onChange={e => setForm(p => ({ ...p, limit: e.target.value }))} placeholder="5000" className="input" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Month</label>
              <select value={form.month} onChange={e => setForm(p => ({ ...p, month: parseInt(e.target.value) }))} className="input">
                {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Year</label>
              <input type="number" value={form.year} onChange={e => setForm(p => ({ ...p, year: parseInt(e.target.value) }))} className="input" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">Save Budget</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function BudgetsPage() {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const fetchBudgets = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/budgets?month=${selectedMonth}&year=${selectedYear}`);
      setBudgets(res.data.data);
    } catch {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBudgets(); }, [selectedMonth, selectedYear]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this budget?')) return;
    try {
      await api.delete(`/budgets/${id}`);
      toast.success('Budget deleted');
      fetchBudgets();
    } catch { toast.error('Failed to delete'); }
  };

  const totalBudgeted = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const overBudget = budgets.filter(b => b.spent > b.limit);

  return (
    <div className="space-y-6">
      {showModal && <BudgetModal onClose={() => setShowModal(false)} onSave={fetchBudgets} />}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Budgets</h1>
          <p className="text-dark-400 text-sm mt-1">Track your spending limits</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />Set Budget
        </button>
      </div>

      {/* Month selector */}
      <div className="flex gap-3">
        <select value={selectedMonth} onChange={e => setSelectedMonth(parseInt(e.target.value))} className="input w-40 py-2 text-sm">
          {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
        </select>
        <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))} className="input w-28 py-2 text-sm">
          {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* Summary */}
      {budgets.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-sm">
            <p className="text-dark-400 text-xs font-medium">Total Budgeted</p>
            <p className="text-2xl font-extrabold text-white mt-1">{formatKES(totalBudgeted)}</p>
          </div>
          <div className="card-sm">
            <p className="text-dark-400 text-xs font-medium">Total Spent</p>
            <p className={`text-2xl font-extrabold mt-1 ${totalSpent > totalBudgeted ? 'text-red-400' : 'text-white'}`}>{formatKES(totalSpent)}</p>
          </div>
          <div className="card-sm">
            <p className="text-dark-400 text-xs font-medium">Remaining</p>
            <p className={`text-2xl font-extrabold mt-1 ${totalBudgeted - totalSpent < 0 ? 'text-red-400' : 'text-primary-400'}`}>
              {formatKES(totalBudgeted - totalSpent)}
            </p>
          </div>
        </div>
      )}

      {overBudget.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
          <AlertTriangle size={18} className="text-red-400 flex-shrink-0" />
          <div>
            <p className="text-red-400 font-semibold text-sm">Over Budget Alert</p>
            <p className="text-red-400/70 text-xs mt-0.5">
              {overBudget.map(b => b.category).join(', ')} exceeded their limit
            </p>
          </div>
        </div>
      )}

      {/* Budget Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-44 shimmer rounded-2xl" />)}
        </div>
      ) : budgets.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center">
          <div className="w-16 h-16 bg-dark-700 rounded-2xl flex items-center justify-center mb-4">
            <TrendingUp size={28} className="text-dark-500" />
          </div>
          <p className="text-white font-semibold">No budgets set</p>
          <p className="text-dark-400 text-sm mt-1 mb-4">Set spending limits for {MONTHS[selectedMonth - 1]}</p>
          <button className="btn-primary" onClick={() => setShowModal(true)}><Plus size={16} />Create Budget</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map(budget => {
            const pct = budget.limit > 0 ? (budget.spent / budget.limit) * 100 : 0;
            const isOver = budget.spent > budget.limit;
            const remaining = budget.limit - budget.spent;
            const barColor = isOver ? '#ef4444' : pct > 80 ? '#f97316' : '#22c55e';

            return (
              <div key={budget._id} className={`card hover:border-dark-600 transition-all ${isOver ? 'border-red-500/30' : ''}`}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-white font-bold">{budget.category}</h3>
                    <p className="text-dark-400 text-xs mt-0.5">
                      {MONTHS[budget.month - 1]} {budget.year}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {isOver
                      ? <AlertTriangle size={16} className="text-red-400" />
                      : <CheckCircle size={16} className="text-primary-400" />
                    }
                    <button
                      onClick={() => handleDelete(budget._id)}
                      className="ml-1 text-dark-600 hover:text-red-400 transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${Math.min(100, pct)}%`, background: barColor }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-dark-400">Spent: <span className="text-white font-semibold">{formatKES(budget.spent)}</span></span>
                    <span className="text-dark-400">Limit: <span className="text-white font-semibold">{formatKES(budget.limit)}</span></span>
                  </div>
                  <div className={`text-center py-1.5 rounded-lg text-xs font-semibold ${isOver ? 'bg-red-500/10 text-red-400' : 'bg-primary-500/10 text-primary-400'}`}>
                    {isOver ? `Over by ${formatKES(Math.abs(remaining))}` : `${formatKES(remaining)} remaining (${Math.round(pct)}%)`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
