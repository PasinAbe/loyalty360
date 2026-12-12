import { Navigate, useLocation } from "react-router-dom";
import { useAuth, homeFor } from "./AuthContext.jsx";

// <ProtectedRoute roles={["cashier"]}>...</ProtectedRoute>
// Not logged in -> /login. Wrong role -> that user's own home page.
// This is UX only. The backend still enforces roles and tenants.
export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: loc }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
