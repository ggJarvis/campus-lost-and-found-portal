import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiSearch,
  FiInbox,
  FiPackage,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
  FiZap,
} from "react-icons/fi";
import { getAllLostItems, getLostItemsByUsername } from "../../Services/LostItemService";
import { getRole } from "../../Services/LoginService";
import "./LostItemsReport.css";

const formatDate = (value) => {
  if (!value) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const LostItemsReport = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | found

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const r = await getRole();
      const userRole = r.data;
      setRole(userRole);
      const res =
        userRole === "Admin" ? await getAllLostItems() : await getLostItemsByUsername();
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load lost items error:", err);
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
  const found = items.filter((i) => i.status).length;
  const notFound = total - found;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (statusFilter === "found" && !i.status) return false;
      if (statusFilter === "pending" && i.status) return false;
      if (!q) return true;
      return [
        i.lostItemId,
        i.lostItemName,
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
  const openSmartMatch = (id) => navigate(`/smart-search/${id}`);

  const tabs = [
    { key: "all", label: "All", count: total },
    { key: "pending", label: "Not found", count: notFound },
    { key: "found", label: "Found", count: found },
  ];

  return (
    <div className="lr-page">
      <header className="lr-topbar">
        <div className="lr-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="lr-logo"
          />
          <button type="button" className="lr-back" onClick={goBack}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="lr-main">
        <div className="lr-heading">
          <div className="lr-rule" />
          <h1 className="lr-title">Lost items report</h1>
          <p className="lr-subtitle">
            {isAdmin
              ? "All lost items reported across campus."
              : "The lost items you have reported."}
          </p>
        </div>

        <section className="lr-stats">
          <div className="lr-stat">
            <span className="lr-stat-icon"><FiPackage /></span>
            <div>
              <span className="lr-stat-value">{total}</span>
              <span className="lr-stat-label">Total</span>
            </div>
          </div>
          <div className="lr-stat">
            <span className="lr-stat-icon lr-amber"><FiClock /></span>
            <div>
              <span className="lr-stat-value">{notFound}</span>
              <span className="lr-stat-label">Not found</span>
            </div>
          </div>
          <div className="lr-stat">
            <span className="lr-stat-icon lr-green"><FiCheckCircle /></span>
            <div>
              <span className="lr-stat-value">{found}</span>
              <span className="lr-stat-label">Found</span>
            </div>
          </div>
        </section>

        <section className="lr-panel">
          <div className="lr-toolbar">
            <div className="lr-search">
              <FiSearch className="lr-search-icon" />
              <input
                type="text"
                className="lr-search-input"
                placeholder="Search by name, category, location..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="lr-tabs" role="tablist">
              {tabs.map((t) => (
                <button
                  type="button"
                  key={t.key}
                  role="tab"
                  aria-selected={statusFilter === t.key}
                  className={`lr-tab ${statusFilter === t.key ? "lr-tab-active" : ""}`}
                  onClick={() => setStatusFilter(t.key)}
                >
                  {t.label} <span className="lr-tab-count">{t.count}</span>
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div className="lr-state">
              <span className="lr-spinner" />
              <p>Loading items...</p>
            </div>
          )}

          {!loading && error && (
            <div className="lr-state">
              <FiAlertCircle className="lr-state-icon lr-state-error" />
              <p>{error}</p>
              <button type="button" className="lr-retry" onClick={loadItems}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div className="lr-state">
              <FiInbox className="lr-state-icon" />
              <p>
                {total === 0
                  ? "No lost items have been reported yet."
                  : "No items match your search or filter."}
              </p>
            </div>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="lr-table-wrap">
              <table className="lr-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Color</th>
                    <th>Brand</th>
                    <th>Location</th>
                    <th>Date lost</th>
                    {isAdmin && <th>Reported by</th>}
                    <th>Status</th>
                    {isAdmin && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => (
                    <tr key={item.lostItemId}>
                      <td className="lr-mono">{item.lostItemId}</td>
                      <td className="lr-strong">{item.lostItemName}</td>
                      <td>{item.category}</td>
                      <td>{item.color}</td>
                      <td>{item.brand}</td>
                      <td>{item.location}</td>
                      <td className="lr-nowrap">{formatDate(item.lostDate)}</td>
                      {isAdmin && <td>{item.username}</td>}
                      <td>
                        <span className={`lr-pill ${item.status ? "lr-pill-ok" : "lr-pill-wait"}`}>
                          {item.status ? "Found" : "Not found"}
                        </span>
                      </td>
                                            {isAdmin && (
                        <td>
                          {!item.status && (
                            <button
                              type="button"
                              className="lr-match-btn"
                              onClick={() => openSmartMatch(item.lostItemId)}
                            >
                              <FiZap /> Smart match
                            </button>
                          )}
                        </td>
                      )}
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

export default LostItemsReport;