
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import Login from "./pages/Login";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import Appointment from "./pages/Appointment";
import Doctors from "./pages/Doctors";
import Beds from "./pages/Beds";
import Admissions from "./pages/Admissions";
import Discharges from "./pages/Discharges";
import Billing from "./pages/Billing";
import Consultations from "./pages/Consultations";

function App() {
  return (
    <>
      <Toaster position="top-right" />

      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Authentication Protection */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>

            <Route path="/" element={<Dashboard />} />

            {/* Admin and Reception */}
            <Route element={
              <ProtectedRoute allowedRoles={["admin", "reception"]} />
            }>
              <Route path="/patients" element={<Patients />} />
              <Route path="/appointments" element={<Appointment />} />
              <Route path="/doctors" element={<Doctors />} />
              <Route path="/beds" element={<Beds />} />
              <Route path="/admissions" element={<Admissions />} />
              <Route path="/discharges" element={<Discharges />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/consultations" element={<Consultations />} />
            </Route>

          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
