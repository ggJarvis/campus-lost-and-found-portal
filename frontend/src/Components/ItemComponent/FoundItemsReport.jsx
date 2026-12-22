import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiSearch,
  FiInbox,
  FiPackage,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
} from "react-icons/fi";
import { getAllFoundItems, getFoundItemsByUsername } from "../../Services/FoundItemService";
import { getRole } from "../../Services/LoginService";
import "./FoundItemsReport.css";

const formatDate = (value) => {
  if (!value) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const FoundItemsReport = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | returned

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await getRole();
      const userRole = r.data;
      setRole(userRole);
      const res =
        userRole === "Admin" ? await getAllFoundItems() : await getFoundItemsByUsername();
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load found items error:", err);
      setError(
        "We couldn't load the report. The server may be waking up, so please wait a minute and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const isAdmin = role === "Admin";
  const total = items.length;
  const returned = items.filter((i) => i.status).length;
  const notReturned = total - returned;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (statusFilter === "returned" && !i.status) return false;
      if (statusFilter === "pending" && i.status) return false;
      if (!q) return true;
      return [
        i.foundItemId,
        i.foundItemName,
        i.category,
        i.color,
        i.brand,
        i.location,
        i.username,
      ]
        .map((v) => String(v ?? "").toLowerCase())
        .some((v) => v.includes(q));
    });
  }, [items, query, statusFilter]);

  const goBack = () => navigate(isAdmin ? "/AdminMenu" : "/StudentMenu");

  const tabs = [
    { key: "all", label: "All", count: total },
    { key: "pending", label: "Not returned", count: notReturned },
    { key: "returned", label: "Returned", count: returned },
  ];

  return (
    <div className="fr-page">
      <header className="fr-topbar">
        <div className="fr-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="fr-logo"
          />
          <button type="button" className="fr-back" onClick={goBack}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="fr-main">
        <div className="fr-heading">
          <div className="fr-rule" />
          <h1 className="fr-title">Found items report</h1>
          <p className="fr-subtitle">
            {isAdmin
              ? "All found items reported across campus."
              : "The found items you have reported."}
          </p>
        </div>

        <section className="fr-stats">
          <div className="fr-stat">
            <span className="fr-stat-icon"><FiPackage /></span>
            <div>
              <span className="fr-stat-value">{total}</span>
              <span className="fr-stat-label">Total</span>
            </div>
          </div>
          <div className="fr-stat">
            <span className="fr-stat-icon fr-amber"><FiClock /></span>
            <div>
              <span className="fr-stat-value">{notReturned}</span>
              <span className="fr-stat-label">Not returned</span>
            </div>
          </div>
          <div className="fr-stat">
            <span className="fr-stat-icon fr-green"><FiCheckCircle /></span>
            <div>
              <span className="fr-stat-value">{returned}</span>
              <span className="fr-stat-label">Returned</span>
            </div>
          </div>
        </section>

        <section className="fr-panel">
          <div className="fr-toolbar">
            <div className="fr-search">
              <FiSearch className="fr-search-icon" />
              <input
                type="text"
                className="fr-search-input"
                placeholder="Search by name, category, location..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="fr-tabs" role="tablist">
              {tabs.map((t) => (
                <button
                  type="button"
                  key={t.key}
                  role="tab"
                  aria-selected={statusFilter === t.key}
                  className={`fr-tab ${statusFilter === t.key ? "fr-tab-active" : ""}`}
                  onClick={() => setStatusFilter(t.key)}
                >
                  {t.label} <span className="fr-tab-count">{t.count}</span>
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div className="fr-state">
              <span className="fr-spinner" />
              <p>Loading items...</p>
            </div>
          )}

          {!loading && error && (
            <div className="fr-state">
              <FiAlertCircle className="fr-state-icon fr-state-error" />
              <p>{error}</p>
              <button type="button" className="fr-retry" onClick={loadItems}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div className="fr-state">
              <FiInbox className="fr-state-icon" />
              <p>
                {total === 0
                  ? "No found items have been reported yet."
                  : "No items match your search or filter."}
              </p>
            </div>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="fr-table-wrap">
              <table className="fr-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Color</th>
                    <th>Brand</th>
                    <th>Location</th>
                    <th>Date found</th>
                    {isAdmin && <th>Reported by</th>}
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.foundItemId}>
                      <td className="fr-mono">{item.foundItemId}</td>
                      <td className="fr-strong">{item.foundItemName}</td>
                      <td>{item.category}</td>
                      <td>{item.color}</td>
                      <td>{item.brand}</td>
                      <td>{item.location}</td>
                      <td className="fr-nowrap">{formatDate(item.foundDate)}</td>
                      {isAdmin && <td>{item.username}</td>}
                      <td>
                        <span className={`fr-pill ${item.status ? "fr-pill-ok" : "fr-pill-wait"}`}>
                          {item.status ? "Returned" : "Not returned"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default FoundItemsReport;