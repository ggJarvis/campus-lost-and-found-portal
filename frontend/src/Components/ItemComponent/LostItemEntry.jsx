import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiPackage,
  FiGrid,
  FiDroplet,
  FiTag,
  FiMapPin,
  FiCalendar,
  FiCheckCircle,
} from "react-icons/fi";
import { getUserId } from "../../Services/LoginService";
import { generateId, saveLostItem } from "../../Services/LostItemService";
import "./LostItemEntry.css";
import { uploadPhoto } from "./ItemPhoto";

const emptyForm = {
  lostItemId: "",
  lostItemName: "",
  color: "",
  brand: "",
  category: "",
  location: "",
  username: "",
  lostDate: new Date(),
  status: false,
};

// Today's date in the user's local time zone (YYYY-MM-DD)
const todayLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().split("T")[0];
};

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

const fields = [
  { name: "lostItemName", label: "Item name", icon: <FiPackage />, placeholder: "e.g. Black backpack", full: true },
  { name: "category", label: "Category", icon: <FiGrid />, placeholder: "Select or type a category", list: "lf-categories" },
  { name: "color", label: "Color", icon: <FiDroplet />, placeholder: "e.g. Navy blue" },
  { name: "brand", label: "Brand", icon: <FiTag />, placeholder: "e.g. Wildcraft" },
  { name: "lostDate", label: "Date lost", icon: <FiCalendar />, type: "date" },
  { name: "location", label: "Where did you lose it?", icon: <FiMapPin />, placeholder: "e.g. Library, 2nd floor", full: true },
];

const LostItemEntry = () => {
  const navigate = useNavigate();
  const [lostItem, setLostItem] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const [newId, setNewId] = useState("");
  const [ldate, setLdate] = useState(todayLocal());
  const [photo, setPhoto] = useState(null);
  const [photoKey, setPhotoKey] = useState(0);
  const [userId, setUserId] = useState("");

  const initForm = async () => {
    try {
      setLoadError("");
      const [idRes, userRes] = await Promise.all([generateId(), getUserId()]);
      setNewId(idRes.data);
      setUserId(userRes.data);
    } catch (err) {
      console.error("Form init error:", err);
      setLoadError(
        "We couldn't load the form details. The server may be waking up, so please wait a minute and try again."
      );
    }
  };

  useEffect(() => {
    initForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onChangeHandler = (e) => {
    setSuccessMsg("");
    setSubmitError("");
    const { name, value } = e.target;
    setLostItem((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const onDateChange = (e) => {
    setSuccessMsg("");
    setSubmitError("");
    setLdate(e.target.value);
  };

  const clearFields = () => {
    setPhoto(null);
    setPhotoKey((k) => k + 1);
    setLostItem(emptyForm);
    setErrors({});
    setLdate(todayLocal());
  };

  const resetForm = async () => {
    clearFields();
    setSuccessMsg("");
    setSubmitError("");
    await initForm();
  };

  const lostItemSubmit = async () => {
    const submittedId = newId;
    const submitData = {
      ...lostItem,
      lostItemId: newId,
      username: userId,
      lostDate: ldate,
    };

    setSaving(true);
    setSubmitError("");
    setSuccessMsg("");
    try {
      const res = await saveLostItem(submitData);
      const savedId = typeof res?.data === "string" && res.data ? res.data : submittedId;
      let photoNote = "";
      if (photo) {
        try {
          await uploadPhoto(savedId, photo);
        } catch {
          photoNote = " The photo didn't upload, so add it from your report page.";
        }
      }
      clearFields();
      await initForm();
      setSuccessMsg(`Your lost item (ID ${savedId}) was submitted successfully.` + photoNote);
    } catch (err) {
      console.error("Save error:", err);
      const data = err?.response?.data;
      setSubmitError(
        err?.response?.status === 400 && typeof data === "string"
          ? data
          : "We couldn't submit your item. The server may be waking up, so please wait a minute and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleValidation = (e) => {
    e.preventDefault();
    const temp = {};
    let valid = true;

    if (!lostItem.lostItemName.trim()) { temp.lostItemName = "Item name is required"; valid = false; }
    if (!lostItem.category.trim()) { temp.category = "Category is required"; valid = false; }
    if (!lostItem.color.trim()) { temp.color = "Color is required"; valid = false; }
    if (!lostItem.brand.trim()) { temp.brand = "Brand is required"; valid = false; }
    if (!lostItem.location.trim()) { temp.location = "Location is required"; valid = false; }

    setErrors(temp);
    if (valid) lostItemSubmit();
  };

  return (
    <div className="lf-page">
      {/* Top bar */}
      <header className="lf-topbar">
        <div className="lf-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="lf-logo"
          />
          <button type="button" className="lf-back" onClick={() => navigate("/StudentMenu")}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="lf-main">
        <div className="lf-card">
          <div className="lf-card-head">
            <div>
              <div className="lf-rule" />
              <h1 className="lf-title">Report a lost item</h1>
              <p className="lf-subtitle">
                The more detail you give, the easier it is to match your item.
              </p>
            </div>
            <div className="lf-id">
              <span className="lf-id-label">Item ID</span>
              <span className="lf-id-value">{newId || "..."}</span>
            </div>
          </div>

          <form className="lf-form" onSubmit={handleValidation} noValidate>
            <div className="lf-grid">
              {fields.map((f) => {
                const isDate = f.name === "lostDate";
                return (
                  <div className={`lf-field ${f.full ? "lf-full" : ""}`} key={f.name}>
                    <label className="lf-label" htmlFor={f.name}>{f.label}</label>
                    <div className="lf-input-wrap">
                      <span className="lf-input-icon">{f.icon}</span>
                      <input
                        id={f.name}
                        name={f.name}
                        type={f.type || "text"}
                        list={f.list}
                        placeholder={f.placeholder}
                        max={isDate ? todayLocal() : undefined}
                        className={`lf-input ${errors[f.name] ? "lf-invalid" : ""}`}
                        value={isDate ? ldate : lostItem[f.name]}
                        onChange={isDate ? onDateChange : onChangeHandler}
                      />
                    </div>
                    {errors[f.name] && <p className="lf-error">{errors[f.name]}</p>}
                  </div>
                );
              })}
            </div>

            <datalist id="lf-categories">
              {CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>

            <div style={{ margin: "16px 0" }}>
              <label htmlFor="photo">Photo (optional)</label>
              <input key={photoKey} id="photo" type="file" accept="image/*" className="form-control"
                onChange={(e) => setPhoto(e.target.files[0] || null)} />
            </div>

            {loadError && <div className="lf-alert" role="alert">{loadError}</div>}
            {submitError && <div className="lf-alert" role="alert">{submitError}</div>}
            {successMsg && (
              <div className="lf-success" role="status">
                <FiCheckCircle /> {successMsg}
              </div>
            )}

            <div className="lf-actions">
              <button type="submit" className="lf-btn" disabled={saving || !newId}>
                {saving ? (
                  <>
                    <span className="lf-spinner" /> Submitting...
                  </>
                ) : (
                  "Submit lost item"
                )}
              </button>
              <button type="button" className="lf-btn-ghost" onClick={resetForm} disabled={saving}>
                Clear form
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default LostItemEntry;