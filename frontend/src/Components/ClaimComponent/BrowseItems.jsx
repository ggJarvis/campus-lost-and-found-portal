import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Page, { formatDate, reason } from "./Page";

const BrowseItems = () => {
  const [items, setItems] = useState([]);
  const [lost, setLost] = useState([]);
  const [claims, setClaims] = useState([]);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState(null);
  const [form, setForm] = useState({ lostItemId: "", details: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const [found, mine, sent] = await Promise.all([
        axios.get("/lostfound/browse"),
        axios.get("/lostfound/lost-user"),
        axios.get("/lostfound/claim/mine"),
      ]);
      setItems(found.data);
      setLost(mine.data.filter((i) => !i.status));
      setClaims(sent.data);
    } catch (err) {
      setError(reason(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const open = (id) => {
    setOpenId(id);
    setError("");
    setNotice("");
    setForm({ lostItemId: lost[0]?.lostItemId || "", details: "" });
  };

  const send = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await axios.post("/lostfound/claim", { foundItemId: openId, ...form });
      setOpenId(null);
      setNotice("Claim sent. An admin will check it.");
      await load();
    } catch (err) {
      setError(reason(err));
    } finally {
      setSaving(false);
    }
  };

  const q = query.trim().toLowerCase();
  const shown = items.filter((i) =>
    [i.name, i.category, i.location].some((v) => v.toLowerCase().includes(q))
  );

  return (
    <Page
      title="Found items"
      subtitle="See something of yours? Claim it and describe a detail only the owner would know."
      back="/StudentMenu"
    >
      <input
        className="cl-input"
        placeholder="Search by name, category or place"
        aria-label="Search found items"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {error && <p className="cl-alert" role="alert">{error}</p>}
      {notice && <p className="cl-ok" role="status">{notice}</p>}
      {loading && <p>Loading found items...</p>}
      {!loading && shown.length === 0 && <p>No found items to show.</p>}

      <div className="cl-grid">
        {shown.map((item) => {
          const claim = claims.find((c) => c.foundItemId === item.foundItemId);
          return (
            <article className="cl-card" key={item.foundItemId}>
              <h2>{item.name}</h2>
              <p>{item.category}</p>
              <p>Found at {item.location}</p>
              <p>{formatDate(item.foundDate)}</p>
              {claim && (
                <p className={`cl-tag cl-${claim.status.toLowerCase()}`}>
                  Claim {claim.status.toLowerCase()}
                </p>
              )}
              {claim?.status !== "PENDING" && openId !== item.foundItemId && (
                <button type="button" className="cl-btn" onClick={() => open(item.foundItemId)}>
                  This is mine
                </button>
              )}
              {openId === item.foundItemId && lost.length === 0 && (
                <p>
                  First <Link to="/lost-entry">report it as lost</Link>, then come back to claim it.
                </p>
              )}
              {openId === item.foundItemId && lost.length > 0 && (
                <form onSubmit={send}>
                  <label>
                    Your lost report
                    <select
                      className="cl-input"
                      value={form.lostItemId}
                      onChange={(e) => setForm({ ...form, lostItemId: e.target.value })}
                    >
                      {lost.map((l) => (
                        <option key={l.lostItemId} value={l.lostItemId}>
                          {l.lostItemName} ({l.lostItemId})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    How do you know it is yours?
                    <textarea
                      className="cl-input"
                      rows={3}
                      maxLength={500}
                      required
                      value={form.details}
                      onChange={(e) => setForm({ ...form, details: e.target.value })}
                    />
                  </label>
                  <div className="cl-row">
                    <button type="submit" className="cl-btn" disabled={saving}>
                      {saving ? "Sending..." : "Send claim"}
                    </button>
                    <button type="button" className="cl-btn cl-ghost" onClick={() => setOpenId(null)}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </article>
          );
        })}
      </div>
    </Page>
  );
};

export default BrowseItems;
