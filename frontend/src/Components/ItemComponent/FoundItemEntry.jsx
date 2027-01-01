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
import { generateId, saveFoundItem } from "../../Services/FoundItemService";
import "./FoundItemEntry.css";
import { uploadPhoto } from "./ItemPhoto";

const emptyForm = {
  foundItemId: "",
  foundItemName: "",
  color: "",
  brand: "",
  category: "",
  location: "",
  username: "",
  foundDate: "",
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
  { name: "foundItemName", label: "Item name", icon: <FiPackage />, placeholder: "e.g. Black backpack", full: true },
  { name: "category", label: "Category", icon: <FiGrid />, placeholder: "Select or type a category", list: "ff-categories" },
  { name: "color", label: "Color", icon: <FiDroplet />, placeholder: "e.g. Navy blue" },
  { name: "brand", label: "Brand", icon: <FiTag />, placeholder: "e.g. Wildcraft" },
  { name: "foundDate", label: "Date found", icon: <FiCalendar />, type: "date" },
  { name: "location", label: "Where did you find it?", icon: <FiMapPin />, placeholder: "e.g. Library, 2nd floor", full: true },
];

const FoundItemEntry = () => {
  const navigate = useNavigate();
  const [foundItem, setFoundItem] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);

  const [newId, setNewId] = useState("");
  const [fdate, setFdate] = useState(todayLocal());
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
    setFoundItem((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const onDateChange = (e) => {
    setSuccessMsg("");
    setSubmitError("");
    setFdate(e.target.value);
  };

  const clearFields = () => {
    setPhoto(null);
    setPhotoKey((k) => k + 1);
    setFoundItem(emptyForm);
    setErrors({});
    setFdate(todayLocal());
  };

  const resetForm = async () => {
    clearFields();
    setSuccessMsg("");
    setSubmitError("");
    await initForm();
  };

  const foundItemSubmit = async () => {
    const submittedId = newId;
    const submitData = {
      ...foundItem,
      foundItemId: newId,
      username: userId,
      foundDate: fdate,
    };

    setSaving(true);
    setSubmitError("");
    setSuccessMsg("");
    try {
      const res = await saveFoundItem(submitData);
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
      setSuccessMsg(`The found item (ID ${savedId}) was submitted successfully.` + photoNote);
    } catch (err) {
      console.error("Save error:", err);
      const data = err?.response?.data;
      setSubmitError(
        err?.response?.status === 400 && typeof data === "string"
          ? data
          : "We couldn't submit this item. The server may be waking up, so please wait a minute and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleValidation = (e) => {
    e.preventDefault();
    const temp = {};
    let valid = true;

    if (!foundItem.foundItemName.trim()) { temp.foundItemName = "Item name is required"; valid = false; }
    if (!foundItem.category.trim()) { temp.category = "Category is required"; valid = false; }
    if (!foundItem.color.trim()) { temp.color = "Color is required"; valid = false; }
    if (!foundItem.brand.trim()) { temp.brand = "Brand is required"; valid = false; }
    if (!foundItem.location.trim()) { temp.location = "Location is required"; valid = false; }

    setErrors(temp);
    if (valid) foundItemSubmit();
  };

  return (
    <div className="ff-page">
      {/* Top bar */}
      <header className="ff-topbar">
        <div className="ff-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="ff-logo"
          />
          <button type="button" className="ff-back" onClick={() => navigate("/StudentMenu")}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="ff-main">
        <div className="ff-card">
          <div className="ff-card-head">
            <div>
              <div className="ff-rule" />
              <h1 className="ff-title">Report a found item</h1>
              <p className="ff-subtitle">
                Thank you for helping. Describe the item so its owner can recognise it.
              </p>
            </div>
            <div className="ff-id">
              <span className="ff-id-label">Item ID</span>
              <span className="ff-id-value">{newId || "..."}</span>
            </div>
          </div>

          <form className="ff-form" onSubmit={handleValidation} noValidate>
            <div className="ff-grid">
              {fields.map((f) => {
                const isDate = f.name === "foundDate";
                return (
                  <div className={`ff-field ${f.full ? "ff-full" : ""}`} key={f.name}>
                    <label className="ff-label" htmlFor={f.name}>{f.label}</label>
                    <div className="ff-input-wrap">
                      <span className="ff-input-icon">{f.icon}</span>
                      <input
                        id={f.name}
                        name={f.name}
                        type={f.type || "text"}
                        list={f.list}
                        placeholder={f.placeholder}
                        max={isDate ? todayLocal() : undefined}
                        className={`ff-input ${errors[f.name] ? "ff-invalid" : ""}`}
                        value={isDate ? fdate : foundItem[f.name]}
                        onChange={isDate ? onDateChange : onChangeHandler}
                      />
                    </div>
                    {errors[f.name] && <p className="ff-error">{errors[f.name]}</p>}
                  </div>
                );
              })}
            </div>

            <datalist id="ff-categories">
              {CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>

            <div style={{ margin: "16px 0" }}>
              <label htmlFor="photo">Photo (optional)</label>
              <input key={photoKey} id="photo" type="file" accept="image/*" className="form-control"
                onChange={(e) => setPhoto(e.target.files[0] || null)} />
            </div>

            {loadError && <div className="ff-alert" role="alert">{loadError}</div>}
            {submitError && <div className="ff-alert" role="alert">{submitError}</div>}
            {successMsg && (
              <div className="ff-success" role="status">
                <FiCheckCircle /> {successMsg}
              </div>
            )}

            <div className="ff-actions">
              <button type="submit" className="ff-btn" disabled={saving || !newId}>
                {saving ? (
                  <>
                    <span className="ff-spinner" /> Submitting...
                  </>
                ) : (
                  "Submit found item"
                )}
              </button>
              <button type="button" className="ff-btn-ghost" onClick={resetForm} disabled={saving}>
                Clear form
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default FoundItemEntry;