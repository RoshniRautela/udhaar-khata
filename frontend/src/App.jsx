import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "../src/components/ProtectRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import CustomerDetail from "./pages/CustomerDetail";
import Billing from "./pages/Billing";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route
        path="/customers/:id"
        element={<ProtectedRoute><CustomerDetail /></ProtectedRoute>}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
      <Route path="/billing" element={<ProtectedRoute><Billing /></ProtectedRoute>} />
    </Routes>
  );
}