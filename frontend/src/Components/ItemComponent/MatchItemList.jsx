import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiSearch,
  FiInbox,
  FiGitMerge,
  FiAlertCircle,
} from "react-icons/fi";
import { getAllMatchItems } from "../../Services/MatchItemService";
import "./MatchItemList.css";

const MatchItemList = () => {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const loadMatches = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAllMatchItems();
      setMatches(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load matches error:", err);
      setError(
        "We couldn't load the matches. The server may be waking up, so please wait a minute and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return matches;
    return matches.filter((m) =>
      [
        m.matchItemId?.lostItemId,
        m.matchItemId?.foundItemId,
        m.itemName,
        m.category,
        m.lostUsername,
        m.foundUsername,
      ]
        .map((v) => String(v ?? "").toLowerCase())
        .some((v) => v.includes(q))
    );
  }, [matches, query]);

  return (
    <div className="ml-page">
      <header className="ml-topbar">
        <div className="ml-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="ml-logo"
          />
          <button type="button" className="ml-back" onClick={() => navigate("/AdminMenu")}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="ml-main">
        <div className="ml-rule" />
        <h1 className="ml-title">Matched items</h1>
        <p className="ml-subtitle">Lost items that have been matched with a found item.</p>

        <section className="ml-stats">
          <div className="ml-stat">
            <span className="ml-stat-icon"><FiGitMerge /></span>
            <div>
              <span className="ml-stat-value">{matches.length}</span>
              <span className="ml-stat-label">Total matches</span>
            </div>
          </div>
        </section>

        <section className="ml-panel">
          <div className="ml-toolbar">
            <div className="ml-search">
              <FiSearch className="ml-search-icon" />
              <input
                type="text"
                className="ml-search-input"
                placeholder="Search by item, category or username..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {loading && (
            <div className="ml-state">
              <span className="ml-spinner" />
              <p>Loading matches...</p>
            </div>
          )}

          {!loading && error && (
            <div className="ml-state">
              <FiAlertCircle className="ml-state-icon ml-state-error" />
              <p>{error}</p>
              <button type="button" className="ml-retry" onClick={loadMatches}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div className="ml-state">
              <FiInbox className="ml-state-icon" />
              <p>
                {matches.length === 0
                  ? "No items have been matched yet."
                  : "No matches fit your search."}
              </p>
            </div>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="ml-table-wrap">
              <table className="ml-table rt">
                <thead>
                  <tr>
                    <th>Lost item ID</th>
                    <th>Found item ID</th>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Lost by</th>
                    <th>Found by</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m, i) => (
                    <tr key={`${m.matchItemId?.lostItemId}-${m.matchItemId?.foundItemId}-${i}`}>
                      <td data-label="Lost item ID" className="ml-mono">{m.matchItemId?.lostItemId}</td>
                      <td data-label="Found item ID" className="ml-mono">{m.matchItemId?.foundItemId}</td>
                      <td data-label="Item" className="ml-strong">{m.itemName}</td>
                      <td data-label="Category">{m.category}</td>
                      <td data-label="Lost by">{m.lostUsername}</td>
                      <td data-label="Found by">{m.foundUsername}</td>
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

export default MatchItemList;