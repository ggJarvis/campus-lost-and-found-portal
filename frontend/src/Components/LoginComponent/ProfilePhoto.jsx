import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";

const URL = "/lostfound/profile-photo";

// Crops the centre square and shrinks it to a 400px JPEG data URL
export const toSquare = async (file) => {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(400, side);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side,
    0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
};

const round = { width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" };

const overlay = {
  position: "fixed", inset: 0, zIndex: 1050, background: "rgba(0,0,0,.85)",
  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
  gap: 12, padding: 16,
};

// The profile circle: click the photo to view, change or remove it
const ProfilePhoto = ({ className, initials }) => {
  const [version, setVersion] = useState(0);
  const [missing, setMissing] = useState(false);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const src = `${URL}?v=${version}`;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setMessage("");
  };

  const run = async (action) => {
    setMessage("Please wait...");
    try {
      await action();
      setMessage("");
      setMissing(false);
      setVersion((v) => v + 1);
    } catch {
      setMessage("That didn't work. Try another photo.");
    }
  };

  const upload = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    run(async () => {
      const blob = await (await fetch(await toSquare(file))).blob();
      await axios.put(URL, blob, { headers: { "Content-Type": "image/jpeg" } });
    });
  };

  const fileInput = <input type="file" accept="image/*" hidden onChange={upload} />;

  return (
    <>
      {missing ? (
        <label className={className} style={{ cursor: "pointer" }} title="Add photo">
          {initials}
          {fileInput}
        </label>
      ) : (
        <button type="button" className={className} onClick={() => setOpen(true)}
          aria-label="View profile photo" style={{ padding: 0, overflow: "hidden", cursor: "zoom-in" }}>
          <img src={src} alt="Your profile" style={round}
            onError={() => { setMissing(true); setOpen(false); }} />
        </button>
      )}
      {missing && <small className="mb-2">Click the circle to add a photo</small>}
      {!open && message && <small>{message}</small>}

      {open && !missing && createPortal(
        <div style={overlay} role="dialog" aria-modal="true" onClick={close}>
          <img src={src} alt="Your profile" onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: "100%", maxHeight: "80vh" }} />
          <div className="d-flex gap-2" onClick={(e) => e.stopPropagation()}>
            <label className="btn btn-light btn-sm mb-0">
              Change
              {fileInput}
            </label>
            <button type="button" className="btn btn-danger btn-sm"
              onClick={() => run(() => axios.delete(URL))}>
              Remove
            </button>
            <button type="button" className="btn btn-light btn-sm" onClick={close}>Close</button>
          </div>
          {message && <small style={{ color: "#fff" }}>{message}</small>}
        </div>,
        document.body
      )}
    </>
  );
};

export default ProfilePhoto;
