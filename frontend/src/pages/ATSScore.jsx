import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorAlert from '../components/ErrorAlert';
import PageHeader from '../components/PageHeader';

export default function ATSScore() {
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

  const handleScore = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setResult(null);
    try {
      const body = { resume_id: Number(resumeId) };
      if (usePaste) {
        body.job_description = jobDescription;
      } else {
        body.job_id = Number(jobId);
      }
      const score = await api.atsScore(body);
      setResult(score);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = (pct) => {
    if (pct >= 80) return 'text-emerald-600';
    if (pct >= 60) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div>
      <PageHeader title="ATS Score Checker" description="Compare your resume against a job description and see match percentage and missing keywords." />
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <form onSubmit={handleScore} className="card mb-6 space-y-4">
        <div>
          <label className="label" htmlFor="resume">Resume</label>
          <select id="resume" required className="input-field" value={resumeId} onChange={(e) => setResumeId(e.target.value)}>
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
          <div>
            <label className="label" htmlFor="job">Job description</label>
            <select id="job" required className="input-field" value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">Select job</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title} {j.company && `— ${j.company}`}</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="label" htmlFor="jd">Job description</label>
            <textarea id="jd" required rows={8} className="input-field" value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} />
          </div>
        )}

        <button type="submit" disabled={loading || !resumeId} className="btn-primary">
          {loading ? 'Calculating...' : 'Calculate ATS score'}
        </button>
      </form>

      {result && (
        <div className="space-y-6">
          <div className="card text-center">
            <p className="text-sm font-medium text-slate-600">Match percentage</p>
            <p className={`mt-2 text-5xl font-bold ${scoreColor(result.match_percentage)}`}>
              {result.match_percentage}%
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="card">
              <h3 className="font-semibold text-emerald-700">Matched keywords</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.matched_keywords.length ? result.matched_keywords.map((k) => (
                  <span key={k} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700">{k}</span>
                )) : <p className="text-sm text-slate-500">None</p>}
              </div>
            </div>
            <div className="card">
              <h3 className="font-semibold text-red-700">Missing keywords</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.missing_keywords.length ? result.missing_keywords.map((k) => (
                  <span key={k} className="rounded-full bg-red-50 px-2.5 py-1 text-xs text-red-700">{k}</span>
                )) : <p className="text-sm text-slate-500">None — great coverage!</p>}
              </div>
            </div>
            <div className="card">
              <h3 className="font-semibold text-slate-900">Matched skills</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.matched_skills.map((s) => (
                  <span key={s} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs text-brand-700">{s}</span>
                ))}
              </div>
            </div>
            <div className="card">
              <h3 className="font-semibold text-slate-900">Missing skills</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {result.missing_skills.map((s) => (
                  <span key={s} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-800">{s}</span>
                ))}
              </div>
            </div>
          </div>

          {result.suggestions?.length > 0 && (
            <div className="card">
              <h3 className="font-semibold text-slate-900">Suggestions</h3>
              <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-slate-600">
                {result.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
