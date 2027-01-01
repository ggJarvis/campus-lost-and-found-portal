import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";

// Shrinks the picture in the browser to a JPEG of at most 1000px
const shrink = async (file) => {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.7));
};

export const uploadPhoto = async (itemId, file) => {
  const blob = await shrink(file);
  await axios.put(`/lostfound/photo/${itemId}`, blob, { headers: { "Content-Type": "image/jpeg" } });
};

const overlay = {
  position: "fixed", inset: 0, zIndex: 1050, background: "rgba(0,0,0,.85)",
  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
  gap: 12, padding: 16,
};

const ItemPhoto = ({ itemId, canEdit }) => {
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState(0);
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState("");
  const url = `/lostfound/photo/${itemId}`;
  const src = `${url}?v=${version}`;

  const close = () => {
    setOpen(false);
    setMessage("");
  };

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const run = async (action, done) => {
    setMessage("Please wait...");
    try {
      await action();
      setMessage(done);
      setMissing(false);
      setVersion((v) => v + 1);
    } catch (err) {
      const data = err?.response?.data;
      setMessage(typeof data === "string" && data ? data : "That didn't work. Try another photo.");
    }
  };

  const upload = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) run(() => uploadPhoto(itemId, file), "Photo saved.");
  };

  const picker = (label) => (
    <label className="btn btn-light btn-sm mb-0">
      {label}
      <input type="file" accept="image/*" hidden onChange={upload} />
    </label>
  );

  return (
    <>
      {!missing && (
        <button type="button" onClick={() => setOpen(true)} aria-label={`View photo of item ${itemId}`}
          style={{ border: 0, background: "none", padding: 0, marginLeft: 10, cursor: "zoom-in", verticalAlign: "middle" }}>
          <img src={src} alt="" loading="lazy" onError={() => { setMissing(true); setOpen(false); }}
            style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 8 }} />
        </button>
      )}
      {missing && canEdit && (
        <div>
          {picker("Add photo")}
          {message && <small className="d-block">{message}</small>}
        </div>
      )}
      {open && !missing && createPortal(
        <div style={overlay} role="dialog" aria-modal="true" onClick={close}>
          <img src={src} alt={`Item ${itemId}`} onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "100%", maxHeight: "80vh", objectFit: "contain" }} />
          <div onClick={(e) => e.stopPropagation()} className="d-flex gap-2 flex-wrap justify-content-center">
            {canEdit && picker("Replace")}
            {canEdit && (
              <button type="button" className="btn btn-danger btn-sm"
                onClick={() => run(() => axios.delete(url), "Photo removed.")}>
                Remove
              </button>
            )}
            <button type="button" className="btn btn-light btn-sm" onClick={close}>Close</button>
          </div>
          {message && <small style={{ color: "#fff" }}>{message}</small>}
        </div>,
        document.body
      )}
    </>
  );
};

export default ItemPhoto;
