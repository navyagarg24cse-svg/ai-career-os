import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';

export default function ResumeUpload() {
  const [resumes, setResumes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.listResumes();
      setResumes(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const resume = await api.uploadResume(file);
      setResumes((prev) => [{ id: resume.id, filename: resume.filename, file_type: resume.file_type, created_at: resume.created_at }, ...prev]);
      setSelected(resume);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const viewResume = async (id) => {
    setError('');
    try {
      const resume = await api.getResume(id);
      setSelected(resume);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this resume?')) return;
    try {
      await api.deleteResume(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <PageHeader title="Resume Upload" description="Upload PDF or DOCX resumes. Text is extracted and parsed into structured data." />
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="card mb-6">
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-12 transition hover:border-brand-400 hover:bg-brand-50">
          <span className="text-sm font-medium text-slate-700">
            {uploading ? 'Uploading and parsing...' : 'Click to upload PDF or DOCX'}
          </span>
          <span className="mt-1 text-xs text-slate-500">Max 10MB</span>
          <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card">
            <h2 className="mb-4 font-semibold text-slate-900">Your resumes</h2>
            {resumes.length === 0 ? (
              <p className="text-sm text-slate-500">No resumes uploaded yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {resumes.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 py-3">
                    <button type="button" onClick={() => viewResume(r.id)} className="text-left text-sm font-medium text-brand-600 hover:underline">
                      {r.filename}
                    </button>
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase text-slate-400">{r.file_type}</span>
                      <button type="button" onClick={() => handleDelete(r.id)} className="text-xs text-red-600 hover:underline">
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {selected && (
            <div className="card lg:col-span-1">
              <h2 className="mb-4 font-semibold text-slate-900">Parsed data</h2>
              <div className="space-y-4 text-sm">
                {selected.parsed_data?.summary && (
                  <div>
                    <p className="font-medium text-slate-700">Summary</p>
                    <p className="mt-1 text-slate-600">{selected.parsed_data.summary}</p>
                  </div>
                )}
                {selected.parsed_data?.skills?.length > 0 && (
                  <div>
                    <p className="font-medium text-slate-700">Skills</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selected.parsed_data.skills.map((s) => (
                        <span key={s} className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <p className="font-medium text-slate-700">Extracted text preview</p>
                  <pre className="mt-2 max-h-48 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-600 whitespace-pre-wrap">
                    {selected.raw_text?.slice(0, 1500)}
                    {selected.raw_text?.length > 1500 ? '...' : ''}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
