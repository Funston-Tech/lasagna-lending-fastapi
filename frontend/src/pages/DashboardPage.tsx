import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ApiError, getSession, logout, type Session } from "../api";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    getSession()
      .then((currentSession) => {
        if (active) setSession(currentSession);
      })
      .catch((caughtError) => {
        if (!active) return;
        setError(
          caughtError instanceof ApiError
            ? caughtError.message
            : "We could not load your dashboard. Please try again.",
        );
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    setError("");
    setSigningOut(true);
    try {
      await logout();
      navigate("/login", {
        replace: true,
        state: { message: "You have signed out successfully." },
      });
    } catch (caughtError) {
      setError(
        caughtError instanceof ApiError
          ? caughtError.message
          : "We could not sign you out. Please try again.",
      );
      setSigningOut(false);
    }
  }

  if (error && !session) {
    return (
      <section className="auth-card narrow-card">
        <div className="form-alert" role="alert">{error}</div>
      </section>
    );
  }

  if (!session) {
    return (
      <section className="loading-card" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        Loading your dashboard…
      </section>
    );
  }

  if (!session.authenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ message: "Please sign in to view your dashboard." }}
      />
    );
  }

  const { profile, application } = session;
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(application?.requested_amount || 0));

  return (
    <section className="dashboard">
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">Your account</p>
          <h1>Welcome, {profile.name}</h1>
          <p>Review your profile and loan application.</p>
        </div>
        <button
          className="button secondary-button"
          onClick={handleLogout}
          disabled={signingOut}
        >
          {signingOut ? "Signing out…" : "Sign Out"}
        </button>
      </div>
      {error && <div className="form-alert" role="alert">{error}</div>}
      <div className="dashboard-grid">
        <article className="panel loan-panel">
          <p className="panel-kicker">Loan application</p>
          <div className="status-row">
            <h2>Application status</h2>
            <span className="status-badge">
              {application
                ? application.status.charAt(0).toUpperCase() + application.status.slice(1)
                : "Not available"}
            </span>
          </div>
          {application && (
            <div className="loan-amount">
              <span>Requested amount</span>
              <strong>{amount}</strong>
            </div>
          )}
        </article>
        <article className="panel">
          <p className="panel-kicker">Protected information</p>
          <h2>Profile details</h2>
          <dl className="profile-list">
            <div><dt>Email</dt><dd>{profile.email}</dd></div>
            <div><dt>Phone</dt><dd>{profile.phone_number}</dd></div>
            <div><dt>Date of birth</dt><dd>{profile.dob}</dd></div>
            <div><dt>Address</dt><dd>{profile.address}</dd></div>
            <div><dt>Social Security number</dt><dd>{profile.ssn}</dd></div>
          </dl>
        </article>
      </div>
    </section>
  );
}
