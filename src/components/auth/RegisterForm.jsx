import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Mail, Lock, User, ArrowRight } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

function FieldInput({
  id,
  name,
  label,
  type = "text",
  icon: Icon,
  placeholder,
  value,
  onChange,
  showToggle,
  toggleState,
  onToggle,
  error,
  autoComplete,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-semibold mb-1.5"
        style={{ color: "var(--text-primary)" }}
      >
        {label}
      </label>
      <div className="relative">
        <Icon
          className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          style={{ color: "var(--text-muted)" }}
        />
        <input
          id={id}
          name={name}
          type={showToggle ? (toggleState ? "text" : "password") : type}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={onChange}
          className="input py-2 text-sm"
          style={{
            paddingLeft: "2.35rem",
            paddingRight: showToggle ? "2.5rem" : "0.75rem",
            ...(error ? { borderColor: "var(--danger)" } : {}),
          }}
          placeholder={placeholder}
        />
        {showToggle && (
          <button
            type="button"
            onClick={onToggle}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            style={{ color: "var(--text-secondary)" }}
            aria-label={toggleState ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          >
            {toggleState ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1 text-xs" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}
    </div>
  );
}

const RegisterForm = ({ onSuccess }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { register } = useAuth();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) {
      setErrors((prev) => ({ ...prev, [e.target.name]: "" }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    else if (formData.name.trim().length < 2) newErrors.name = "At least 2 characters";
    if (!formData.email) newErrors.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = "Enter a valid email";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) newErrors.password = "At least 6 characters";
    if (!formData.confirmPassword) newErrors.confirmPassword = "Confirm your password";
    else if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "Passwords do not match";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setLoading(true);
    const result = await register(formData.name, formData.email, formData.password);
    if (result.success) onSuccess?.(formData.email);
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
          Create your account
        </h1>
        <p className="text-xs sm:text-sm" style={{ color: "var(--text-secondary)" }}>
          Start your personal markdown wiki
        </p>
      </div>

      <div className="card p-6">
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <FieldInput
            id="register-name"
            name="name"
            label="Full name"
            icon={User}
            placeholder="Your name"
            autoComplete="name"
            value={formData.name}
            onChange={handleChange}
            error={errors.name}
          />
          <FieldInput
            id="register-email"
            name="email"
            label="Email address"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
            value={formData.email}
            onChange={handleChange}
            error={errors.email}
          />
          <FieldInput
            id="register-password"
            name="password"
            label="Password"
            icon={Lock}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            value={formData.password}
            onChange={handleChange}
            showToggle
            toggleState={showPassword}
            onToggle={() => setShowPassword((prev) => !prev)}
            error={errors.password}
          />
          <FieldInput
            id="register-confirm"
            name="confirmPassword"
            label="Confirm password"
            icon={Lock}
            placeholder="Repeat password"
            autoComplete="new-password"
            value={formData.confirmPassword}
            onChange={handleChange}
            showToggle
            toggleState={showConfirmPassword}
            onToggle={() => setShowConfirmPassword((prev) => !prev)}
            error={errors.confirmPassword}
          />

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 py-2.5 mt-2 text-sm font-semibold"
          >
            {loading ? (
              <span>Creating account...</span>
            ) : (
              <>
                <span>Create account</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 text-center" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold hover:underline"
              style={{ color: "var(--accent)" }}
            >
              Sign in
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
};

export default RegisterForm;
