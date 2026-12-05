import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { BIHAR_DISTRICTS, ROLE_HOME_PATHS } from "../../utils/constants";
import { isValidEmail, isValidIndianPhone } from "../../utils/validators";

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    role: "farmer",
    district: "Patna",
    village: "",
    licenseNumber: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!isValidIndianPhone(form.phone)) {
      setError("Enter a valid 10-digit Indian mobile number starting with 6-9.");
      return;
    }
    if (!isValidEmail(form.email)) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        ...form,
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
      });
      navigate(ROLE_HOME_PATHS[user.role] || "/farmer/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Register — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <section className="section">
        <div className="container" style={{ maxWidth: "560px" }}>
          <div className="kr-card">
            <h1 style={{ fontSize: "1.75rem" }}>Create Your KisanRoute Account</h1>
            <p>Register as a Farmer, Transporter, or Driver to get started.</p>

            {error ? (
              <div className="kr-alert kr-alert--error" role="alert">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit}>
              <div className="kr-form-grid">
                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-name">
                    Full Name
                  </label>
                  <input
                    id="reg-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    className="kr-input"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    required
                    minLength={2}
                  />
                </div>

                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-role">
                    Account Role
                  </label>
                  <select
                    id="reg-role"
                    className="kr-select"
                    value={form.role}
                    onChange={(e) => updateField("role", e.target.value)}
                  >
                    <option value="farmer">Farmer</option>
                    <option value="transporter">Transporter</option>
                    <option value="driver">Driver</option>
                  </select>
                </div>
              </div>

              <div className="kr-form-grid">
                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-phone">
                    Mobile Number
                  </label>
                  <span className="kr-stat-label">10 digits starting with 6–9</span>
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    className="kr-input"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    pattern="[6-9][0-9]{9}"
                    required
                    placeholder="9876543210"
                  />
                </div>

                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-email">
                    Email (Optional)
                  </label>
                  <span className="kr-stat-label">Useful for account recovery</span>
                  <input
                    id="reg-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    className="kr-input"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="name@example.com"
                  />
                </div>
              </div>

              <div className="kr-form-grid">
                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-district">
                    District
                  </label>
                  <select
                    id="reg-district"
                    className="kr-select"
                    value={form.district}
                    onChange={(e) => updateField("district", e.target.value)}
                  >
                    {BIHAR_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-village">
                    Village / Area
                  </label>
                  <input
                    id="reg-village"
                    type="text"
                    className="kr-input"
                    value={form.village}
                    onChange={(e) => updateField("village", e.target.value)}
                    placeholder="e.g. Bihta"
                  />
                </div>
              </div>

              {form.role === "driver" ? (
                <div className="kr-field">
                  <label className="kr-label" htmlFor="reg-license">
                    Driving License Number
                  </label>
                  <input
                    id="reg-license"
                    type="text"
                    className="kr-input"
                    value={form.licenseNumber}
                    onChange={(e) => updateField("licenseNumber", e.target.value)}
                    placeholder="BR01-2021-XXXXXX"
                  />
                </div>
              ) : null}

              <div className="kr-field">
                <label className="kr-label" htmlFor="reg-password">
                  Password
                </label>
                <span className="kr-stat-label">Minimum 6 characters</span>
                <input
                  id="reg-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  className="kr-input"
                  value={form.password}
                  onChange={(e) => updateField("password", e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <Button type="submit" loading={submitting} style={{ width: "100%" }}>
                Create Account
              </Button>
            </form>

            <p style={{ marginTop: "1.25rem", marginBottom: 0, textAlign: "center", fontSize: "0.92rem" }}>
              Already registered?{" "}
              <Link to="/login">
                <strong>Sign In</strong>
              </Link>
            </p>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default Register;
