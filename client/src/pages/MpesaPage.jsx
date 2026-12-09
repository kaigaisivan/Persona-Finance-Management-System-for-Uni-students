import { useState } from 'react';
import api from '../api';
import { Smartphone, CheckCircle, XCircle, Loader, Shield, Info } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MpesaPage() {
  const [form, setForm] = useState({ phone: '', amount: '', description: '' });
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [credentialsOk, setCredentialsOk] = useState(null);

  // Test if M-Pesa credentials are working
  const testCredentials = async () => {
    setTestLoading(true);
    try {
      const res = await api.get('/mpesa/token');
      setCredentialsOk(true);
      toast.success('M-Pesa credentials are working!');
    } catch (err) {
      setCredentialsOk(false);
      toast.error(err.response?.data?.message || 'Credentials failed');
    } finally {
      setTestLoading(false);
    }
  };

  const handleSTKPush = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await api.post('/mpesa/stkpush', {
        phone: form.phone,
        amount: parseFloat(form.amount),
        description: form.description
      });

      setResult({ success: true, data: res.data });
      toast.success('Check your phone for the M-Pesa prompt!');
    } catch (err) {
      setResult({
        success: false,
        message: err.response?.data?.message || 'STK Push failed'
      });
      toast.error(err.response?.data?.message || 'STK Push failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">M-Pesa Integration</h1>
        <p className="text-dark-400 text-sm mt-1">Send and track M-Pesa payments</p>
      </div>

      {/* Sandbox Notice */}
      <div className="flex gap-3 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-xl">
        <Info size={18} className="text-yellow-400 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-yellow-400 font-semibold text-sm">Sandbox Mode</p>
          <p className="text-yellow-400/70 text-xs mt-0.5">
            Currently using Safaricom test environment. Use test phone <strong>254708374149</strong> and PIN <strong>1234</strong> for testing.
            Switch to production in <code>.env</code> by setting <code>MPESA_ENV=production</code>.
          </p>
        </div>
      </div>

      {/* Test Credentials */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              credentialsOk === true ? 'bg-primary-500/10' :
              credentialsOk === false ? 'bg-red-500/10' : 'bg-dark-700'
            }`}>
              <Shield size={18} className={
                credentialsOk === true ? 'text-primary-400' :
                credentialsOk === false ? 'text-red-400' : 'text-dark-400'
              } />
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Credentials Status</p>
              <p className="text-dark-400 text-xs">
                {credentialsOk === true ? '✅ Connected to Daraja API' :
                 credentialsOk === false ? '❌ Invalid credentials' :
                 'Click test to verify your M-Pesa credentials'}
              </p>
            </div>
          </div>
          <button
            onClick={testCredentials}
            disabled={testLoading}
            className="btn-secondary text-sm py-2"
          >
            {testLoading ? <Loader size={14} className="animate-spin" /> : 'Test Connection'}
          </button>
        </div>
      </div>

      {/* STK Push Form */}
      <div className="card">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-primary-500/10 rounded-xl flex items-center justify-center">
            <Smartphone size={18} className="text-primary-400" />
          </div>
          <div>
            <h2 className="font-bold text-white">Send STK Push</h2>
            <p className="text-dark-400 text-xs">Prompt a phone to pay via M-Pesa</p>
          </div>
        </div>

        <form onSubmit={handleSTKPush} className="space-y-4">
          <div>
            <label className="label">Phone Number</label>
            <input
              type="text"
              value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
              placeholder="0712345678 or 254712345678"
              className="input"
              required
            />
            <p className="text-dark-500 text-xs mt-1">
              Sandbox test number: <span className="text-primary-400 font-mono">254790129480</span>
            </p>
          </div>

          <div>
            <label className="label">Amount (KES)</label>
            <input
              type="number"
              min="1"
              value={form.amount}
              onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
              placeholder="e.g. 100"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Description (optional)</label>
            <input
              type="text"
              value={form.description}
              onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
              placeholder="e.g. Rent payment"
              className="input"
              maxLength={100}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3">
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader size={16} className="animate-spin" />
                Sending prompt to phone...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Smartphone size={16} />
                Send M-Pesa Prompt
              </span>
            )}
          </button>
        </form>

        {/* Result */}
        {result && (
          <div className={`mt-4 p-4 rounded-xl border ${
            result.success
              ? 'bg-primary-500/10 border-primary-500/20'
              : 'bg-red-500/10 border-red-500/20'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {result.success
                ? <CheckCircle size={18} className="text-primary-400" />
                : <XCircle size={18} className="text-red-400" />
              }
              <p className={`font-semibold text-sm ${result.success ? 'text-primary-400' : 'text-red-400'}`}>
                {result.success ? 'STK Push Sent Successfully!' : 'STK Push Failed'}
              </p>
            </div>
            {result.success ? (
              <div className="text-dark-300 text-xs space-y-1">
                <p>📱 A prompt has been sent to the phone</p>
                <p>🔢 Enter M-Pesa PIN to complete payment</p>
                <p className="font-mono text-dark-400">
                  Checkout ID: {result.data?.checkoutRequestId}
                </p>
              </div>
            ) : (
              <p className="text-red-400/70 text-xs">{result.message}</p>
            )}
          </div>
        )}
      </div>

      {/* How it works */}
      <div className="card">
        <h3 className="font-bold text-white mb-4">How M-Pesa Integration Works</h3>
        <div className="space-y-3">
          {[
            { step: '1', title: 'STK Push sent', desc: 'App sends a payment prompt to the phone number' },
            { step: '2', title: 'User enters PIN', desc: 'The phone receives a pop-up and user enters their M-Pesa PIN' },
            { step: '3', title: 'Safaricom confirms', desc: 'Safaricom processes the payment and sends a callback to the app' },
            { step: '4', title: 'Auto-saved', desc: 'The transaction is automatically saved in your PFMS account' }
          ].map(item => (
            <div key={item.step} className="flex gap-3">
              <div className="w-7 h-7 gradient-green rounded-lg flex items-center justify-center flex-shrink-0 text-white text-xs font-bold">
                {item.step}
              </div>
              <div>
                <p className="text-white text-sm font-semibold">{item.title}</p>
                <p className="text-dark-400 text-xs">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
