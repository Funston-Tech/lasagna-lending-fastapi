import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiError, signup, type SignupPayload } from "../api";
import FormField from "../components/FormField";

const initialForm: SignupPayload = {
  phone_number: "",
  first_name: "",
  last_name: "",
  dob: "",
  address_line1: "",
  city: "",
  state: "",
  postal_code: "",
  ssn: "",
  email: "",
  password: "",
  loan_amount: "",
};

export default function SignupPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function updateField(field: keyof SignupPayload, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);
    try {
      await signup(form);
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
    <section className="auth-card signup-card">
      <div className="section-heading">
        <p className="eyebrow">Your application</p>
        <h1>Let’s get to know you</h1>
        <p>Tell us about yourself and the amount you would like to borrow.</p>
      </div>
      {error && <div className="form-alert" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} noValidate autoComplete="off">
        <fieldset>
          <legend>Contact details</legend>
          <div className="form-grid">
            <FormField
              id="phone-number"
              name="phone_number"
              label="Phone number"
              type="tel"
              inputMode="tel"
              placeholder="(555) 555-0123"
              value={form.phone_number}
              onChange={(event) => updateField("phone_number", event.target.value)}
              error={fieldErrors.phone_number}
              required
            />
            <FormField
              id="email"
              name="email"
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(event) => updateField("email", event.target.value)}
              error={fieldErrors.email}
              required
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>Personal details</legend>
          <div className="form-grid">
            <FormField
              id="first-name"
              name="first_name"
              label="First name"
              autoComplete="given-name"
              value={form.first_name}
              onChange={(event) => updateField("first_name", event.target.value)}
              error={fieldErrors.first_name}
              required
            />
            <FormField
              id="last-name"
              name="last_name"
              label="Last name"
              autoComplete="family-name"
              value={form.last_name}
              onChange={(event) => updateField("last_name", event.target.value)}
              error={fieldErrors.last_name}
              required
            />
            <FormField
              id="dob"
              name="dob"
              label="Date of birth"
              type="date"
              value={form.dob}
              onChange={(event) => updateField("dob", event.target.value)}
              error={fieldErrors.dob}
              required
            />
            <FormField
              id="ssn"
              name="ssn"
              label="Social Security number"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              placeholder="123-45-6789"
              maxLength={11}
              value={form.ssn}
              onChange={(event) => updateField("ssn", event.target.value)}
              error={fieldErrors.ssn}
              hint="Only the last four digits are stored."
              required
            />
            <FormField
              id="address-line1"
              name="address_line1"
              label="Street address"
              autoComplete="address-line1"
              value={form.address_line1}
              onChange={(event) => updateField("address_line1", event.target.value)}
              error={fieldErrors.address_line1}
              required
            />
            <FormField
              id="city"
              name="city"
              label="City"
              autoComplete="address-level2"
              value={form.city}
              onChange={(event) => updateField("city", event.target.value)}
              error={fieldErrors.city}
              required
            />
            <FormField
              id="state"
              name="state"
              label="State"
              autoComplete="address-level1"
              placeholder="NY"
              maxLength={2}
              value={form.state}
              onChange={(event) => updateField("state", event.target.value)}
              error={fieldErrors.state}
              required
            />
            <FormField
              id="postal-code"
              name="postal_code"
              label="ZIP code"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="10001"
              maxLength={10}
              value={form.postal_code}
              onChange={(event) => updateField("postal_code", event.target.value)}
              error={fieldErrors.postal_code}
              required
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>Account and loan</legend>
          <div className="form-grid">
            <FormField
              id="password"
              name="password"
              label="Create a password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => updateField("password", event.target.value)}
              error={fieldErrors.password}
              hint="Use at least 12 characters."
              required
            />
            <FormField
              id="loan-amount"
              name="loan_amount"
              label="Requested loan amount"
              type="text"
              inputMode="decimal"
              placeholder="5000.00"
              value={form.loan_amount}
              onChange={(event) => updateField("loan_amount", event.target.value)}
              error={fieldErrors.loan_amount}
              hint="Enter an amount in US dollars."
              required
            />
          </div>
        </fieldset>

        <button className="button primary-button full-width" disabled={submitting}>
          {submitting ? "Submitting application…" : "Submit Application"}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}
