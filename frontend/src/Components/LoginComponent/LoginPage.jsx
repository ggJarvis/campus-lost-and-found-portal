import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiUser,
  FiLock,
  FiEye,
  FiEyeOff,
  FiSearch,
  FiPackage,
  FiCheckCircle,
  FiCompass,
} from "react-icons/fi";
import { validateUser } from "../../Services/LoginService";
import "./LoginPageV2.css";

const LoginPage = () => {
  const navigate = useNavigate();
  const [errors, setErrors] = useState({});
  const [loginData, setLoginData] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const onChangeHandler = (e) => {
    const { name, value } = e.target;
    setLoginData({ ...loginData, [name]: value });
    if (loginError) setLoginError("");
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  };

  const validateLogin = async () => {
    setLoading(true);
    setLoginError("");
    try {
      const response = await validateUser(loginData.username, loginData.password);
      const role = String(response?.data ?? "");

      if (role === "Admin") {
        navigate("/AdminMenu");
      } else if (role === "Student") {
        navigate("/StudentMenu");
      } else {
        setLoginError("Invalid username or password.");
      }
    } catch (err) {
      console.error("Login error:", err);
      const status = err?.response?.status;
      if (status && status < 500) {
        setLoginError("Invalid username or password.");
      } else {
        setLoginError(
          "We couldn't reach the server. It may be waking up, so please wait a minute and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleValidation = (e) => {
    e.preventDefault();
    const tempErrors = {};
    let isValid = true;

    if (!loginData.username.trim()) {
      tempErrors.username = "Username is required";
      isValid = false;
    }
    if (!loginData.password.trim()) {
      tempErrors.password = "Password is required";
      isValid = false;
    }

    setErrors(tempErrors);
    if (isValid) validateLogin();
  };

  return (
    <div className="lp-page">
      {/* Left: brand panel */}
      <aside className="lp-brand">
        <div className="lp-wordmark">
          <FiCompass />
          <span>Campus Compass</span>
        </div>

        <div className="lp-hero">
          <div className="lp-rule" />
          <h1 className="lp-headline">
            Lost something on campus? We'll help you find it.
          </h1>
          <p className="lp-sub">
            A single place for students and staff to report lost items, browse
            found items and return belongings to their owners.
          </p>

          <ul className="lp-steps">
            <li className="lp-step">
              <FiPackage className="lp-step-icon" />
              <div>
                <h3>Report an item</h3>
                <p>Post a lost or found item in under a minute.</p>
              </div>
            </li>
            <li className="lp-step">
              <FiSearch className="lp-step-icon" />
              <div>
                <h3>Search the listings</h3>
                <p>Browse items that others have found around campus.</p>
              </div>
            </li>
            <li className="lp-step">
              <FiCheckCircle className="lp-step-icon" />
              <div>
                <h3>Get it back</h3>
                <p>Chat with the finder and arrange the handover.</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="lp-foot">© 2026 Campus Compass · Lost &amp; Found</div>
      </aside>

      {/* Right: form */}
      <main className="lp-form-side">
        <div className="lp-card">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="lp-logo"
          />
          <h2 className="lp-title">Sign in</h2>
          <p className="lp-subtitle">Welcome back. Enter your details to continue.</p>

          <form onSubmit={handleValidation} noValidate>
            <div className="lp-field">
              <label className="lp-label" htmlFor="username">Username</label>
              <div className="lp-input-wrap">
                <FiUser className="lp-input-icon" />
                <input
                  id="username"
                  className={`lp-input ${errors.username ? "lp-invalid" : ""}`}
                  type="text"
                  name="username"
                  placeholder="Enter your username"
                  autoComplete="username"
                  value={loginData.username}
                  onChange={onChangeHandler}
                />
              </div>
              {errors.username && <p className="lp-field-error">{errors.username}</p>}
            </div>

            <div className="lp-field">
              <label className="lp-label" htmlFor="password">Password</label>
              <div className="lp-input-wrap">
                <FiLock className="lp-input-icon" />
                <input
                  id="password"
                  className={`lp-input ${errors.password ? "lp-invalid" : ""}`}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  value={loginData.password}
                  onChange={onChangeHandler}
                />
                <button
                  type="button"
                  className="lp-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {errors.password && <p className="lp-field-error">{errors.password}</p>}
            </div>

            {loginError && (
              <div className="lp-alert" role="alert">{loginError}</div>
            )}

            <button type="submit" className="lp-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="lp-spinner" /> Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <button type="button" className="lp-link lp-forgot" onClick={() => navigate("/forgot-password")}>
            Forgot password?
          </button>

          <p className="lp-register">
            Don't have an account?{" "}
            <button
              type="button"
              className="lp-link"
              onClick={() => navigate("/Register")}
            >
              Create one
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;