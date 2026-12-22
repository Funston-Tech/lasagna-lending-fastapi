import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ApiError, login } from "../api";
import FormField from "../components/FormField";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const message = (location.state as { message?: string } | null)?.message;
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);
    try {
      await login({ phone_number: phoneNumber, password });
      navigate("/dashboard", { replace: true });
    } catch (caughtError) {
      if (caughtError instanceof ApiError) {
        setError(caughtError.message);
        setFieldErrors(caughtError.fieldErrors);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-card narrow-card">
      <div className="section-heading">
        <p className="eyebrow">Welcome back</p>
        <h1>Sign in to your account</h1>
        <p>Use your phone number and password to view your application.</p>
      </div>
      {message && <div className="notice" role="status">{message}</div>}
      {error && <div className="form-alert" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} noValidate>
        <FormField
          id="login-phone"
          name="phone_number"
          label="Phone number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="(555) 555-0123"
          value={phoneNumber}
          onChange={(event) => setPhoneNumber(event.target.value)}
          error={fieldErrors.phone_number}
          required
        />
        <FormField
          id="login-password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
          required
        />
        <button className="button primary-button full-width" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign In"}
        </button>
      </form>
      <p className="auth-switch">
        New to Lasagna Lending? <Link to="/signup">Start an application</Link>
      </p>
    </section>
  );
}
