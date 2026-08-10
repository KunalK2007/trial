import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import DashboardShell from './pages/DashboardShell';
import Dashboard from './pages/Dashboard';
import ProblemsList from './pages/ProblemsList';
import ProblemDetail from './pages/ProblemDetail';
import ReviewDashboard from './pages/ReviewDashboard';
import MentorDashboard from './pages/MentorDashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';
import CoordinatorDashboard from './pages/CoordinatorDashboard';
import Showcase from './pages/Showcase';
import Leaderboard from './pages/Leaderboard';
import VerifyCertificate from './pages/VerifyCertificate';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import MockDigilockerLogin from './pages/MockDigilockerLogin';
import AdminOutreachDashboard from './pages/AdminOutreachDashboard';
import InnovationPipeline from './pages/InnovationPipeline';
import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <BrowserRouter>
          <Toaster position="top-right" />
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/showcase" element={<Showcase />} />
            <Route path="/verify-certificate" element={<VerifyCertificate />} />
            <Route path="/pipeline" element={<InnovationPipeline />} />
            
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardShell />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                <Route path="/mentor-dashboard" element={<MentorDashboard />} />
                <Route path="/coordinator-dashboard" element={<CoordinatorDashboard />} />
                <Route path="/analytics" element={<AnalyticsDashboard />} />
                <Route path="/admin-outreach" element={<AdminOutreachDashboard />} />
                <Route path="/mock-digilocker" element={<MockDigilockerLogin />} />
                <Route path="/problems" element={<ProblemsList />} />
                <Route path="/problems/:id" element={<ProblemDetail />} />
                <Route path="/review-applications" element={<ReviewDashboard />} />
                <Route path="/workspace/:id" element={<ProjectWorkspace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
