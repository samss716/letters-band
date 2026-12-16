import { useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
//public pages
import About from "./assets/pages/About";
import Home from "./assets/pages/Home";
import Music from "./assets/pages/Music";
import Shows from "./assets/pages/Shows";
import LoadingScreen from "./assets/components/loading/LoadingScreen";
//admin pages
import AdminLogin from "./admin/AdminLogin";
import AccessDenied from "./admin/AccessDenied";
import AcceptInvite from "./admin/AcceptInvite";

import RequireAdmin from "./auth/RequireAdmin";
import RequireSuperAdmin from "./auth/RequireSuperAdmin";

import AdminDashboard from "./admin/pages/AdminDashboard";
import AdminLayout from "./admin/AdminLayout";
import ProfileSettings from "./admin/pages/ProfileSettings";
import ManageShows from "./admin/pages/ManageShows";
import ManageContent from "./admin/pages/ManageContent";
import ManageMedia from "./admin/pages/ManageMedia";
import ManageUsers from "./admin/pages/ManageUsers";

function HomeWithLoader() {
  const [isLoading, setIsLoading] = useState(true);

  if (isLoading) {
    return <LoadingScreen onComplete={() => setIsLoading(false)} />;
  }

  return <Home />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* public site */}
        <Route path="/" element={<HomeWithLoader />} />

        {/*<Route path="/" element={<Home />} />*/}
        <Route path="/about" element={<About />} />
        <Route path="/music" element={<Music />} />
        <Route path="/shows" element={<Shows />} />

        {/* admin auth */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/access-denied" element={<AccessDenied />} />

        {/* admin invite acceptance */}
        <Route path="/admin/accept-invite" element={<AcceptInvite />} />

        {/* protected admin area */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin" element={<AdminLayout />}>
            {/* admin dashboard and pages */}
            <Route index element={<AdminDashboard />} />
            <Route path="shows" element={<ManageShows />} />
            <Route path="content" element={<ManageContent />} />
            <Route path="media" element={<ManageMedia />} />
            <Route path="profile" element={<ProfileSettings />} />

            {/* admin-only user management */}
            <Route element={<RequireSuperAdmin />}>
              <Route path="users" element={<ManageUsers />} />
            </Route>
          </Route>
        </Route>

        {/* other routes */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
