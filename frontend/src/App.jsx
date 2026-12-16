import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import { useAuth, homeFor } from "./auth/AuthContext.jsx";
import Login from "./pages/Login.jsx";
import POS from "./pages/cashier/POS.jsx";
import Portal from "./pages/customer/Portal.jsx";
import OwnerDashboard from "./pages/owner/OwnerDashboard.jsx";
import Rules from "./pages/owner/Rules.jsx";
import Customers from "./pages/owner/Customers.jsx";
import Rewards from "./pages/owner/Rewards.jsx";
import Analytics from "./pages/owner/Analytics.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";

const guard = (roles, el) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/pos" element={guard(["cashier", "owner"], <POS />)} />
        <Route path="/portal" element={guard(["customer"], <Portal />)} />
        <Route path="/owner" element={guard(["owner"], <OwnerDashboard />)} />
        <Route path="/owner/rules" element={guard(["owner"], <Rules />)} />
        <Route path="/owner/customers" element={guard(["owner"], <Customers />)} />
        <Route path="/owner/rewards" element={guard(["owner"], <Rewards />)} />
        <Route path="/owner/analytics" element={guard(["owner"], <Analytics />)} />
        <Route path="/admin" element={guard(["admin"], <AdminDashboard />)} />
      </Route>
      <Route path="*" element={<Navigate to={user ? homeFor(user.role) : "/login"} replace />} />
    </Routes>
  );
}
