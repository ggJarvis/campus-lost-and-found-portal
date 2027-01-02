import axios from "axios";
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

const when = (ts) => new Date(ts).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

// The stage of one match, its history, and the next step for the admin
const Stage = ({ match, onDone }) => {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const step = match.receivedAt ? "returned" : "received";

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const { lostItemId, foundItemId } = match.matchItemId;
      await axios.post(`/lostfound/match/${lostItemId}/${foundItemId}/${step}`, { code, note });
      setOpen(false);
      setCode("");
      await onDone();
    } catch (err) {
      const data = err?.response?.data;
      setError(typeof data === "string" && data ? data : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ minWidth: 180 }}>
      <strong>
        {match.returnedAt ? "Returned" : match.receivedAt ? "At the office" : "Awaiting drop-off"}
      </strong>
      {match.receivedAt && <small className="d-block">Received {when(match.receivedAt)} by {match.receivedBy}</small>}
      {match.returnedAt && (
        <small className="d-block">
          Returned {when(match.returnedAt)} by {match.returnedBy}. Checked: {match.returnNote}
        </small>
      )}
      {!match.returnedAt && !open && (
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => setOpen(true)}>
          {match.receivedAt ? "Return to owner" : "Item received"}
        </button>
      )}
      {!match.returnedAt && open && (
        <div>
          <input className="form-control form-control-sm mb-1" inputMode="numeric" maxLength={6}
            placeholder={match.receivedAt ? "Owner's code" : "Finder's code"}
            value={code} onChange={(e) => setCode(e.target.value)} />
          {match.receivedAt && (
            <input className="form-control form-control-sm mb-1" maxLength={200}
              placeholder="ID checked, e.g. student ID no."
              value={note} onChange={(e) => setNote(e.target.value)} />
          )}
          <button type="button" className="btn btn-sm btn-primary me-1" disabled={busy} onClick={submit}>
            Confirm
          </button>
          <button type="button" className="btn btn-sm btn-link" onClick={() => setOpen(false)}>Cancel</button>
          {error && <small className="d-block text-danger">{error}</small>}
        </div>
      )}
    </div>
  );
};

// The admin types the code a student shows, checks the item and confirms
const HandoverBox = ({ onDone }) => {
  const [code, setCode] = useState("");
  const [found, setFound] = useState(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (err) {
      const data = err?.response?.data;
      setMessage(typeof data === "string" && data ? data : "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const lookUp = (e) => {
    e.preventDefault();
    setFound(null);
    if (!/^\d{6}$/.test(code.trim())) return setMessage("Enter the 6-digit code.");
    run(async () => setFound((await axios.get(`/lostfound/handover/${code.trim()}`)).data));
  };

  const confirm = () => run(async () => {
    await axios.post(`/lostfound/match/${found.lostItemId}/${found.foundItemId}/${found.step}`, { code, note });
    setMessage(found.step === "received" ? "Marked as received." : "Marked as returned.");
    setFound(null);
    setCode("");
    setNote("");
    await onDone();
  });

  const photo = (id, label) => (
    <figure className="m-0 text-center">
      <figcaption>{label}</figcaption>
      <img src={`/lostfound/photo/${id}`} alt="Not available" style={{ maxWidth: 200, maxHeight: 160 }} />
    </figure>
  );

  return (
    <section className="card card-body mb-3">
      <form onSubmit={lookUp} className="d-flex gap-2 flex-wrap">
        <input className="form-control form-control-lg" style={{ maxWidth: 260 }} inputMode="numeric"
          maxLength={6} aria-label="Handover code" placeholder="Enter handover code"
          value={code} onChange={(e) => { setCode(e.target.value); setFound(null); }} />
        <button type="submit" className="btn btn-primary" disabled={busy}>Find</button>
      </form>
      {found && (
        <div className="mt-3">
          <h5>{found.itemName}</h5>
          <p>
            {found.step === "received" ? "Drop-off by finder" : "Collection by owner"}: <strong>{found.username}</strong>
          </p>
          <div className="d-flex gap-3 flex-wrap mb-2">
            {photo(found.lostItemId, "Lost report")}
            {photo(found.foundItemId, "Found report")}
          </div>
          {found.step === "returned" && (
            <input className="form-control mb-2" maxLength={200} placeholder="ID checked, e.g. student ID no."
              value={note} onChange={(e) => setNote(e.target.value)} />
          )}
          <button type="button" className="btn btn-success" disabled={busy} onClick={confirm}>
            {found.step === "received" ? "Confirm received" : "Confirm returned"}
          </button>
        </div>
      )}
      {message && <p className="mb-0 mt-2" role="status">{message}</p>}
    </section>
  );
};

const MatchItemList = () => {
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  // Updates the rows after a handover step, without the full loading screen
  const refresh = async () => {
    const res = await getAllMatchItems();
    setMatches(Array.isArray(res.data) ? res.data : []);
  };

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

        <HandoverBox onDone={refresh} />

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
                    <th>Handover</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => (
                    <tr key={`${m.matchItemId?.lostItemId}-${m.matchItemId?.foundItemId}`}>
                      <td data-label="Lost item ID" className="ml-mono">{m.matchItemId?.lostItemId}</td>
                      <td data-label="Found item ID" className="ml-mono">{m.matchItemId?.foundItemId}</td>
                      <td data-label="Item" className="ml-strong">{m.itemName}</td>
                      <td data-label="Category">{m.category}</td>
                      <td data-label="Lost by">{m.lostUsername}</td>
                      <td data-label="Found by">{m.foundUsername}</td>
                      <td data-label="Handover"><Stage match={m} onDone={refresh} /></td>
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