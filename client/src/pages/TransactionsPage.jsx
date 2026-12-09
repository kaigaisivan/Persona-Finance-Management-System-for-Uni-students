import { useEffect, useState, useCallback } from 'react';
import api from '../api';
import { format } from 'date-fns';
import {
  Plus, Search, Filter, ArrowUpRight, ArrowDownRight,
  Trash2, Edit2, X, ChevronLeft, ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';

const formatKES = (n) => `KES ${Number(n || 0).toLocaleString()}`;

const PAYMENT_METHODS = ['cash', 'mpesa', 'bank', 'other'];

function TransactionModal({ onClose, onSave, initial = null }) {
  const [categories, setCategories] = useState({ expense: [], income: [] });
  const [form, setForm] = useState(initial || {
    type: 'expense', amount: '', category: '',
    description: '', date: format(new Date(), 'yyyy-MM-dd'),
    paymentMethod: 'mpesa'
  });

  useEffect(() => {
    api.get('/categories').then(r => setCategories(r.data.data));
  }, []);

  const currentCategories = categories[form.type] || [];

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (initial) {
        await api.put(`/transactions/${initial._id}`, form);
        toast.success('Transaction updated');
      } else {
        await api.post('/transactions', form);
        toast.success('Transaction added');
      }
      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save transaction');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-dark-800 border border-dark-700 rounded-2xl w-full max-w-md p-6 shadow-2xl animate-slide-up">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">{initial ? 'Edit' : 'Add'} Transaction</h2>
          <button onClick={onClose} className="text-dark-400 hover:text-white p-1"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Toggle */}
          <div className="grid grid-cols-2 gap-2 bg-dark-900 rounded-xl p-1">
            {['expense', 'income'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setForm(p => ({ ...p, type: t, category: '' }))}
                className={`py-2.5 rounded-lg text-sm font-semibold capitalize transition-all ${
                  form.type === t
                    ? t === 'income' ? 'bg-primary-500 text-white' : 'bg-red-500 text-white'
                    : 'text-dark-400 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount (KES)</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                placeholder="0.00"
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Date</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm(p => ({ ...p, date: e.target.value }))}
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Category</label>
            <select
              value={form.category}
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              className="input"
              required
            >
              <option value="">Select category</option>
              {currentCategories.map(c => (
                <option key={c.name} value={c.name}>{c.icon} {c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Description (optional)</label>
            <input
              type="text"
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="e.g. Lunch at cafeteria"
              className="input"
              maxLength={200}
            />
          </div>

          <div>
            <label className="label">Payment Method</label>
            <select
              value={form.paymentMethod}
              onChange={e => setForm(p => ({ ...p, paymentMethod: e.target.value }))}
              className="input"
            >
              {PAYMENT_METHODS.map(m => (
                <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center">
              {initial ? 'Update' : 'Add'} Transaction
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [filters, setFilters] = useState({ type: '', category: '', search: '' });
  const [page, setPage] = useState(1);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (filters.type) params.append('type', filters.type);
      if (filters.category) params.append('category', filters.category);
      const res = await api.get(`/transactions?${params}`);
      setTransactions(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    try {
      await api.delete(`/transactions/${id}`);
      toast.success('Transaction deleted');
      fetchTransactions();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const filtered = transactions.filter(tx =>
    !filters.search ||
    tx.description?.toLowerCase().includes(filters.search.toLowerCase()) ||
    tx.category?.toLowerCase().includes(filters.search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {showModal && (
        <TransactionModal
          initial={editTx}
          onClose={() => { setShowModal(false); setEditTx(null); }}
          onSave={fetchTransactions}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Transactions</h1>
          <p className="text-dark-400 text-sm mt-1">{pagination.total} total records</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => { setEditTx(null); setShowModal(true); }}
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="card-sm flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={filters.search}
            onChange={e => setFilters(p => ({ ...p, search: e.target.value }))}
            className="input pl-9 py-2 text-sm"
          />
        </div>
        <select
          value={filters.type}
          onChange={e => { setFilters(p => ({ ...p, type: e.target.value })); setPage(1); }}
          className="input py-2 text-sm w-36"
        >
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        {(filters.type || filters.search) && (
          <button
            onClick={() => setFilters({ type: '', category: '', search: '' })}
            className="btn-secondary py-2 text-sm"
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-700">
                <th className="text-left p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Type</th>
                <th className="text-left p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Description</th>
                <th className="text-left p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Category</th>
                <th className="text-left p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Method</th>
                <th className="text-left p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Date</th>
                <th className="text-right p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Amount</th>
                <th className="text-right p-4 text-dark-400 text-xs font-semibold uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i} className="border-b border-dark-700/50">
                    {[...Array(7)].map((_, j) => (
                      <td key={j} className="p-4"><div className="h-4 shimmer rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-dark-500">
                    No transactions found. Add your first one!
                  </td>
                </tr>
              ) : filtered.map(tx => (
                <tr key={tx._id} className="border-b border-dark-700/50 hover:bg-dark-700/30 transition-colors group">
                  <td className="p-4">
                    {tx.type === 'income'
                      ? <span className="badge-income"><ArrowUpRight size={11} />Income</span>
                      : <span className="badge-expense"><ArrowDownRight size={11} />Expense</span>
                    }
                  </td>
                  <td className="p-4 text-white text-sm font-medium max-w-48 truncate">
                    {tx.description || '—'}
                  </td>
                  <td className="p-4 text-dark-300 text-sm">{tx.category}</td>
                  <td className="p-4">
                    <span className="text-xs bg-dark-700 text-dark-300 px-2 py-0.5 rounded-full capitalize">
                      {tx.paymentMethod}
                    </span>
                  </td>
                  <td className="p-4 text-dark-400 text-sm">{format(new Date(tx.date), 'MMM d, yyyy')}</td>
                  <td className={`p-4 text-right font-bold font-mono text-sm ${tx.type === 'income' ? 'text-primary-400' : 'text-red-400'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatKES(tx.amount)}
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => { setEditTx({ ...tx, date: format(new Date(tx.date), 'yyyy-MM-dd') }); setShowModal(true); }}
                        className="p-1.5 text-dark-400 hover:text-white hover:bg-dark-600 rounded-lg transition-all"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(tx._id)}
                        className="p-1.5 text-dark-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between p-4 border-t border-dark-700">
            <p className="text-dark-400 text-sm">
              Page {pagination.page} of {pagination.pages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-secondary p-2 disabled:opacity-40"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                disabled={page === pagination.pages}
                className="btn-secondary p-2 disabled:opacity-40"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
