import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./LoginPageV2.css";

const ForgotPassword = () => {
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim()) return setMessage("Username is required.");
    setLoading(true);
    try {
      const res = await axios.post("/lostfound/forgot-password", { username });
      setMessage(`${res.data} Check your spam folder too.`);
    } catch {
      setMessage("We couldn't reach the server. Please try again in a minute.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lp-page" style={{ display: "block" }}>
      <main className="lp-form-side">
        <div className="lp-card">
          <h2 className="lp-title">Forgot password</h2>
          <p className="lp-subtitle">Enter your username and we'll email you a reset link.</p>
          <form onSubmit={submit} noValidate>
            <div className="lp-field">
              <label className="lp-label" htmlFor="username">Username</label>
              <input id="username" className="lp-input" value={username}
                autoComplete="username" onChange={(e) => setUsername(e.target.value)} />
            </div>
            {message && <p role="status">{message}</p>}
            <button type="submit" className="lp-btn" disabled={loading}>
              {loading ? "Sending..." : "Send reset link"}
            </button>
          </form>
          <p className="lp-register"><Link to="/">Back to sign in</Link></p>
        </div>
      </main>
    </div>
  );
};

export default ForgotPassword;
