import { useState } from "react";
import { Helmet } from "react-helmet-async";
import Button from "../../components/common/Button";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { BIHAR_DISTRICTS } from "../../utils/constants";

export function Profile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || "",
    district: user?.district || "Patna",
    village: user?.village || "",
    address: user?.address || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateProfile(form);
      setSaved(true);
    } catch (err) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Profile — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>My Profile</h1>
          <p style={{ margin: 0 }}>
            Mobile: {user?.phone} • Role: <strong style={{ textTransform: "capitalize" }}>{user?.role}</strong>
          </p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}
      {saved ? <div className="kr-alert kr-alert--success" role="status">Profile saved.</div> : null}

      <form className="kr-card" style={{ maxWidth: "640px" }} onSubmit={handleSubmit}>
        <div className="kr-field">
          <label className="kr-label" htmlFor="prof-name">Full Name</label>
          <input
            id="prof-name"
            type="text"
            className="kr-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </div>

        <div className="kr-form-grid">
          <div className="kr-field">
            <label className="kr-label" htmlFor="prof-district">District</label>
            <select
              id="prof-district"
              className="kr-select"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
            >
              {BIHAR_DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="kr-field">
            <label className="kr-label" htmlFor="prof-village">Village / Block</label>
            <input
              id="prof-village"
              type="text"
              className="kr-input"
              value={form.village}
              onChange={(e) => setForm({ ...form, village: e.target.value })}
            />
          </div>
        </div>

        <div className="kr-field">
          <label className="kr-label" htmlFor="prof-address">Default Pickup Address</label>
          <textarea
            id="prof-address"
            className="kr-textarea"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>

        <Button type="submit" loading={saving}>Save Changes</Button>
      </form>
    </PageTransition>
  );
}

export default Profile;
