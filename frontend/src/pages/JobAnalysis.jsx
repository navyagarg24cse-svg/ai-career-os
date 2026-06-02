import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';

export default function JobAnalysis() {
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState({ title: '', company: '', content: '' });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = async () => {
    try {
      const list = await api.listJobs();
      setJobs(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const job = await api.analyzeJob(form);
      setResult(job);
      setJobs((prev) => [job, ...prev]);
      setForm({ title: '', company: '', content: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      if (result?.id === id) setResult(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <PageHeader title="Job Description Analysis" description="Paste a job description to extract ATS keywords and required skills." />
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <form onSubmit={handleAnalyze} className="card mb-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="title">Role title</label>
            <input id="title" className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Software Engineer" />
          </div>
          <div>
            <label className="label" htmlFor="company">Company</label>
            <input id="company" className="input-field" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Acme Inc." />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="content">Job description</label>
          <textarea id="content" required rows={10} className="input-field" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Paste the full job description here..." />
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Analyzing...' : 'Analyze job description'}
        </button>
      </form>

      {result && (
        <div className="card mb-6">
          <h2 className="mb-4 font-semibold text-slate-900">
            Latest: {result.title} {result.company && `@ ${result.company}`}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Keywords</p>
              <div className="flex flex-wrap gap-2">
                {result.keywords.map((k) => (
                  <span key={k} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    {k}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">Required skills</p>
              <div className="flex flex-wrap gap-2">
                {result.required_skills.map((s) => (
                  <span key={s} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <h2 className="mb-4 font-semibold text-slate-900">Saved analyses</h2>
        {listLoading ? (
          <LoadingSpinner />
        ) : jobs.length === 0 ? (
          <p className="text-sm text-slate-500">No saved job descriptions yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {jobs.map((j) => (
              <li key={j.id} className="flex items-start justify-between gap-4 py-4">
                <button type="button" onClick={() => setResult(j)} className="text-left">
                  <p className="font-medium text-slate-900">{j.title}</p>
                  <p className="text-sm text-slate-500">{j.company || 'No company'} · {j.keywords.length} keywords</p>
                </button>
                <button type="button" onClick={() => handleDelete(j.id)} className="text-sm text-red-600 hover:underline">
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
