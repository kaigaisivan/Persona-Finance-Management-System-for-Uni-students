import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { Bell, Mail, CheckCircle, XCircle, Send, Loader, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function NotificationsPage() {
  const { user, updateUser } = useAuth();
  const [settings, setSettings] = useState({
    dailySummaryEnabled: user?.dailySummaryEnabled || false,
    summaryTime: user?.summaryTime || '21:00',
    budgetAlertsEnabled: user?.budgetAlertsEnabled !== false
  });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [emailStatus, setEmailStatus] = useState(null);

  const verifyEmail = async () => {
    setVerifying(true);
    try {
      const res = await api.get('/notifications/verify');
      setEmailStatus(res.data.success);
      if (res.data.success) toast.success('Email service connected!');
      else toast.error('Email connection failed. Check your .env settings.');
    } catch (err) {
      setEmailStatus(false);
      toast.error('Email verification failed');
    } finally {
      setVerifying(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const res = await api.put('/notifications/settings', settings);
      updateUser(res.data.user);
      toast.success('Notification settings saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const sendTestEmail = async () => {
    setTesting(true);
    try {
      const res = await api.post('/notifications/test');
      toast.success(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send test email');
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Notifications</h1>
        <p className="text-dark-400 text-sm mt-1">Manage your email notification preferences</p>
      </div>

      {/* Email Status */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              emailStatus === true ? 'bg-primary-500/10' :
              emailStatus === false ? 'bg-red-500/10' : 'bg-dark-700'
            }`}>
              <Mail size={18} className={
                emailStatus === true ? 'text-primary-400' :
                emailStatus === false ? 'text-red-400' : 'text-dark-400'
              } />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Email Service</p>
              <p className="text-dark-400 text-xs">
                {emailStatus === true ? '✅ Connected and ready' :
                 emailStatus === false ? '❌ Connection failed — check .env' :
                 'Click verify to test connection'}
              </p>
            </div>
          </div>
          <button onClick={verifyEmail} disabled={verifying} className="btn-secondary text-sm py-2">
            {verifying ? <Loader size={14} className="animate-spin" /> : 'Verify'}
          </button>
        </div>
      </div>

      {/* Daily Summary */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Bell size={16} className="text-primary-400" />
          <h3 className="font-bold text-white">Daily Spending Summary</h3>
        </div>

        <div className="flex items-center justify-between p-4 bg-dark-700/50 rounded-xl">
          <div>
            <p className="text-white font-semibold text-sm">Enable Daily Summary</p>
            <p className="text-dark-400 text-xs mt-0.5">Get a daily email with your spending breakdown</p>
          </div>
          <button
            onClick={() => setSettings(p => ({ ...p, dailySummaryEnabled: !p.dailySummaryEnabled }))}
            className={`w-12 h-6 rounded-full transition-all relative ${
              settings.dailySummaryEnabled ? 'bg-primary-500' : 'bg-dark-600'
            }`}
          >
            <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${
              settings.dailySummaryEnabled ? 'left-6' : 'left-0.5'
            }`} />
          </button>
        </div>

        {settings.dailySummaryEnabled && (
          <div>
            <label className="label flex items-center gap-2">
              <Clock size={14} /> Summary Time
            </label>
            <input
              type="time"
              value={settings.summaryTime}
              onChange={e => setSettings(p => ({ ...p, summaryTime: e.target.value }))}
              className="input"
            />
            <p className="text-dark-500 text-xs mt-1">
              Email will be sent daily at this time (East Africa Time)
            </p>
          </div>
        )}

        {/* Budget Alerts */}
        <div className="flex items-center justify-between p-4 bg-dark-700/50 rounded-xl">
          <div>
            <p className="text-white font-semibold text-sm">Budget Alerts</p>
            <p className="text-dark-400 text-xs mt-0.5">Get notified at 75% and 100% of budget</p>
          </div>
          <button
            onClick={() => setSettings(p => ({ ...p, budgetAlertsEnabled: !p.budgetAlertsEnabled }))}
            className={`w-12 h-6 rounded-full transition-all relative ${
              settings.budgetAlertsEnabled ? 'bg-primary-500' : 'bg-dark-600'
            }`}
          >
            <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all ${
              settings.budgetAlertsEnabled ? 'left-6' : 'left-0.5'
            }`} />
          </button>
        </div>

        {/* What you'll receive */}
        <div className="bg-dark-700/30 rounded-xl p-4">
          <p className="text-white text-sm font-semibold mb-3">📧 What you'll receive</p>
          <div className="space-y-2">
            {[
              { label: 'Daily spending total', enabled: settings.dailySummaryEnabled },
              { label: 'Category breakdown', enabled: settings.dailySummaryEnabled },
              { label: 'Daily average comparison', enabled: settings.dailySummaryEnabled },
              { label: 'Budget warnings (75%)', enabled: settings.budgetAlertsEnabled },
              { label: 'Budget exceeded alerts (100%)', enabled: settings.budgetAlertsEnabled }
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                {item.enabled
                  ? <CheckCircle size={14} className="text-primary-400 flex-shrink-0" />
                  : <XCircle size={14} className="text-dark-500 flex-shrink-0" />
                }
                <span className={`text-xs ${item.enabled ? 'text-dark-200' : 'text-dark-500'}`}>
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={saveSettings} disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? <><Loader size={16} className="animate-spin" /> Saving...</> : 'Save Settings'}
          </button>
          <button onClick={sendTestEmail} disabled={testing} className="btn-secondary">
            {testing ? <Loader size={16} className="animate-spin" /> : <><Send size={16} /> Test Email</>}
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="card bg-dark-800/50">
        <p className="text-dark-400 text-xs leading-relaxed">
          💡 <strong className="text-white">Tip:</strong> Click <strong className="text-white">"Test Email"</strong> to immediately receive a sample summary at <strong className="text-primary-400">{user?.email}</strong>. Make sure your Gmail app password is set in the server <code className="text-primary-400">.env</code> file.
        </p>
      </div>
    </div>
  );
}
