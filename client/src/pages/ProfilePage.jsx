import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { User, Settings, Shield, Save, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    currency: user?.currency || 'KES',
    monthlyBudgetLimit: user?.monthlyBudgetLimit || '',
    savingsGoal: user?.savingsGoal || ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.put('/auth/profile', form);
      updateUser(res.data.user);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Profile</h1>
        <p className="text-dark-400 text-sm mt-1">Manage your account settings</p>
      </div>

      {/* Avatar */}
      <div className="card flex items-center gap-5">
        <div className="w-16 h-16 gradient-green rounded-2xl flex items-center justify-center flex-shrink-0">
          <span className="text-white font-extrabold text-2xl">{user?.name?.[0]?.toUpperCase()}</span>
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">{user?.name}</h2>
          <p className="text-dark-400 text-sm">{user?.email}</p>
          <p className="text-dark-500 text-xs mt-1">Member since {new Date(user?.createdAt || Date.now()).toLocaleDateString('en-KE', { month: 'long', year: 'numeric' })}</p>
        </div>
      </div>

      {/* Settings form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <User size={16} className="text-primary-400" />
            <h3 className="font-bold text-white">Personal Information</h3>
          </div>
          <div>
            <label className="label">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Email Address</label>
            <input type="email" value={user?.email} disabled className="input opacity-50 cursor-not-allowed" />
            <p className="text-dark-500 text-xs mt-1">Email cannot be changed</p>
          </div>
        </div>

        {/* M-Pesa Phone Number */}
        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Smartphone size={16} className="text-primary-400" />
            <h3 className="font-bold text-white">M-Pesa Phone Number</h3>
          </div>
          <div>
            <label className="label">Phone Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
              placeholder="e.g. 254712345678"
              className="input"
            />
            <p className="text-dark-500 text-xs mt-1">
              Used to auto-link M-Pesa payments to your account. Format: <span className="text-primary-400 font-mono">2547XXXXXXXX</span>
            </p>
          </div>
        </div>

        <div className="card space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Settings size={16} className="text-primary-400" />
            <h3 className="font-bold text-white">Financial Preferences</h3>
          </div>
          <div>
            <label className="label">Currency</label>
            <select value={form.currency} onChange={e => setForm(p => ({ ...p, currency: e.target.value }))} className="input">
              <option value="KES">KES — Kenyan Shilling</option>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
            </select>
          </div>
          <div>
            <label className="label">Monthly Budget Limit (optional)</label>
            <input
              type="number"
              min="0"
              value={form.monthlyBudgetLimit}
              onChange={e => setForm(p => ({ ...p, monthlyBudgetLimit: e.target.value }))}
              placeholder="e.g. 20000"
              className="input"
            />
            <p className="text-dark-500 text-xs mt-1">Your overall monthly spending limit</p>
          </div>
          <div>
            <label className="label">Monthly Savings Goal (optional)</label>
            <input
              type="number"
              min="0"
              value={form.savingsGoal}
              onChange={e => setForm(p => ({ ...p, savingsGoal: e.target.value }))}
              placeholder="e.g. 5000"
              className="input"
            />
            <p className="text-dark-500 text-xs mt-1">How much you aim to save each month</p>
          </div>
        </div>

        <div className="card bg-dark-800/50 border-dark-700/50">
          <div className="flex items-center gap-2 mb-3">
            <Shield size={16} className="text-primary-400" />
            <h3 className="font-bold text-white">Security</h3>
          </div>
          <p className="text-dark-400 text-sm">
            Your data is secured with <span className="text-primary-400">JWT authentication</span> and{' '}
            <span className="text-primary-400">bcrypt password hashing</span>. All connections use HTTPS encryption.
          </p>
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving...
            </span>
          ) : (
            <>
              <Save size={16} />
              Save Changes
            </>
          )}
        </button>
      </form>
    </div>
  );
}
