import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import EquipmentList from "./pages/EquipmentList";
import EquipmentDetail from "./pages/EquipmentDetail";
import Calibrations from "./pages/Calibrations";
import Profile from "./pages/Profile";
import Users from "./pages/Users";

// Login nahi hai to /login par bhej do
const PrivateRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" />;
};

// Sirf admin ke liye pages
const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  return user?.role === "admin" ? children : <Navigate to="/" />;
};

export default function App() {
  const { user } = useAuth();

  // Login se pehle: sirf Login / Register pages (sidebar nahi)
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    );
  }

  // Login ke baad: sidebar + content
  return (
    <div className="layout">
      <Sidebar />
      <main className="content">
        <Routes>
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/equipment" element={<PrivateRoute><EquipmentList /></PrivateRoute>} />
          <Route path="/equipment/:id" element={<PrivateRoute><EquipmentDetail /></PrivateRoute>} />
          <Route path="/calibrations" element={<PrivateRoute><Calibrations /></PrivateRoute>} />
          <Route path="/users" element={<PrivateRoute><AdminRoute><Users /></AdminRoute></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
