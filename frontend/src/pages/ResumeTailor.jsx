import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorAlert from '../components/ErrorAlert';
import PageHeader from '../components/PageHeader';

export default function ResumeTailor() {
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [resumeId, setResumeId] = useState('');
  const [jobId, setJobId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [usePaste, setUsePaste] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.listResumes(), api.listJobs()])
      .then(([r, j]) => {
        setResumes(r);
        setJobs(j);
        if (r.length) setResumeId(String(r[0].id));
        if (j.length) setJobId(String(j[0].id));
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleTailor = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const body = { resume_id: Number(resumeId) };
      if (usePaste) body.job_description = jobDescription;
      else body.job_id = Number(jobId);
      const data = await api.tailorResume(body);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Resume Tailoring" description="Generate optimized bullet points, improvements, and a customized summary for a specific role." />
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <form onSubmit={handleTailor} className="card mb-6 space-y-4">
        <div>
          <label className="label">Resume</label>
          <select required className="input-field" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
            <option value="">Select resume</option>
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.filename}</option>
            ))}
          </select>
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
          <select required className="input-field" value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">Select job</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
        ) : (
          <textarea required rows={8} className="input-field" value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder="Paste job description..." />
        )}
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Tailoring...' : 'Generate tailored content'}
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="card">
            <h3 className="font-semibold text-slate-900">Customized summary</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{result.customized_summary}</p>
          </div>
          <div className="card">
            <h3 className="font-semibold text-slate-900">Optimized bullet points</h3>
            <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-slate-600">
              {result.optimized_bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 className="font-semibold text-slate-900">Improvements</h3>
            <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-slate-600">
              {result.improvements.map((imp, i) => (
                <li key={i}>{imp}</li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 className="font-semibold text-slate-900">Skills to highlight</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {result.skills_to_highlight.map((s) => (
                <span key={s} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">{s}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
