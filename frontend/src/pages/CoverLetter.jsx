import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorAlert from '../components/ErrorAlert';
import PageHeader from '../components/PageHeader';

export default function CoverLetter() {
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState({
    resume_id: '',
    job_id: '',
    job_description: '',
    company_name: '',
    role_title: '',
  });
  const [usePaste, setUsePaste] = useState(false);
  const [letter, setLetter] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.listResumes(), api.listJobs()])
      .then(([r, j]) => {
        setResumes(r);
        setJobs(j);
        if (r.length) setForm((f) => ({ ...f, resume_id: String(r[0].id) }));
        if (j.length) setForm((f) => ({ ...f, job_id: String(j[0].id) }));
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setLetter('');
    try {
      const body = {
        resume_id: Number(form.resume_id),
        company_name: form.company_name,
        role_title: form.role_title,
      };
      if (usePaste) body.job_description = form.job_description;
      else body.job_id = Number(form.job_id);
      const data = await api.generateCoverLetter(body);
      setLetter(data.cover_letter);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(letter);
  };

  return (
    <div>
      <PageHeader title="Cover Letter Generator" description="Generate a professional cover letter tailored to your resume and the job description." />
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <form onSubmit={handleGenerate} className="card mb-6 space-y-4">
        <div>
          <label className="label">Resume</label>
          <select required className="input-field" value={form.resume_id} onChange={(e) => setForm({ ...form, resume_id: e.target.value })}>
            <option value="">Select resume</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.filename}</option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Company (optional)</label>
            <input className="input-field" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
          </div>
          <div>
            <label className="label">Role title (optional)</label>
            <input className="input-field" value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={!usePaste} onChange={() => setUsePaste(false)} />
            Saved job
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={usePaste} onChange={() => setUsePaste(true)} />
            Paste job description
          </label>
        </div>
        {!usePaste ? (
          <select required className="input-field" value={form.job_id} onChange={(e) => setForm({ ...form, job_id: e.target.value })}>
            <option value="">Select job</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
        ) : (
          <textarea required rows={8} className="input-field" value={form.job_description} onChange={(e) => setForm({ ...form, job_description: e.target.value })} />
        )}
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Generating...' : 'Generate cover letter'}
        </button>
      </form>

      {letter && (
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Your cover letter</h3>
            <button type="button" onClick={copyToClipboard} className="btn-secondary text-xs">
              Copy to clipboard
            </button>
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">{letter}</pre>
        </div>
      )}
    </div>
  );
}
