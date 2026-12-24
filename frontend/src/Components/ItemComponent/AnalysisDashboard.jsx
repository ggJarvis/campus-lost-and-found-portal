import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiAlertCircle,
  FiRefreshCw,
  FiPackage,
  FiSearch,
  FiGitMerge,
  FiCheckCircle,
} from "react-icons/fi";
import { getAllLostItems } from "../../Services/LostItemService";
import { getAllFoundItems } from "../../Services/FoundItemService";
import { getAllMatchItems } from "../../Services/MatchItemService";
import "./AnalysisDashboard.css";

const MONTHS_SHOWN = 6;
const R = 54;
const CIRC = 2 * Math.PI * R;

const monthKey = (value) => {
  const m = /^(\d{4})-(\d{2})/.exec(String(value ?? ""));
  return m ? `${m[1]}-${m[2]}` : null;
};

const lastMonths = () => {
  const out = [];
  const now = new Date();
  for (let i = MONTHS_SHOWN - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("en-IN", { month: "short" }),
    });
  }
  return out;
};

const tidy = (v) => {
  const s = String(v ?? "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "Uncategorised";
};

const topCounts = (values, limit) => {
  const map = new Map();
  values.forEach((v) => map.set(v, (map.get(v) || 0) + 1));
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
};

const AnalysisDashboard = () => {
  const navigate = useNavigate();
  const [lost, setLost] = useState([]);
  const [found, setFound] = useState([]);
  const [matched, setMatched] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [l, f, m] = await Promise.all([
        getAllLostItems(),
        getAllFoundItems(),
        getAllMatchItems(),
      ]);
      setLost(Array.isArray(l.data) ? l.data : []);
      setFound(Array.isArray(f.data) ? f.data : []);
      setMatched(Array.isArray(m.data) ? m.data : []);
    } catch (err) {
      console.error("Load analytics error:", err);
      if (err?.response?.status === 403) {
        setError("Admin access is required to view analytics.");
      } else {
        setError(
          "We couldn't load the analytics. The server may be waking up, so please wait a minute and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const lostResolved = lost.filter((i) => i.status).length;
    const rate = lost.length ? Math.round((lostResolved / lost.length) * 100) : 0;

    // Monthly activity
    const months = lastMonths().map((mo) => ({
      ...mo,
      lost: lost.filter((i) => monthKey(i.lostDate) === mo.key).length,
      found: found.filter((i) => monthKey(i.foundDate) === mo.key).length,
    }));
    const monthMax = Math.max(1, ...months.map((mo) => Math.max(mo.lost, mo.found)));

    // Categories (lost + found)
    const catMap = new Map();
    lost.forEach((i) => {
      const k = tidy(i.category);
      const row = catMap.get(k) || { label: k, lost: 0, found: 0 };
      row.lost += 1;
      catMap.set(k, row);
    });
    found.forEach((i) => {
      const k = tidy(i.category);
      const row = catMap.get(k) || { label: k, lost: 0, found: 0 };
      row.found += 1;
      catMap.set(k, row);
    });
    const categories = [...catMap.values()]
      .sort((a, b) => b.lost + b.found - (a.lost + a.found))
      .slice(0, 6);
    const catMax = Math.max(1, ...categories.map((c) => c.lost + c.found));

    // Locations (lost + found)
    const locations = topCounts(
      [...lost, ...found]
        .map((i) => String(i.location ?? "").trim())
        .filter(Boolean)
        .map(tidy),
      5
    );
    const locMax = Math.max(1, ...locations.map((l) => l.count));

    return {
      lostResolved,
      openLost: lost.length - lostResolved,
      rate,
      months,
      monthMax,
      categories,
      catMax,
      locations,
      locMax,
    };
  }, [lost, found]);

  const empty = !loading && !error && lost.length === 0 && found.length === 0;

  return (
    <div className="an-page">
      <header className="an-topbar">
        <div className="an-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="an-logo"
          />
          <button type="button" className="an-back" onClick={() => navigate("/AdminMenu")}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="an-main">
        <div className="an-heading">
          <div>
            <div className="an-rule" />
            <h1 className="an-title">Analytics</h1>
            <p className="an-subtitle">A live overview of lost and found activity on campus.</p>
          </div>
          <button
            type="button"
            className="an-refresh"
            onClick={load}
            disabled={loading}
            aria-label="Refresh analytics"
          >
            <FiRefreshCw className={loading ? "an-spin" : ""} /> Refresh
          </button>
        </div>

        {loading && (
          <section className="an-panel">
            <div className="an-state">
              <span className="an-spinner" />
              <p>Loading analytics...</p>
            </div>
          </section>
        )}

        {!loading && error && (
          <section className="an-panel">
            <div className="an-state">
              <FiAlertCircle className="an-state-icon an-state-error" />
              <p>{error}</p>
              <button type="button" className="an-retry" onClick={load}>
                Try again
              </button>
            </div>
          </section>
        )}

        {!loading && !error && (
          <>
            {/* Summary cards */}
            <section className="an-stats">
              <div className="an-stat">
                <span className="an-stat-icon an-red"><FiSearch /></span>
                <div>
                  <span className="an-stat-value">{lost.length}</span>
                  <span className="an-stat-label">Lost items</span>
                </div>
              </div>
              <div className="an-stat">
                <span className="an-stat-icon an-blue"><FiPackage /></span>
                <div>
                  <span className="an-stat-value">{found.length}</span>
                  <span className="an-stat-label">Found items</span>
                </div>
              </div>
              <div className="an-stat">
                <span className="an-stat-icon an-green"><FiGitMerge /></span>
                <div>
                  <span className="an-stat-value">{matched.length}</span>
                  <span className="an-stat-label">Matches made</span>
                </div>
              </div>
              <div className="an-stat">
                <span className="an-stat-icon an-gold"><FiCheckCircle /></span>
                <div>
                  <span className="an-stat-value">{stats.rate}%</span>
                  <span className="an-stat-label">Resolution rate</span>
                </div>
              </div>
            </section>

            {empty && (
              <section className="an-panel">
                <div className="an-state">
                  <FiPackage className="an-state-icon" />
                  <p>No items have been reported yet. Charts will appear once reports come in.</p>
                </div>
              </section>
            )}

            {!empty && (
              <div className="an-grid">
                {/* Resolution donut */}
                <section className="an-panel an-pad">
                  <h2 className="an-panel-title">Resolution rate</h2>
                  <p className="an-panel-note">Lost items that have been marked as found.</p>
                  <div className="an-donut-wrap">
                    <svg
                      viewBox="0 0 140 140"
                      className="an-donut"
                      role="img"
                      aria-label={`${stats.rate} percent of lost items resolved`}
                    >
                      <circle cx="70" cy="70" r={R} className="an-donut-track" />
                      <circle
                        cx="70"
                        cy="70"
                        r={R}
                        className="an-donut-fill"
                        strokeDasharray={`${(stats.rate / 100) * CIRC} ${CIRC}`}
                        transform="rotate(-90 70 70)"
                      />
                      <text x="70" y="68" textAnchor="middle" className="an-donut-value">
                        {stats.rate}%
                      </text>
                      <text x="70" y="88" textAnchor="middle" className="an-donut-label">
                        resolved
                      </text>
                    </svg>
                    <ul className="an-legend">
                      <li>
                        <span className="an-dot an-dot-green" />
                        <span>Resolved</span>
                        <strong>{stats.lostResolved}</strong>
                      </li>
                      <li>
                        <span className="an-dot an-dot-grey" />
                        <span>Still open</span>
                        <strong>{stats.openLost}</strong>
                      </li>
                    </ul>
                  </div>
                </section>

                {/* Monthly activity */}
                <section className="an-panel an-pad">
                  <div className="an-panel-head">
                    <h2 className="an-panel-title">Last {MONTHS_SHOWN} months</h2>
                    <div className="an-keys">
                      <span><i className="an-dot an-dot-red" /> Lost</span>
                      <span><i className="an-dot an-dot-blue" /> Found</span>
                    </div>
                  </div>
                  <div className="an-months">
                    {stats.months.map((mo) => (
                      <div className="an-month" key={mo.key}>
                        <div className="an-month-bars">
                          <div className="an-bar-col">
                            <span className="an-bar-num">{mo.lost}</span>
                            <div
                              className="an-bar an-bar-red"
                              style={{ height: `${(mo.lost / stats.monthMax) * 100}%` }}
                              title={`${mo.lost} lost`}
                            />
                          </div>
                          <div className="an-bar-col">
                            <span className="an-bar-num">{mo.found}</span>
                            <div
                              className="an-bar an-bar-blue"
                              style={{ height: `${(mo.found / stats.monthMax) * 100}%` }}
                              title={`${mo.found} found`}
                            />
                          </div>
                        </div>
                        <span className="an-month-label">{mo.label}</span>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Categories */}
                <section className="an-panel an-pad">
                  <div className="an-panel-head">
                    <h2 className="an-panel-title">By category</h2>
                    <div className="an-keys">
                      <span><i className="an-dot an-dot-red" /> Lost</span>
                      <span><i className="an-dot an-dot-blue" /> Found</span>
                    </div>
                  </div>
                  {stats.categories.length === 0 ? (
                    <p className="an-none">No data yet.</p>
                  ) : (
                    <ul className="an-rows">
                      {stats.categories.map((c) => (
                        <li className="an-row" key={c.label}>
                          <div className="an-row-top">
                            <span className="an-row-label">{c.label}</span>
                            <span className="an-row-count">{c.lost + c.found}</span>
                          </div>
                          <div className="an-track">
                            <div
                              className="an-stack"
                              style={{ width: `${((c.lost + c.found) / stats.catMax) * 100}%` }}
                            >
                              {c.lost > 0 && (
                                <span
                                  className="an-seg an-bar-red"
                                  style={{ flex: c.lost }}
                                  title={`${c.lost} lost`}
                                />
                              )}
                              {c.found > 0 && (
                                <span
                                  className="an-seg an-bar-blue"
                                  style={{ flex: c.found }}
                                  title={`${c.found} found`}
                                />
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Locations */}
                <section className="an-panel an-pad">
                  <h2 className="an-panel-title">Top locations</h2>
                  <p className="an-panel-note">Where items are most often reported.</p>
                  {stats.locations.length === 0 ? (
                    <p className="an-none">No data yet.</p>
                  ) : (
                    <ul className="an-rows">
                      {stats.locations.map((l) => (
                        <li className="an-row" key={l.label}>
                          <div className="an-row-top">
                            <span className="an-row-label">{l.label}</span>
                            <span className="an-row-count">{l.count}</span>
                          </div>
                          <div className="an-track">
                            <div
                              className="an-seg an-bar-navy"
                              style={{ width: `${(l.count / stats.locMax) * 100}%` }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default AnalysisDashboard;