import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Applications from './pages/Applications';
import ATSScore from './pages/ATSScore';
import CoverLetter from './pages/CoverLetter';
import Dashboard from './pages/Dashboard';
import JobAnalysis from './pages/JobAnalysis';
import Login from './pages/Login';
import Register from './pages/Register';
import ResumeTailor from './pages/ResumeTailor';
import ResumeUpload from './pages/ResumeUpload';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/resumes" element={<ResumeUpload />} />
        <Route path="/jobs" element={<JobAnalysis />} />
        <Route path="/ats" element={<ATSScore />} />
        <Route path="/tailor" element={<ResumeTailor />} />
        <Route path="/cover-letter" element={<CoverLetter />} />
        <Route path="/applications" element={<Applications />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
