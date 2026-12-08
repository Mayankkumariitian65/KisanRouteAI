import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Search, Users } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchAdminUsers, updateAdminUserStatus } from "../../services/bookingService";

export function UserRoleDirectory({ role, title, subtitle }) {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchAdminUsers({ role, limit: 60 });
      setUsers(res.data || []);
    } catch (err) {
      setError(err.message || `Failed to load ${role}s.`);
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    let active = true;
    fetchAdminUsers({ role, limit: 60 })
      .then((res) => {
        if (active) setUsers(res.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || `Failed to load ${role}s.`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [role]);

  const handleToggleActive = async (user) => {
    try {
      await updateAdminUserStatus(user._id, { isActive: !user.isActive });
      await load();
    } catch (err) {
      setError(err.message || "Failed to update user status.");
    }
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && !u.isActive) return false;
      if (statusFilter === "inactive" && u.isActive) return false;
      if (!q) return true;
      return (
        u.name?.toLowerCase().includes(q) ||
        u.phone?.toLowerCase().includes(q) ||
        u.district?.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  return (
    <PageTransition>
      <Helmet>
        <title>{title} — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>{title}</h1>
          <p style={{ margin: 0 }}>{subtitle}</p>
        </div>
        <span className="kr-badge kr-badge--neutral">
          {filteredUsers.length} of {users.length} Accounts
        </span>
      </div>

      <div className="kr-toolbar">
        <div className="kr-search-field">
          <Search size={16} className="kr-search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label={`Search ${role} accounts by name, phone, or district`}
            className="kr-input kr-search-input"
            placeholder={`Search ${role}s by name, phone, or district...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter accounts by status"
          className="kr-select"
          style={{ width: "auto" }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Deactivated</option>
        </select>
        {search || statusFilter ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="table" rows={5} />
      ) : filteredUsers.length === 0 ? (
        <div className="kr-empty-state">
          <Users size={28} color="var(--color-muted)" aria-hidden="true" />
          <p style={{ margin: 0 }}>
            {users.length === 0
              ? `No ${role} accounts found.`
              : `No ${role} accounts match your current search or filter.`}
          </p>
        </div>
      ) : (
        <div className="kr-table-wrap">
          <table className="kr-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>District</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u._id}>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.phone}</td>
                  <td>{u.district}</td>
                  <td>
                    <span className={`kr-badge ${u.isActive ? "kr-badge--success" : "kr-badge--danger"}`}>
                      {u.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td>
                    <Button
                      size="sm"
                      variant={u.isActive ? "danger" : "secondary"}
                      onClick={() => handleToggleActive(u)}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageTransition>
  );
}

export function ManageFarmers() {
  return (
    <UserRoleDirectory
      role="farmer"
      title="Manage Farmers"
      subtitle="View registered farmer accounts and control platform access."
    />
  );
}

export default ManageFarmers;
