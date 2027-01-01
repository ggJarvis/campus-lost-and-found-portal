import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiCheck,
  FiCheckCircle,
  FiAlertCircle,
  FiInbox,
} from "react-icons/fi";
import { getLostItemById } from "../../Services/LostItemService";
import { getFoundItemsByLostItem } from "../../Services/FoundItemService";
import { saveMatchItem } from "../../Services/MatchItemService";
import "./SmartSearch.css";
import ItemPhoto from "./ItemPhoto";

const formatDate = (value) => {
  if (!value) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// One side of the photo comparison
const ComparePhoto = ({ itemId, label }) => {
  const [missing, setMissing] = useState(false);
  return (
    <figure style={{ flex: "1 1 240px", maxWidth: 420, margin: 0, textAlign: "center" }}>
      <figcaption>
        <strong>{label}</strong> ({itemId})
      </figcaption>
      {missing ? (
        <p>No photo.</p>
      ) : (
        <img src={`/lostfound/photo/${itemId}`} alt={`${label} ${itemId}`} onError={() => setMissing(true)}
          style={{ width: "100%", height: 280, objectFit: "contain" }} />
      )}
    </figure>
  );
};

const SmartSearch = () => {
  const { lostItemId } = useParams();
  const navigate = useNavigate();

  const [lostItem, setLostItem] = useState(null);
  const [foundItems, setFoundItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [pendingId, setPendingId] = useState(null); // found item awaiting confirmation
  const [savingId, setSavingId] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [matchError, setMatchError] = useState("");

  const search = useCallback(
    async (showSpinner = true) => {
      if (showSpinner) setLoading(true);
      setLoadError("");
      try {
        const lostRes = await getLostItemById(lostItemId);
        setLostItem(lostRes.data);

        const foundRes = await getFoundItemsByLostItem(lostItemId);
        setFoundItems(Array.isArray(foundRes.data) ? foundRes.data : []);
      } catch (err) {
        console.error("Smart search error:", err);
        setLoadError(
          "We couldn't load the search results. The server may be waking up, so please wait a minute and try again."
        );
      } finally {
        setLoading(false);
      }
    },
    [lostItemId]
  );

  useEffect(() => {
    if (lostItemId) search(true);
  }, [lostItemId, search]);

  const confirmMatch = async (found) => {
    setSavingId(found.foundItemId);
    setMatchError("");
    setSuccessMsg("");

    const match = {
      lostItemId: lostItem.lostItemId,
      foundItemId: found.foundItemId,
      itemName: lostItem.lostItemName,
      category: lostItem.category,
      lostUsername: lostItem.username,
      foundUsername: found.username,
    };

    try {
      await saveMatchItem(match);
      setPendingId(null);
      setSuccessMsg(
        `Match saved. Lost item ${lostItem.lostItemId} is now matched with found item ${found.foundItemId}.`
      );
      await search(false);
    } catch (err) {
      console.error("Save match error:", err);
      const status = err?.response?.status;
      if (status === 404 || status === 409) {
        // Someone else matched or removed an item: say so and refresh the list
        setMatchError(err.response.data);
        setPendingId(null);
        await search(false);
      } else {
        setMatchError(
          "We couldn't save the match. Please check your connection and try again."
        );
      }
    } finally {
      setSavingId(null);
    }
  };

  const details = lostItem
    ? [
        ["Item ID", lostItem.lostItemId],
        ["Item", lostItem.lostItemName],
        ["Category", lostItem.category],
        ["Color", lostItem.color],
        ["Brand", lostItem.brand],
        ["Location", lostItem.location],
        ["Date lost", formatDate(lostItem.lostDate)],
        ["Reported by", lostItem.username],
      ]
    : [];

  return (
    <div className="ss-page">
      <header className="ss-topbar">
        <div className="ss-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="ss-logo"
          />
          <button type="button" className="ss-back" onClick={() => navigate("/lost-report")}>
            <FiArrowLeft /> Back to lost items
          </button>
        </div>
      </header>

      <main className="ss-main">
        <div className="ss-rule" />
        <h1 className="ss-title">Smart match</h1>
        <p className="ss-subtitle">
          Found items that could belong to this lost item. Confirm a match when you are sure.
        </p>

        {successMsg && (
          <div className="ss-success" role="status">
            <FiCheckCircle /> {successMsg}
          </div>
        )}
        {matchError && (
          <div className="ss-alert" role="alert">
            {matchError}
          </div>
        )}

        {loading && (
          <section className="ss-panel">
            <div className="ss-state">
              <span className="ss-spinner" />
              <p>Searching for matches...</p>
            </div>
          </section>
        )}

        {!loading && loadError && (
          <section className="ss-panel">
            <div className="ss-state">
              <FiAlertCircle className="ss-state-icon ss-state-error" />
              <p>{loadError}</p>
              <button type="button" className="ss-retry" onClick={() => search(true)}>
                Try again
              </button>
            </div>
          </section>
        )}

        {!loading && !loadError && lostItem && (
          <>
            {/* Lost item details */}
            <section className="ss-panel">
              <div className="ss-panel-head">
                <h2 className="ss-panel-title">Lost item</h2>
                <ItemPhoto itemId={lostItemId} canEdit={false} />
                <span className={`ss-pill ${lostItem.status ? "ss-pill-ok" : "ss-pill-wait"}`}>
                  {lostItem.status ? "Found" : "Not found"}
                </span>
              </div>
              <dl className="ss-details">
                {details.map(([label, value]) => (
                  <div className="ss-detail" key={label}>
                    <dt>{label}</dt>
                    <dd>{value || "-"}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Matches */}
            <section className="ss-panel">
              <div className="ss-panel-head">
                <h2 className="ss-panel-title">Possible matches</h2>
                <span className="ss-count">{foundItems.length}</span>
              </div>

              {foundItems.length === 0 ? (
                <div className="ss-state">
                  <FiInbox className="ss-state-icon" />
                  <p>No matching found items are available at the moment.</p>
                </div>
              ) : (
                <div className="ss-table-wrap">
                  <table className="ss-table rt">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Item</th>
                        <th>Category</th>
                        <th>Color</th>
                        <th>Brand</th>
                        <th>Location</th>
                        <th>Date found</th>
                        <th>Found by</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {foundItems.map((item) => {
                        const isPending = pendingId === item.foundItemId;
                        const isSaving = savingId === item.foundItemId;
                        return (
                          <React.Fragment key={item.foundItemId}>
                          <tr>
                            <td data-label="ID" className="ss-mono">{item.foundItemId}</td>
                            <td data-label="Item" className="ss-strong">
                              {item.foundItemName}
                              <ItemPhoto itemId={item.foundItemId} canEdit={false} />
                            </td>
                            <td data-label="Category">{item.category}</td>
                            <td data-label="Color">{item.color}</td>
                            <td data-label="Brand">{item.brand}</td>
                            <td data-label="Location">{item.location}</td>
                            <td data-label="Date found" className="ss-nowrap">{formatDate(item.foundDate)}</td>
                            <td data-label="Found by">{item.username}</td>
                            <td data-label="Action">
                              {!isPending ? (
                                <button
                                  type="button"
                                  className="ss-match-btn"
                                  disabled={savingId !== null}
                                  onClick={() => {
                                    setMatchError("");
                                    setSuccessMsg("");
                                    setPendingId(item.foundItemId);
                                  }}
                                >
                                  <FiCheck /> Match
                                </button>
                              ) : (
                                <div className="ss-confirm">
                                  <button
                                    type="button"
                                    className="ss-confirm-btn"
                                    disabled={isSaving}
                                    onClick={() => confirmMatch(item)}
                                  >
                                    {isSaving ? (
                                      <>
                                        <span className="ss-spinner-sm" /> Saving
                                      </>
                                    ) : (
                                      "Confirm"
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    className="ss-cancel-btn"
                                    disabled={isSaving}
                                    onClick={() => setPendingId(null)}
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                          {isPending && (
                            <tr>
                              <td colSpan={9}>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center" }}>
                                  <ComparePhoto itemId={lostItemId} label="Lost item" />
                                  <ComparePhoto itemId={item.foundItemId} label="Found item" />
                                </div>
                              </td>
                            </tr>
                          )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default SmartSearch;