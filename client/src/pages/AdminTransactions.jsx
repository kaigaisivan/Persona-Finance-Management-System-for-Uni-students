import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Trash2, Edit, X, Save, Plus, Loader } from 'lucide-react';
import { adminApi } from './AdminDashboard';
import toast from 'react-hot-toast';

const CATEGORIES = ['Food & Dining','Transport','Rent','Tuition & Fees','Airtime & Bundles','Shopping','Entertainment','Healthcare','Utilities','M-Pesa Transfer','M-Pesa Charges','Cash Withdrawal','Savings','HELB Loan','Part-time Job','Business','Fuliza Loan','Other'];

const TransactionModal = ({ transaction, users, onClose, onSave }) => {
  const isEdit = !!transaction;
  const [form, setForm] = useState({
    userId: transaction?.user?._id || (users[0]?._id || ''),
    type: transaction?.type || 'expense',
    amount: transaction?.amount || '',
    category: transaction?.category || 'Food & Dining',
    description: transaction?.description || '',
    paymentMethod: transaction?.paymentMethod || 'mpesa',
    date: transaction?.date ? new Date(transaction.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = isEdit
      ? await adminApi(`/transactions/${transaction._id}`, { method: 'PUT', body: JSON.stringify(form) })
      : await adminApi('/transactions', { method: 'POST', body: JSON.stringify(form) });

    if (res.success) {
      toast.success(isEdit ? 'Transaction updated' : 'Transaction created');
      onSave(res.data, isEdit);
      onClose();
    } else {
      toast.error(res.message || 'Operation failed');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-white text-lg">{isEdit ? 'Edit Transaction' : 'Add Transaction'}</h3>
          <button onClick={onClose} className="p-2 text-dark-400 hover:text-white"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEdit && (
            <div>
              <label className="label">Student</label>
              <select value={form.userId} onChange={e => setForm(p => ({ ...p, userId: e.target.value }))} className="input" required>
                {users.map(u => <option key={u._id} value={u._id}>{u.name} — {u.email}</option>)}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type</label>
              <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} className="input">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="label">Amount (KES)</label>
              <input type="number" min="1" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">Category</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className="input">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select value={form.paymentMethod} onChange={e => setForm(p => ({ ...p, paymentMethod: e.target.value }))} className="input">
                <option value="mpesa">M-Pesa</option>
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="card">Card</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <input type="text" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional description" className="input" />
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} className="input" required />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <><Loader size={16} className="animate-spin" /> Saving...</> : <><Save size={16} /> {isEdit ? 'Save Changes' : 'Add Transaction'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function AdminTransactions() {
  const [data, setData] = useState({ data: [], pagination: {} });
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [editingTxn, setEditingTxn] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      adminApi(`/transactions?page=${page}`),
      adminApi('/users')
    ]).then(([txnRes, userRes]) => {
      if (txnRes.success) setData(txnRes);
      if (userRes.success) setUsers(userRes.data);
      setLoading(false);
    });
  }, [page]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    setDeleting(id);
    const res = await adminApi(`/transactions/${id}`, { method: 'DELETE' });
    if (res.success) {
      setData(prev => ({ ...prev, data: prev.data.filter(t => t._id !== id) }));
      toast.success('Transaction deleted');
    } else {
      toast.error('Failed to delete');
    }
    setDeleting(null);
  };

  const handleSave = (txn, isEdit) => {
    if (isEdit) {
      setData(prev => ({ ...prev, data: prev.data.map(t => t._id === txn._id ? txn : t) }));
    } else {
      setData(prev => ({ ...prev, data: [txn, ...prev.data] }));
    }
  };

  return (
    <div className="space-y-6">
      {(editingTxn || showAdd) && (
        <TransactionModal
          transaction={editingTxn}
          users={users}
          onClose={() => { setEditingTxn(null); setShowAdd(false); }}
          onSave={handleSave}
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Transactions</h1>
          <p className="text-dark-400 text-sm mt-1">{data.pagination?.total?.toLocaleString() || 0} total</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary py-2">
          <Plus size={16} /> Add Transaction
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-dark-800">
              <tr>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Student</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Type</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Category</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Description</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Method</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Date</th>
                <th className="text-right py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Amount</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(10)].map((_, i) => (
                  <tr key={i} className="border-t border-dark-700/50">
                    <td colSpan="8" className="py-3 px-4"><div className="h-4 shimmer rounded" /></td>
                  </tr>
                ))
              ) : data.data.map((txn, i) => (
                <tr key={i} className="border-t border-dark-700/50 hover:bg-dark-700/20">
                  <td className="py-3 px-4">
                    <p className="text-white text-xs font-medium">{txn.user?.name || 'Unknown'}</p>
                    <p className="text-dark-500 text-xs">{txn.user?.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      txn.type === 'income' ? 'bg-primary-500/10 text-primary-400' : 'bg-red-500/10 text-red-400'
                    }`}>{txn.type}</span>
                  </td>
                  <td className="py-3 px-4 text-dark-300 text-xs">{txn.category}</td>
                  <td className="py-3 px-4 text-dark-400 text-xs max-w-xs truncate">{txn.description || '—'}</td>
                  <td className="py-3 px-4 text-dark-400 text-xs capitalize">{txn.paymentMethod || 'cash'}</td>
                  <td className="py-3 px-4 text-dark-400 text-xs">{new Date(txn.date).toLocaleDateString('en-KE')}</td>
                  <td className={`py-3 px-4 text-right font-semibold text-sm ${txn.type === 'income' ? 'text-primary-400' : 'text-red-400'}`}>
                    {txn.type === 'income' ? '+' : '-'}KES {txn.amount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1">
                      <button onClick={() => setEditingTxn(txn)} className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg">
                        <Edit size={14} />
                      </button>
                      <button onClick={() => handleDelete(txn._id)} disabled={deleting === txn._id} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg">
                        {deleting === txn._id ? <Loader size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data.pagination?.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-dark-700">
            <p className="text-dark-400 text-sm">Page {data.pagination.page} of {data.pagination.pages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">
                <ChevronLeft size={16} />
              </button>
              <button onClick={() => setPage(p => Math.min(data.pagination.pages, p + 1))} disabled={page === data.pagination.pages} className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-40">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
