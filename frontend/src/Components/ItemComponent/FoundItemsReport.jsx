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
  FiEdit2,
  FiTrash2,
  FiLock,
  FiX,
} from "react-icons/fi";
import {
  getAllFoundItems,
  getFoundItemsByUsername,
  updateFoundItem,
  deleteFoundItemById,
} from "../../Services/FoundItemService";
import { getRole } from "../../Services/LoginService";
import "./FoundItemsReport.css";
import ItemPhoto from "./ItemPhoto";

const MAX_TEXT = 100;

const CATEGORIES = [
  "Electronics",
  "Books & Stationery",
  "Clothing",
  "Accessories",
  "ID & Cards",
  "Keys",
  "Bags",
  "Other",
];

const EDIT_FIELDS = [
  { name: "foundItemName", label: "Item name", full: true },
  { name: "category", label: "Category", list: "fr-categories" },
  { name: "color", label: "Color" },
  { name: "brand", label: "Brand" },
  { name: "foundDate", label: "Date found", type: "date" },
  { name: "location", label: "Where was it found?", full: true },
];

const TEXT_KEYS = ["foundItemName", "category", "color", "brand", "location"];

const dateOnly = (value) => String(value ?? "").slice(0, 10);

const formatDate = (value) => {
  if (!value) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

// Today's date in the user's local time zone (YYYY-MM-DD)
const todayLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split("T")[0];
};

// Show the server's plain-text reason for 400, 403, 404 and 409; a generic text otherwise
const serverMessage = (err, fallback) => {
  const status = err?.response?.status;
  const data = err?.response?.data;
  if (
    [400, 403, 404, 409].includes(status) &&
    typeof data === "string" &&
    data.trim() &&
    !data.trim().startsWith("<")
  ) {
    return data;
  }
  return fallback;
};

const FoundItemsReport = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | returned

  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState("");

  const loadItems = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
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

  // Close the edit dialog with Escape and stop the page behind it from scrolling
  useEffect(() => {
    if (!editing) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !editSaving) setEditing(null);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [editing, editSaving]);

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

  // ---------- Edit ----------
  const openEdit = (item) => {
    setNotice("");
    setActionError("");
    setPendingDeleteId(null);
    setEditError("");
    setEditErrors({});
    setEditForm({
      foundItemName: item.foundItemName || "",
      category: item.category || "",
      color: item.color || "",
      brand: item.brand || "",
      location: item.location || "",
      foundDate: dateOnly(item.foundDate),
    });
    setEditing(item);
  };

  const closeEdit = () => {
    if (!editSaving) setEditing(null);
  };

  const onEditChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
    if (editErrors[name]) setEditErrors((prev) => ({ ...prev, [name]: "" }));
    setEditError("");
  };

  const editChanged =
    !!editing &&
    (TEXT_KEYS.some((k) => String(editForm[k] ?? "").trim() !== String(editing[k] ?? "")) ||
      String(editForm.foundDate ?? "") !== dateOnly(editing.foundDate));

  const saveEdit = async (e) => {
    e.preventDefault();

    const values = {};
    TEXT_KEYS.forEach((k) => {
      values[k] = String(editForm[k] ?? "").trim();
    });
    values.foundDate = String(editForm.foundDate ?? "");

    const errs = {};
    const labels = {
      foundItemName: "Item name",
      category: "Category",
      color: "Color",
      brand: "Brand",
      location: "Location",
    };
    TEXT_KEYS.forEach((k) => {
      if (!values[k]) errs[k] = `${labels[k]} is required`;
      else if (values[k].length > MAX_TEXT) errs[k] = `${labels[k]} is too long`;
    });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.foundDate)) errs.foundDate = "Enter a valid date";
    else if (values.foundDate > todayLocal()) errs.foundDate = "The date can't be in the future";

    setEditErrors(errs);
    if (Object.keys(errs).length) return;

    const id = editing.foundItemId;
    setEditSaving(true);
    setEditError("");
    try {
      const res = await updateFoundItem({ foundItemId: id, ...values });
      const saved =
        res.data && typeof res.data === "object" ? res.data : { foundItemId: id, ...values };
      setItems((prev) => prev.map((i) => (i.foundItemId === id ? { ...i, ...saved } : i)));
      setNotice(`Item ${id} was updated.`);
      setEditing(null);
    } catch (err) {
      console.error("Update found item error:", err);
      const status = err?.response?.status;
      setEditError(
        serverMessage(
          err,
          "We couldn't save your changes. The server may be waking up, so please wait a minute and try again."
        )
      );
      if (status === 404 || status === 409) loadItems(false);
    } finally {
      setEditSaving(false);
    }
  };

  // ---------- Delete ----------
  const handleDelete = async (id) => {
    setDeletingId(id);
    setActionError("");
    setNotice("");
    try {
      await deleteFoundItemById(id);
      setItems((prev) => prev.filter((i) => i.foundItemId !== id));
      setPendingDeleteId(null);
      setNotice(`Item ${id} was deleted.`);
    } catch (err) {
      console.error("Delete found item error:", err);
      const status = err?.response?.status;
      setActionError(
        serverMessage(
          err,
          `We couldn't delete item ${id}. Please check your connection and try again.`
        )
      );
      setPendingDeleteId(null);
      if (status === 404 || status === 409) loadItems(false);
    } finally {
      setDeletingId(null);
    }
  };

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
              : "The found items you have reported. You can edit or delete a report until it is matched."}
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

        {notice && (
          <div className="fr-success" role="status">
            <FiCheckCircle /> {notice}
          </div>
        )}
        {actionError && (
          <div className="fr-alert" role="alert">
            {actionError}
          </div>
        )}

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
              <button type="button" className="fr-retry" onClick={() => loadItems()}>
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
              <table className="fr-table rt">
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
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const id = item.foundItemId;
                    const canChange = !item.status;
                    const confirming = pendingDeleteId === id;
                    const deleting = deletingId === id;
                    return (
                      <tr key={id}>
                        <td data-label="ID" className="fr-mono">{id}</td>
                        <td data-label="Item" className="fr-strong">
                          {item.foundItemName}
                          <ItemPhoto itemId={id} canEdit={canChange || isAdmin} />
                        </td>
                        <td data-label="Category">{item.category}</td>
                        <td data-label="Color">{item.color}</td>
                        <td data-label="Brand">{item.brand}</td>
                        <td data-label="Location">{item.location}</td>
                        <td data-label="Date found" className="fr-nowrap">{formatDate(item.foundDate)}</td>
                        {isAdmin && <td data-label="Reported by">{item.username}</td>}
                        <td data-label="Status">
                          <span className={`fr-pill ${item.status ? "fr-pill-ok" : "fr-pill-wait"}`}>
                            {item.status ? "Returned" : "Not returned"}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="fr-actions">
                            {canChange && !confirming && (
                              <>
                                <button
                                  type="button"
                                  className="fr-icon-btn"
                                  title="Edit"
                                  aria-label={`Edit item ${id}`}
                                  disabled={deletingId !== null}
                                  onClick={() => openEdit(item)}
                                >
                                  <FiEdit2 />
                                </button>
                                <button
                                  type="button"
                                  className="fr-icon-btn fr-icon-danger"
                                  title="Delete"
                                  aria-label={`Delete item ${id}`}
                                  disabled={deletingId !== null}
                                  onClick={() => {
                                    setNotice("");
                                    setActionError("");
                                    setPendingDeleteId(id);
                                  }}
                                >
                                  <FiTrash2 />
                                </button>
                              </>
                            )}

                            {canChange && confirming && (
                              <div className="fr-confirm">
                                <button
                                  type="button"
                                  className="fr-confirm-btn"
                                  disabled={deleting}
                                  onClick={() => handleDelete(id)}
                                >
                                  {deleting ? (
                                    <>
                                      <span className="fr-spinner-sm" /> Deleting
                                    </>
                                  ) : (
                                    "Delete"
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="fr-cancel-btn"
                                  disabled={deleting}
                                  onClick={() => setPendingDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            )}

                            {!canChange && (
                              <span className="fr-locked" title="Matched items can't be changed">
                                <FiLock /> Locked
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {editing && (
        <div
          className="fr-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeEdit();
          }}
        >
          <div className="fr-dialog" role="dialog" aria-modal="true" aria-labelledby="fr-edit-title">
            <div className="fr-dialog-head">
              <div>
                <h2 id="fr-edit-title" className="fr-dialog-title">Edit found item</h2>
                <p className="fr-dialog-sub">Item {editing.foundItemId}</p>
              </div>
              <button type="button" className="fr-close" onClick={closeEdit} aria-label="Close">
                <FiX />
              </button>
            </div>

            <form onSubmit={saveEdit} noValidate>
              <div className="fr-dialog-body">
                <div className="fr-grid">
                  {EDIT_FIELDS.map((f, index) => {
                    const isDate = f.type === "date";
                    return (
                      <div className={`fr-field ${f.full ? "fr-full" : ""}`} key={f.name}>
                        <label className="fr-label" htmlFor={`fr-edit-${f.name}`}>{f.label}</label>
                        <input
                          id={`fr-edit-${f.name}`}
                          name={f.name}
                          type={f.type || "text"}
                          list={f.list}
                          maxLength={isDate ? undefined : MAX_TEXT}
                          max={isDate ? todayLocal() : undefined}
                          autoFocus={index === 0}
                          className={`fr-input ${editErrors[f.name] ? "fr-invalid" : ""}`}
                          value={editForm[f.name] ?? ""}
                          onChange={onEditChange}
                        />
                        {editErrors[f.name] && <p className="fr-error">{editErrors[f.name]}</p>}
                      </div>
                    );
                  })}
                </div>

                <datalist id="fr-categories">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>

                {editError && <div className="fr-alert" role="alert">{editError}</div>}
              </div>

              <div className="fr-dialog-actions">
                <button type="button" className="fr-btn-ghost" onClick={closeEdit} disabled={editSaving}>
                  Cancel
                </button>
                <button type="submit" className="fr-btn" disabled={editSaving || !editChanged}>
                  {editSaving ? (
                    <>
                      <span className="fr-spinner-sm" /> Saving...
                    </>
                  ) : (
                    "Save changes"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FoundItemsReport;