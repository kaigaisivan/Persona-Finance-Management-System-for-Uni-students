import { useState, useRef } from 'react';
import api from '../api';
import { Upload, FileText, CheckCircle, Loader, RefreshCw, Download } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ImportPage() {
  const [step, setStep] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [preview, setPreview] = useState([]);
  const [summary, setSummary] = useState(null);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState({});
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef();

  const handleFile = async (file) => {
    if (!file || file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }
    setUploading(true);
    const formData = new FormData();
    formData.append('statement', file);
    try {
      const res = await api.post('/import/mpesa/preview', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setPreview(res.data.preview);
      setSummary(res.data.summary);
      const sel = {};
      res.data.preview.forEach((t, i) => { sel[i] = !t.duplicate; });
      setSelected(sel);
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to parse PDF');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleImport = async () => {
    const toImport = preview.map((t, i) => ({ ...t, selected: selected[i] })).filter((_, i) => selected[i]);
    if (toImport.length === 0) { toast.error('Please select at least one transaction'); return; }
    setImporting(true);
    try {
      const res = await api.post('/import/mpesa/confirm', { transactions: toImport });
      setResult(res.data);
      setStep(3);
      toast.success(`Imported ${res.data.imported} transactions!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const selectedCount = Object.values(selected).filter(Boolean).length;

  const toggleAll = (val) => {
    const sel = {};
    preview.forEach((t, i) => { sel[i] = t.duplicate ? false : val; });
    setSelected(sel);
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">Import M-Pesa Statement</h1>
        <p className="text-dark-400 text-sm mt-1">Upload your M-Pesa statement PDF to auto-import all transactions</p>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-3">
        {['Upload PDF', 'Review', 'Done'].map((label, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
              step > i + 1 ? 'bg-primary-500 text-white' :
              step === i + 1 ? 'gradient-green text-white' : 'bg-dark-700 text-dark-400'
            }`}>
              {step > i + 1 ? <CheckCircle size={14} /> : i + 1}
            </div>
            <span className={`text-sm font-medium ${step === i + 1 ? 'text-white' : 'text-dark-500'}`}>{label}</span>
            {i < 2 && <div className={`w-12 h-0.5 ${step > i + 1 ? 'bg-primary-500' : 'bg-dark-700'}`} />}
          </div>
        ))}
      </div>

      {/* Step 1 — Upload */}
      {step === 1 && (
        <div className="space-y-4">
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`card border-2 border-dashed cursor-pointer transition-all text-center py-16 ${
              dragOver ? 'border-primary-400 bg-primary-500/5' : 'border-dark-600 hover:border-primary-500/50'
            }`}
          >
            <input ref={fileRef} type="file" accept=".pdf" className="hidden" onChange={e => handleFile(e.target.files[0])} />
            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader size={40} className="text-primary-400 animate-spin" />
                <p className="text-white font-semibold">Parsing your statement...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-16 h-16 bg-primary-500/10 rounded-2xl flex items-center justify-center">
                  <Upload size={28} className="text-primary-400" />
                </div>
                <div>
                  <p className="text-white font-bold text-lg">Drop your M-Pesa statement here</p>
                  <p className="text-dark-400 text-sm mt-1">or click to browse — PDF files only</p>
                </div>
              </div>
            )}
          </div>

          <div className="card bg-dark-800/50">
            <h3 className="font-bold text-white mb-3 text-sm flex items-center gap-2">
              <FileText size={14} className="text-primary-400" />
              How to get your M-Pesa statement
            </h3>
            <ol className="space-y-2 text-dark-400 text-xs">
              <li><span className="text-primary-400 font-bold">1.</span> Dial <strong className="text-white">*334#</strong> or open M-Pesa app</li>
              <li><span className="text-primary-400 font-bold">2.</span> Go to <strong className="text-white">My Account → M-Pesa Statement</strong></li>
              <li><span className="text-primary-400 font-bold">3.</span> Select your date range</li>
              <li><span className="text-primary-400 font-bold">4.</span> Statement sent to your <strong className="text-white">email as PDF</strong></li>
              <li><span className="text-primary-400 font-bold">5.</span> Download and upload it here</li>
            </ol>
          </div>
        </div>
      )}

      {/* Step 2 — Preview */}
      {step === 2 && summary && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Total Found', value: summary.total, color: 'text-white' },
              { label: 'Income', value: summary.income, color: 'text-primary-400' },
              { label: 'Expenses', value: summary.expenses, color: 'text-red-400' },
              { label: 'Duplicates', value: summary.duplicates, color: 'text-yellow-400' }
            ].map(s => (
              <div key={s.label} className="card text-center py-4">
                <div className={`text-2xl font-extrabold ${s.color}`}>{s.value}</div>
                <div className="text-dark-400 text-xs mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-3">
              <button onClick={() => toggleAll(true)} className="btn-secondary text-xs py-1.5 px-3">Select All</button>
              <button onClick={() => toggleAll(false)} className="btn-secondary text-xs py-1.5 px-3">Deselect All</button>
            </div>
            <span className="text-dark-400 text-sm"><span className="text-white font-bold">{selectedCount}</span> selected</span>
          </div>

          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-dark-800">
                  <tr>
                    <th className="px-4 py-3 text-left text-dark-400 font-semibold text-xs w-10">✓</th>
                    <th className="px-4 py-3 text-left text-dark-400 font-semibold text-xs">Date</th>
                    <th className="px-4 py-3 text-left text-dark-400 font-semibold text-xs">Description</th>
                    <th className="px-4 py-3 text-left text-dark-400 font-semibold text-xs">Category</th>
                    <th className="px-4 py-3 text-left text-dark-400 font-semibold text-xs">Type</th>
                    <th className="px-4 py-3 text-right text-dark-400 font-semibold text-xs">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.map((t, i) => (
                    <tr key={i} className={`border-t border-dark-700/50 ${t.duplicate ? 'opacity-40' : ''}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" checked={!!selected[i]} disabled={t.duplicate}
                          onChange={e => setSelected(p => ({ ...p, [i]: e.target.checked }))}
                          className="accent-primary-500 w-4 h-4" />
                      </td>
                      <td className="px-4 py-3 text-dark-300 text-xs whitespace-nowrap">
                        {new Date(t.date).toLocaleDateString('en-KE')}
                      </td>
                      <td className="px-4 py-3 text-dark-200 max-w-xs truncate">
                        {t.duplicate && <span className="text-yellow-400 text-xs mr-1">[Duplicate]</span>}
                        {t.description}
                      </td>
                      <td className="px-4 py-3 text-dark-300 text-xs">{t.category}</td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          t.type === 'income' ? 'bg-primary-500/10 text-primary-400' : 'bg-red-500/10 text-red-400'
                        }`}>{t.type}</span>
                      </td>
                      <td className={`px-4 py-3 text-right font-semibold text-sm ${
                        t.type === 'income' ? 'text-primary-400' : 'text-red-400'
                      }`}>
                        {t.type === 'income' ? '+' : '-'}KES {t.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="btn-secondary">
              <RefreshCw size={16} /> Upload Different File
            </button>
            <button onClick={handleImport} disabled={importing || selectedCount === 0} className="btn-primary flex-1 justify-center">
              {importing ? <><Loader size={16} className="animate-spin" /> Importing...</> : <><Download size={16} /> Import {selectedCount} Transactions</>}
            </button>
          </div>
        </div>
      )}

      {/* Step 3 — Done */}
      {step === 3 && result && (
        <div className="card text-center py-16">
          <div className="w-20 h-20 bg-primary-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-primary-400" />
          </div>
          <h2 className="text-2xl font-extrabold text-white mb-2">Import Successful!</h2>
          <p className="text-dark-400 mb-6">
            <span className="text-primary-400 font-bold text-xl">{result.imported}</span> transactions added
          </p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => { setStep(1); setPreview([]); setSummary(null); setResult(null); }} className="btn-secondary">
              Import Another
            </button>
            <a href="/transactions" className="btn-primary">View Transactions</a>
          </div>
        </div>
      )}
    </div>
  );
}
