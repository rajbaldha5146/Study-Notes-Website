import React from "react";
import { Navigate, useNavigate, useLocation, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import RegisterForm from "../components/auth/RegisterForm";
import Loader from "../components/Loader";
import { useAuth } from "../contexts/AuthContext";
import { consumePendingShareRedirect } from "../utils/shareRedirect";

const Register = () => {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-sunken)" }}>
        <Loader variant="spinner" className="h-6 w-6" />
      </div>
    );
  }

  if (isAuthenticated) {
    const pendingShare = consumePendingShareRedirect();
    const redirectTo = location.state?.from?.pathname || pendingShare || "/app";
    return <Navigate to={redirectTo} replace />;
  }

  const handleRegistrationSuccess = () => {
    const pendingShare = consumePendingShareRedirect();
    const redirectTo = location.state?.from?.pathname || pendingShare || "/app";
    setTimeout(() => navigate(redirectTo, { replace: true }), 1200);
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative"
      style={{ background: "var(--bg-sunken)" }}
    >
      <Link
        to="/"
        className="absolute top-5 left-5 btn-ghost inline-flex items-center gap-1.5 text-xs"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to home</span>
      </Link>

      <RegisterForm onSuccess={handleRegistrationSuccess} />
    </div>
  );
};

export default Register;
