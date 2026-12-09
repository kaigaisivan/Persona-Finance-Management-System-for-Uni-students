import { useState, useEffect } from 'react';
import { Trash2, Search, Loader, Edit, X, Save, Plus, UserPlus } from 'lucide-react';
import { adminApi } from './AdminDashboard';
import toast from 'react-hot-toast';

const CreateUserModal = ({ onClose, onSave }) => {
  const [form, setForm] = useState({
    name: '', email: '', password: '', phone: '',
    currency: 'KES', monthlyBudgetLimit: '', savingsGoal: ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await adminApi('/users', {
      method: 'POST',
      body: JSON.stringify(form)
    });
    if (res.success) {
      toast.success('User created successfully');
      onSave(res.data);
      onClose();
    } else {
      toast.error(res.message || 'Failed to create user');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-white text-lg">Create New Student</h3>
          <button onClick={onClose} className="p-2 text-dark-400 hover:text-white"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. John Doe" className="input" required />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="student@gmail.com" className="input" required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Min 6 characters" className="input" required minLength={6} />
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="text" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="254712345678" className="input" />
            </div>
            <div>
              <label className="label">Currency</label>
              <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))} className="input">
                <option value="KES">KES</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="label">Monthly Budget Limit</label>
              <input type="number" value={form.monthlyBudgetLimit} onChange={e => setForm(p => ({ ...p, monthlyBudgetLimit: e.target.value }))} placeholder="e.g. 20000" className="input" />
            </div>
          </div>
          <div>
            <label className="label">Savings Goal</label>
            <input type="number" value={form.savingsGoal} onChange={e => setForm(p => ({ ...p, savingsGoal: e.target.value }))} placeholder="e.g. 5000" className="input" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <><Loader size={16} className="animate-spin" /> Creating...</> : <><UserPlus size={16} /> Create Student</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const EditUserModal = ({ user, onClose, onSave }) => {
  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    currency: user.currency || 'KES',
    monthlyBudgetLimit: user.monthlyBudgetLimit || '',
    savingsGoal: user.savingsGoal || '',
    password: ''
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await adminApi(`/users/${user._id}`, {
      method: 'PUT',
      body: JSON.stringify(form)
    });
    if (res.success) {
      toast.success('User updated successfully');
      onSave(res.data);
      onClose();
    } else {
      toast.error(res.message || 'Update failed');
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="font-bold text-white text-lg">Edit User</h3>
          <button onClick={onClose} className="p-2 text-dark-400 hover:text-white"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">Phone</label>
              <input type="text" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="254712345678" className="input" />
            </div>
            <div>
              <label className="label">Currency</label>
              <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))} className="input">
                <option value="KES">KES</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
              </select>
            </div>
            <div>
              <label className="label">Monthly Budget Limit</label>
              <input type="number" value={form.monthlyBudgetLimit} onChange={e => setForm(p => ({ ...p, monthlyBudgetLimit: e.target.value }))} className="input" />
            </div>
            <div>
              <label className="label">Savings Goal</label>
              <input type="number" value={form.savingsGoal} onChange={e => setForm(p => ({ ...p, savingsGoal: e.target.value }))} className="input" />
            </div>
          </div>
          <div>
            <label className="label">New Password <span className="text-dark-500">(leave blank to keep current)</span></label>
            <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Min 6 characters" className="input" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <><Loader size={16} className="animate-spin" /> Saving...</> : <><Save size={16} /> Save Changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    adminApi('/users').then(res => {
      if (res.success) setUsers(res.data);
      setLoading(false);
    });
  }, []);

  const handleDelete = async (userId, userName) => {
    if (!window.confirm(`Delete ${userName} and all their data? This cannot be undone.`)) return;
    setDeleting(userId);
    const res = await adminApi(`/users/${userId}`, { method: 'DELETE' });
    if (res.success) {
      setUsers(prev => prev.filter(u => u._id !== userId));
      toast.success('User deleted');
    } else {
      toast.error(res.message || 'Failed to delete');
    }
    setDeleting(null);
  };

  const handleCreate = (newUser) => {
    setUsers(prev => [{ ...newUser, txnCount: 0, lastActivity: newUser.createdAt }, ...prev]);
  };

  const handleSave = (updatedUser) => {
    setUsers(prev => prev.map(u => u._id === updatedUser._id ? { ...u, ...updatedUser } : u));
  };

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div className="space-y-4">
      <div className="h-8 w-48 shimmer rounded-lg" />
      {[...Array(5)].map((_, i) => <div key={i} className="h-16 shimmer rounded-xl" />)}
    </div>
  );

  return (
    <div className="space-y-6">
      {showCreate && (
        <CreateUserModal onClose={() => setShowCreate(false)} onSave={handleCreate} />
      )}
      {editingUser && (
        <EditUserModal user={editingUser} onClose={() => setEditingUser(null)} onSave={handleSave} />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">Users</h1>
          <p className="text-dark-400 text-sm mt-1">{users.length} registered students</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary py-2">
          <UserPlus size={16} /> Add Student
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or email..." className="input pl-10" />
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-dark-800">
              <tr>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Student</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Phone</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Transactions</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Last Activity</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Joined</th>
                <th className="text-left py-3 px-4 text-dark-400 font-semibold text-xs uppercase">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user, i) => (
                <tr key={i} className="border-t border-dark-700/50 hover:bg-dark-700/20">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 gradient-green rounded-lg flex items-center justify-center flex-shrink-0">
                        <span className="text-white font-bold text-xs">{user.name[0].toUpperCase()}</span>
                      </div>
                      <div>
                        <p className="text-white font-medium">{user.name}</p>
                        <p className="text-dark-400 text-xs">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-dark-300">{user.phone || '—'}</td>
                  <td className="py-3 px-4">
                    <span className="text-white font-semibold">{user.txnCount}</span>
                    <span className="text-dark-500 text-xs ml-1">txns</span>
                  </td>
                  <td className="py-3 px-4 text-dark-400 text-xs">{new Date(user.lastActivity).toLocaleDateString('en-KE')}</td>
                  <td className="py-3 px-4 text-dark-400 text-xs">{new Date(user.createdAt).toLocaleDateString('en-KE')}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1">
                      <button onClick={() => setEditingUser(user)} className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-all">
                        <Edit size={14} />
                      </button>
                      <button onClick={() => handleDelete(user._id, user.name)} disabled={deleting === user._id} className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                        {deleting === user._id ? <Loader size={14} className="animate-spin" /> : <Trash2 size={14} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="6" className="py-12 text-center text-dark-500">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
