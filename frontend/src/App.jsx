import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/Auth.jsx';
import Home from './pages/Home.jsx';
import Projects from './pages/Projects.jsx';
import ProjectDetail from './pages/ProjectDetail.jsx';
import Configure from './pages/Configure.jsx';
import Live from './pages/Live.jsx';
import Assets from './pages/Assets.jsx';
import Help from './pages/Help.jsx';
import TestAI from './pages/TestAI.jsx';
import Admin from './pages/Admin.jsx';
import Brand from './pages/Brand.jsx';
import Agents from './pages/Agents.jsx';

function Protected({ children }) {
  const { authed } = useAuth();
  return authed ? children : <Navigate to="/auth" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/app" element={<Home />} />
        <Route path="/app/projects" element={<Projects />} />
        <Route path="/app/projects/:id" element={<ProjectDetail />} />
        <Route path="/app/configure" element={<Configure />} />
        <Route path="/app/live" element={<Live />} />
        <Route path="/app/assets" element={<Assets />} />
        <Route path="/app/help" element={<Help />} />
        <Route path="/app/test-ai" element={<TestAI />} />
        <Route path="/app/admin" element={<Admin />} />
        <Route path="/app/brand" element={<Brand />} />
        <Route path="/app/agents" element={<Agents />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}