import "./App.css";
import "./theme-overrides.css";

import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

import AdminLayout from "./layout/adminlayout";
import Dashboard from "./pages/admin/dashboard";
import Projects from "./pages/admin/projects";
import Appearance from "./pages/admin/appearance";
import Media from "./pages/admin/media";
import Playground from "./pages/admin/playground";
import Pages from "./pages/admin/pages";
import SettingsPage from "./pages/admin/settings";
import ProjectEditor from "./features/projects/project-editor";
import ProjectCaseStudy from "./pages/public/project-case-study";
import Home from "./pages/public/home";
import { ArtworkDetail, AlbumDetail, PlaygroundGallery } from "./pages/public/playground-public";
import { initializeTheme } from "./utils/themeStorage";
import { AuthProvider } from "./auth/auth-context";
import AdminLogin from "./pages/admin/login";
import AdminPasswordSetup from "./pages/admin/set-password";
import { initializeCloudSync, startCloudSyncListener } from "./utils/cloudSync";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

function PageOpening({ children }) {
  const { pathname } = useLocation();
  return <div key={pathname} className="page-opening">{children}</div>;
}

function App() {
  const [cloudReady, setCloudReady] = useState(false);
  useEffect(() => {
    initializeTheme();
    let active = true;
    let stopCloudSync;
    initializeCloudSync().catch((error) => console.error("Artfolio cloud sync setup failed:", error))
      .finally(() => {
        if (!active) return;
        stopCloudSync = startCloudSyncListener();
        setCloudReady(true);
      });
    return () => { active = false; stopCloudSync?.(); };
  }, []);

  if (!cloudReady) return <div className="page-opening" aria-label="Loading portfolio" />;
  return (
    <AuthProvider>
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="set-password" element={<AdminPasswordSetup />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/new" element={<ProjectEditor isNewProject />} />
          <Route path="projects/:id/edit" element={<ProjectEditor />} />
          <Route path="media" element={<Media />} />
          <Route path="playground" element={<Playground />} />
          <Route path="appearance" element={<Appearance />} />
          <Route path="pages" element={<Pages />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>

        <Route path="/" element={<PageOpening><Home /></PageOpening>} />
        <Route path="/project/preview" element={<PageOpening><ProjectCaseStudy /></PageOpening>} />
        <Route path="/project/:id" element={<PageOpening><ProjectCaseStudy /></PageOpening>} />
        <Route path="/playground" element={<PageOpening><PlaygroundGallery /></PageOpening>} />
        <Route path="/artwork/:id" element={<PageOpening><ArtworkDetail /></PageOpening>} />
        <Route path="/album/:id" element={<PageOpening><AlbumDetail /></PageOpening>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

