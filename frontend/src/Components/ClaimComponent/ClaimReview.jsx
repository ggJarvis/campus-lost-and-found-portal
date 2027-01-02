import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import Page, { formatDate, reason } from "./Page";
import ItemPhoto from "../ItemComponent/ItemPhoto";

const Report = ({ title, item, prefix }) => (
  <div className="cl-report">
    <h3>{title}</h3>
    {!item ? (
      <p>This report was deleted.</p>
    ) : (
      <>
        <p><strong>{item[`${prefix}ItemName`]}</strong> ({item[`${prefix}ItemId`]})</p>
        <p>{item.category}, {item.color}, {item.brand}</p>
        <p>{item.location}, {formatDate(item[`${prefix}Date`])}</p>
        <p>By {item.username}</p>
        <ItemPhoto itemId={item[`${prefix}ItemId`]} canEdit={false} />
      </>
    )}
  </div>
);

const ClaimReview = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await axios.get("/lostfound/claim");
      setRows(res.data);
    } catch (err) {
      setError(reason(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (id, action) => {
    if (action === "approve" && !window.confirm("Approve this claim and match the two items?")) return;
    setBusy(true);
    setError("");
    try {
      await axios.post(`/lostfound/claim/${id}/${action}`);
    } catch (err) {
      setError(reason(err));
    }
    await load();
    setBusy(false);
  };

  return (
    <Page title="Claims to review" subtitle="Compare both reports before you approve." back="/AdminMenu">
      {error && <p className="cl-alert" role="alert">{error}</p>}
      {loading && <p>Loading claims...</p>}
      {!loading && rows.length === 0 && <p>No claims are waiting.</p>}
      {rows.map(({ claim, lost, found }) => (
        <article className="cl-card" key={claim.id}>
          <p><strong>{claim.claimant}</strong> says: {claim.details}</p>
          <div className="cl-grid">
            <Report title="Their lost report" item={lost} prefix="lost" />
            <Report title="Found item" item={found} prefix="found" />
          </div>
          <div className="cl-row">
            <button type="button" className="cl-btn" disabled={busy || !lost || !found}
              onClick={() => decide(claim.id, "approve")}>
              Approve
            </button>
            <button type="button" className="cl-btn cl-ghost" disabled={busy}
              onClick={() => decide(claim.id, "reject")}>
              Reject
            </button>
          </div>
        </article>
      ))}
    </Page>
  );
};

export default ClaimReview;
