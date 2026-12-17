import { Navigate } from "react-router-dom";
import { isAuthenticated } from "../utils/auth";

export default function GuestOnly({ children, redirectTo = "/" }) {
  if (isAuthenticated()) {
    return <Navigate to={redirectTo} replace />;
  }
  return children;
}
