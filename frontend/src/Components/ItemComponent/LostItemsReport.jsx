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
  FiEdit2,
  FiTrash2,
  FiLock,
  FiX,
} from "react-icons/fi";
import {
  getAllLostItems,
  getLostItemsByUsername,
  updateLostItem,
  deleteLostItemById,
} from "../../Services/LostItemService";
import { getRole } from "../../Services/LoginService";
import "./LostItemsReport.css";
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
  { name: "lostItemName", label: "Item name", full: true },
  { name: "category", label: "Category", list: "lr-categories" },
  { name: "color", label: "Color" },
  { name: "brand", label: "Brand" },
  { name: "lostDate", label: "Date lost", type: "date" },
  { name: "location", label: "Where was it lost?", full: true },
];

const TEXT_KEYS = ["lostItemName", "category", "color", "brand", "location"];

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

const LostItemsReport = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | found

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

  // ---------- Edit ----------
  const openEdit = (item) => {
    setNotice("");
    setActionError("");
    setPendingDeleteId(null);
    setEditError("");
    setEditErrors({});
    setEditForm({
      lostItemName: item.lostItemName || "",
      category: item.category || "",
      color: item.color || "",
      brand: item.brand || "",
      location: item.location || "",
      lostDate: dateOnly(item.lostDate),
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
      String(editForm.lostDate ?? "") !== dateOnly(editing.lostDate));

  const saveEdit = async (e) => {
    e.preventDefault();

    const values = {};
    TEXT_KEYS.forEach((k) => {
      values[k] = String(editForm[k] ?? "").trim();
    });
    values.lostDate = String(editForm.lostDate ?? "");

    const errs = {};
    const labels = {
      lostItemName: "Item name",
      category: "Category",
      color: "Color",
      brand: "Brand",
      location: "Location",
    };
    TEXT_KEYS.forEach((k) => {
      if (!values[k]) errs[k] = `${labels[k]} is required`;
      else if (values[k].length > MAX_TEXT) errs[k] = `${labels[k]} is too long`;
    });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.lostDate)) errs.lostDate = "Enter a valid date";
    else if (values.lostDate > todayLocal()) errs.lostDate = "The date can't be in the future";

    setEditErrors(errs);
    if (Object.keys(errs).length) return;

    const id = editing.lostItemId;
    setEditSaving(true);
    setEditError("");
    try {
      const res = await updateLostItem({ lostItemId: id, ...values });
      const saved =
        res.data && typeof res.data === "object" ? res.data : { lostItemId: id, ...values };
      setItems((prev) => prev.map((i) => (i.lostItemId === id ? { ...i, ...saved } : i)));
      setNotice(`Item ${id} was updated.`);
      setEditing(null);
    } catch (err) {
      console.error("Update lost item error:", err);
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
      await deleteLostItemById(id);
      setItems((prev) => prev.filter((i) => i.lostItemId !== id));
      setPendingDeleteId(null);
      setNotice(`Item ${id} was deleted.`);
    } catch (err) {
      console.error("Delete lost item error:", err);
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
              : "The lost items you have reported. You can edit or delete a report until it is matched."}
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

        {notice && (
          <div className="lr-success" role="status">
            <FiCheckCircle /> {notice}
          </div>
        )}
        {actionError && (
          <div className="lr-alert" role="alert">
            {actionError}
          </div>
        )}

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
              <button type="button" className="lr-retry" onClick={() => loadItems()}>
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
              <table className="lr-table rt">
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
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const id = item.lostItemId;
                    const canChange = !item.status;
                    const confirming = pendingDeleteId === id;
                    const deleting = deletingId === id;
                    return (
                      <tr key={id}>
                        <td data-label="ID" className="lr-mono">{id}</td>
                        <td data-label="Item" className="lr-strong">
                          {item.lostItemName}
                          <ItemPhoto itemId={id} canEdit={canChange || isAdmin} />
                        </td>
                        <td data-label="Category">{item.category}</td>
                        <td data-label="Color">{item.color}</td>
                        <td data-label="Brand">{item.brand}</td>
                        <td data-label="Location">{item.location}</td>
                        <td data-label="Date lost" className="lr-nowrap">{formatDate(item.lostDate)}</td>
                        {isAdmin && <td data-label="Reported by">{item.username}</td>}
                        <td data-label="Status">
                          <span className={`lr-pill ${item.status ? "lr-pill-ok" : "lr-pill-wait"}`}>
                            {item.status ? "Found" : "Not found"}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="lr-actions">
                            {isAdmin && canChange && (
                              <button
                                type="button"
                                className="lr-match-btn"
                                onClick={() => openSmartMatch(id)}
                              >
                                <FiZap /> Smart match
                              </button>
                            )}

                            {canChange && !confirming && (
                              <>
                                <button
                                  type="button"
                                  className="lr-icon-btn"
                                  title="Edit"
                                  aria-label={`Edit item ${id}`}
                                  disabled={deletingId !== null}
                                  onClick={() => openEdit(item)}
                                >
                                  <FiEdit2 />
                                </button>
                                <button
                                  type="button"
                                  className="lr-icon-btn lr-icon-danger"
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
                              <div className="lr-confirm">
                                <button
                                  type="button"
                                  className="lr-confirm-btn"
                                  disabled={deleting}
                                  onClick={() => handleDelete(id)}
                                >
                                  {deleting ? (
                                    <>
                                      <span className="lr-spinner-sm" /> Deleting
                                    </>
                                  ) : (
                                    "Delete"
                                  )}
                                </button>
                                <button
                                  type="button"
                                  className="lr-cancel-btn"
                                  disabled={deleting}
                                  onClick={() => setPendingDeleteId(null)}
                                >
                                  Cancel
                                </button>
                              </div>
                            )}

                            {!canChange && (
                              <span className="lr-locked" title="Matched items can't be changed">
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
          className="lr-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeEdit();
          }}
        >
          <div className="lr-dialog" role="dialog" aria-modal="true" aria-labelledby="lr-edit-title">
            <div className="lr-dialog-head">
              <div>
                <h2 id="lr-edit-title" className="lr-dialog-title">Edit lost item</h2>
                <p className="lr-dialog-sub">Item {editing.lostItemId}</p>
              </div>
              <button type="button" className="lr-close" onClick={closeEdit} aria-label="Close">
                <FiX />
              </button>
            </div>

            <form onSubmit={saveEdit} noValidate>
              <div className="lr-dialog-body">
                <div className="lr-grid">
                  {EDIT_FIELDS.map((f, index) => {
                    const isDate = f.type === "date";
                    return (
                      <div className={`lr-field ${f.full ? "lr-full" : ""}`} key={f.name}>
                        <label className="lr-label" htmlFor={`lr-edit-${f.name}`}>{f.label}</label>
                        <input
                          id={`lr-edit-${f.name}`}
                          name={f.name}
                          type={f.type || "text"}
                          list={f.list}
                          maxLength={isDate ? undefined : MAX_TEXT}
                          max={isDate ? todayLocal() : undefined}
                          autoFocus={index === 0}
                          className={`lr-input ${editErrors[f.name] ? "lr-invalid" : ""}`}
                          value={editForm[f.name] ?? ""}
                          onChange={onEditChange}
                        />
                        {editErrors[f.name] && <p className="lr-error">{editErrors[f.name]}</p>}
                      </div>
                    );
                  })}
                </div>

                <datalist id="lr-categories">
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>

                {editError && <div className="lr-alert" role="alert">{editError}</div>}
              </div>

              <div className="lr-dialog-actions">
                <button type="button" className="lr-btn-ghost" onClick={closeEdit} disabled={editSaving}>
                  Cancel
                </button>
                <button type="submit" className="lr-btn" disabled={editSaving || !editChanged}>
                  {editSaving ? (
                    <>
                      <span className="lr-spinner-sm" /> Saving...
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

export default LostItemsReport;