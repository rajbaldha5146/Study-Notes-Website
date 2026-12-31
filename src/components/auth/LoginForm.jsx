import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, ArrowRight } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { consumePendingShareRedirect } from "../../utils/shareRedirect";

const LoginForm = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const result = await login(formData.email, formData.password);
    if (result.success) {
      const pendingShare = consumePendingShareRedirect();
      const redirectTo = location.state?.from?.pathname || pendingShare || "/app";
      setTimeout(() => navigate(redirectTo, { replace: true }), 800);
    }
    setLoading(false);
  };

  return (
    <div className="w-full max-w-sm mx-auto animate-fade-in">
      <div className="text-center mb-7">
        <div className="flex justify-center mb-3.5">
          <img
            src="/logo.png"
            alt="NoteMaster"
            className="w-11 h-11 rounded-lg object-cover"
          />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-1" style={{ color: "var(--text-primary)" }}>
          Sign in to NoteMaster
        </h1>
        <p className="text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
          Access your spaces and markdown notes
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold mb-1.5"
              style={{ color: "var(--text-primary)" }}
            >
              Email address
            </label>
            <div className="relative">
              <Mail
                className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={formData.email}
                onChange={handleChange}
                className="input py-2 text-sm"
                style={{ paddingLeft: "2.35rem" }}
                placeholder="you@example.com"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold mb-1.5"
              style={{ color: "var(--text-primary)" }}
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: "var(--text-muted)" }}
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={formData.password}
                onChange={handleChange}
                className="input py-2 text-sm"
                style={{ paddingLeft: "2.35rem", paddingRight: "2.5rem" }}
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
                style={{ color: "var(--text-secondary)" }}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 py-2.5 mt-1 text-sm font-semibold"
          >
            {loading ? (
              <span>Signing in...</span>
            ) : (
              <>
                <span>Sign in</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 text-center" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            New to NoteMaster?{" "}
            <Link
              to="/register"
              className="font-semibold hover:underline"
              style={{ color: "var(--accent)" }}
            >
              Create an account
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
