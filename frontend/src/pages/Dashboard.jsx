import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import LoadingSpinner from '../components/LoadingSpinner';
import PageHeader from '../components/PageHeader';

const features = [
  { to: '/resumes', title: 'Resume Upload', desc: 'Upload PDF/DOCX and extract structured data' },
  { to: '/jobs', title: 'Job Analysis', desc: 'Extract keywords and required skills' },
  { to: '/ats', title: 'ATS Score', desc: 'Compare resume vs job description' },
  { to: '/tailor', title: 'Resume Tailor', desc: 'Optimized bullets and improvements' },
  { to: '/cover-letter', title: 'Cover Letter', desc: 'Generate tailored cover letters' },
  { to: '/applications', title: 'Application Tracker', desc: 'Track companies, roles, and status' },
];

export default function Dashboard() {
  const [stats, setStats] = useState({ resumes: 0, jobs: 0, applications: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.listResumes(), api.listJobs(), api.listApplications()])
      .then(([resumes, jobs, applications]) => {
        setStats({
          resumes: resumes.length,
          jobs: jobs.length,
          applications: applications.length,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your AI-powered career command center. Upload resumes, analyze jobs, and track applications."
      />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Resumes', value: stats.resumes },
          { label: 'Job Descriptions', value: stats.jobs },
          { label: 'Applications', value: stats.applications },
        ].map((s) => (
          <div key={s.label} className="card text-center">
            <p className="text-3xl font-bold text-brand-600">{s.value}</p>
            <p className="mt-1 text-sm text-slate-600">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <Link key={f.to} to={f.to} className="card transition hover:border-brand-300 hover:shadow-md">
            <h3 className="font-semibold text-slate-900">{f.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{f.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
