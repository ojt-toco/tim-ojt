import { Navigate } from "react-router-dom";
import { getRoleHomePath } from "../utils/authStorage.js";

export default function ProtectedRoute({ currentUser, allowedRoles, children }) {
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const userRole = String(currentUser.role || "member").toLowerCase();
    if (!allowedRoles.includes(userRole)) {
      return <Navigate to={getRoleHomePath(currentUser)} replace />;
    }
  }

  return children;
}