import { BrowserRouter as Router, Routes, Route, Outlet } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import DashboardLayout from "./components/layout/DashboardLayout";
import ProtectedRoute from "./components/routing/ProtectedRoute";
import useAuth from "./hooks/useAuth";

import Home from "./pages/home.module/Home";
import Servicios from "./pages/servicios.module/Servicios";
import Especialidades from "./pages/especialidades.module/Especialidades";
import Contacto from "./pages/contacto.module/Contacto";
import Login from "./pages/login.module/Login";
import Register from "./pages/register.module/Register";
import RegisterClient from "./pages/registerClient.module/RegisterClient";
import RegisterProfessional from "./pages/registerProfessional.module/RegisterProfessional";
import Recover from "./pages/recoverPassword.module/RecoverPassword";
import ResetPassword from "./pages/resetPassword.module/ResetPassword";
import NotFound from "./pages/notFound.module/NotFound";

import ClientDashboard from "./pages/client.module/ClientDashboard";
import ClientProfile from "./pages/client.module/ClientProfile";
import ProfessionalDashboard from "./pages/professional.module/ProfessionalDashboard";
import ProfessionalProfile from "./pages/professional.module/ProfessionalProfile";
import ProfessionalsGallery from "./pages/professionals.module/ProfessionalsGallery";
import PublicProfessionalProfile from "./pages/professionals.module/PublicProfessionalProfile";
import SessionsPage from "./pages/sessions.module/SessionsPage";
import AvailabilityPage from "./pages/availability.module/AvailabilityPage";
import ActivityLogPage from "./pages/activityLog.module/ActivityLogPage";
import ActivitiesPage from "./pages/activities.module/ActivitiesPage";
import ResourcesPage from "./pages/resources.module/ResourcesPage";
import ResourceDetail from "./pages/resources.module/ResourceDetail";
import MyResourcesPage from "./pages/resources.module/MyResourcesPage";
import LibraryPage from "./pages/resources.module/LibraryPage";
import AdminProfessionalsPage from "./pages/admin.module/AdminProfessionalsPage";
import MessagesPage from "./pages/admin.module/MessagesPage";

// Public pages with the marketing navbar.
function PublicLayout() {
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}

// Pages that anyone can read: authenticated users see the dashboard shell.
function AdaptiveLayout() {
  const { user } = useAuth();
  return user ? <DashboardLayout /> : <PublicLayout />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/servicios" element={<Servicios />} />
          <Route path="/especialidades" element={<Especialidades />} />
          <Route path="/contacto" element={<Contacto />} />
          <Route path="/recover" element={<Recover />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/client" element={<RegisterClient />} />
        <Route path="/register/professional" element={<RegisterProfessional />} />

        <Route element={<AdaptiveLayout />}>
          <Route path="/professionals" element={<ProfessionalsGallery />} />
          <Route path="/professional/public/:id" element={<PublicProfessionalProfile />} />
          <Route path="/recursos" element={<ResourcesPage />} />
          <Route path="/recursos/:id" element={<ResourceDetail />} />
        </Route>

        <Route element={<ProtectedRoute roles={["client"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/client/dashboard" element={<ClientDashboard />} />
            <Route path="/client/profile" element={<ClientProfile />} />
            <Route path="/client/biblioteca" element={<LibraryPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["professional"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/professional/dashboard" element={<ProfessionalDashboard />} />
            <Route path="/professional/profile" element={<ProfessionalProfile />} />
            <Route path="/professional/disponibilidad" element={<AvailabilityPage />} />
            <Route path="/professional/historial" element={<ActivityLogPage />} />
            <Route path="/professional/recursos" element={<MyResourcesPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["client", "professional"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/citas" element={<SessionsPage />} />
            <Route path="/actividades" element={<ActivitiesPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["professional", "admin"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/mensajes" element={<MessagesPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={["admin"]} />}>
          <Route element={<DashboardLayout />}>
            <Route path="/admin/profesionales" element={<AdminProfessionalsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
}
