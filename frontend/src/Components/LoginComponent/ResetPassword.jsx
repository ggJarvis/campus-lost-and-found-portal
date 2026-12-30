import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import axios from "axios";
import "./LoginPageV2.css";

const ResetPassword = () => {
  const token = useLocation().hash.slice(1);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return setMessage("The passwords don't match.");
    setLoading(true);
    try {
      const res = await axios.post("/lostfound/reset-password", { token, newPassword: password });
      setMessage(res.data);
      setDone(true);
    } catch (err) {
      const data = err?.response?.data;
      setMessage(typeof data === "string" && data ? data : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const field = (id, label, value, set) => (
    <div className="lp-field">
      <label className="lp-label" htmlFor={id}>{label}</label>
      <input id={id} type="password" className="lp-input" value={value}
        autoComplete="new-password" onChange={(e) => set(e.target.value)} />
    </div>
  );

  return (
    <div className="lp-page" style={{ display: "block" }}>
      <main className="lp-form-side">
        <div className="lp-card">
          <h2 className="lp-title">Set a new password</h2>
          <p className="lp-subtitle">Use 8 to 64 characters.</p>
          {!done && (
            <form onSubmit={submit} noValidate>
              {field("password", "New password", password, setPassword)}
              {field("confirm", "Confirm password", confirm, setConfirm)}
              {message && <p role="alert">{message}</p>}
              <button type="submit" className="lp-btn" disabled={loading}>
                {loading ? "Saving..." : "Save password"}
              </button>
            </form>
          )}
          {done && <p role="status">{message}</p>}
          <p className="lp-register"><Link to="/">Back to sign in</Link></p>
        </div>
      </main>
    </div>
  );
};

export default ResetPassword;
