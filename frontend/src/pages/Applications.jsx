import { useEffect, useState } from 'react';
import { api } from '../api/client';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';

const STATUS_OPTIONS = ['applied', 'screening', 'interview', 'offer', 'rejected', 'withdrawn'];

export default function Applications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    company_name: '',
    role: '',
    status: 'applied',
    application_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const list = await api.listApplications();
      setApplications(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const app = await api.createApplication(form);
      setApplications((prev) => [app, ...prev]);
      setForm({
        company_name: '',
        role: '',
        status: 'applied',
        application_date: new Date().toISOString().slice(0, 10),
        notes: '',
      });
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const updated = await api.updateApplication(id, { status });
      setApplications((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this application?')) return;
    try {
      await api.deleteApplication(id);
      setApplications((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const statusBadge = (status) => {
    const colors = {
      applied: 'bg-slate-100 text-slate-700',
      screening: 'bg-blue-100 text-blue-700',
      interview: 'bg-brand-100 text-brand-700',
      offer: 'bg-emerald-100 text-emerald-700',
      rejected: 'bg-red-100 text-red-700',
      withdrawn: 'bg-amber-100 text-amber-800',
    };
    return colors[status] || colors.applied;
  };

  return (
    <div>
      <PageHeader title="Application Tracker" description="Track companies, roles, status, dates, and notes for every application." />
      <ErrorAlert message={error} onDismiss={() => setError('')} />

      <div className="mb-6">
        <button type="button" onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? 'Cancel' : 'Add application'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card mb-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Company</label>
            <input required className="input-field" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
          </div>
          <div>
            <label className="label">Role</label>
            <input required className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Application date</label>
            <input type="date" className="input-field" value={form.application_date} onChange={(e) => setForm({ ...form, application_date: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Notes</label>
            <textarea rows={3} className="input-field" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary">Save application</button>
          </div>
        </form>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : applications.length === 0 ? (
        <div className="card text-center text-sm text-slate-500">No applications tracked yet.</div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Company</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Role</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">Notes</th>
                  <th className="px-4 py-3 text-right font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{app.company_name}</td>
                    <td className="px-4 py-3 text-slate-600">{app.role}</td>
                    <td className="px-4 py-3">
                      <select
                        value={app.status}
                        onChange={(e) => updateStatus(app.id, e.target.value)}
                        className={`rounded-full border-0 px-2.5 py-1 text-xs font-medium capitalize ${statusBadge(app.status)}`}
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{app.application_date}</td>
                    <td className="max-w-xs truncate px-4 py-3 text-slate-500" title={app.notes}>{app.notes || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => handleDelete(app.id)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
