import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiUser,
  FiLock,
  FiMail,
  FiUsers,
  FiEye,
  FiEyeOff,
  FiCompass,
  FiPackage,
  FiSearch,
  FiCheckCircle,
} from "react-icons/fi";
import { registerNewUser } from "../../Services/LoginService";
import "./LoginPageV2.css";
import "./RegisterUserV2.css";
import { toSquare } from "./ProfilePhoto";

const RegisterUser = () => {
  const navigate = useNavigate();

  const [lostFoundUser, setlostFoundUser] = useState({
    username: "",
    password: "",
    personalName: "",
    email: "",
    role: "",
  });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const onChangeHandler = (event) => {
    const { name, value } = event.target;
    setlostFoundUser({ ...lostFoundUser, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
    if (serverError) setServerError("");
  };

  const onPhotoChange = async (e) => {
    const file = e.target.files[0];
    let photo = "";
    try {
      if (file) photo = await toSquare(file);
      setServerError("");
    } catch {
      setServerError("That photo couldn't be read. Try another one.");
    }
    setlostFoundUser((current) => ({ ...current, photo }));
  };

  const onConfirmChange = (e) => {
    setConfirmPassword(e.target.value);
    if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: "" });
    if (serverError) setServerError("");
  };

  const createNewUser = async () => {
    setLoading(true);
    setServerError("");
    try {
      await registerNewUser(lostFoundUser);
      setSuccess(true);
      setTimeout(() => navigate("/"), 1800);
    } catch (err) {
      console.error("Registration error:", err);
            const data = err?.response?.data;
      const isText =
        typeof data === "string" && data.trim() && !data.trim().startsWith("<");
      setServerError(
        isText
          ? data
          : "We couldn't complete your registration. The server may be waking up or unreachable. Please try again in a minute."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleValidation = (event) => {
    event.preventDefault();

    const tempErrors = {};
    let isValid = true;

    if (!lostFoundUser.username.trim()) {
      tempErrors.username = "Username is required";
      isValid = false;
    }

    if (!lostFoundUser.password.trim()) {
      tempErrors.password = "Password is required";
      isValid = false;
    } else if (
      lostFoundUser.password.length < 8 ||
      lostFoundUser.password.length > 64
    ) {
      tempErrors.password = "Password must be 8-64 characters long";
      isValid = false;
    }

    if (!confirmPassword.trim()) {
      tempErrors.confirmPassword = "Please confirm your password";
      isValid = false;
    } else if (lostFoundUser.password !== confirmPassword) {
      tempErrors.confirmPassword = "Passwords do not match";
      isValid = false;
    }

    if (!lostFoundUser.personalName.trim()) {
      tempErrors.personalName = "Full name is required";
      isValid = false;
    }

    if (!lostFoundUser.email.trim()) {
      tempErrors.email = "Email is required";
      isValid = false;
    } else if (!emailPattern.test(lostFoundUser.email)) {
      tempErrors.email = "Invalid email format";
      isValid = false;
    }

    if (!lostFoundUser.role.trim()) {
      tempErrors.role = "Please select a role";
      isValid = false;
    }

    setErrors(tempErrors);
    if (isValid) createNewUser();
  };

  const pwType = showPassword ? "text" : "password";
  const eyeButton = (
    <button
      type="button"
      className="lp-eye"
      onClick={() => setShowPassword(!showPassword)}
      aria-label={showPassword ? "Hide passwords" : "Show passwords"}
    >
      {showPassword ? <FiEyeOff /> : <FiEye />}
    </button>
  );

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
            Join your campus community in getting things back home.
          </h1>
          <p className="lp-sub">
            Create an account to report lost items, browse found items and
            connect with the people who found them.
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
        <div className="lp-card rp-card">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="lp-logo"
          />
          <h2 className="lp-title">Create your account</h2>
          <p className="lp-subtitle">It only takes a minute to get started.</p>

          <form onSubmit={handleValidation} noValidate>
            <div className="rp-grid">
              {/* Full name */}
              <div className="lp-field">
                <label className="lp-label" htmlFor="personalName">Full name</label>
                <div className="lp-input-wrap">
                  <FiUser className="lp-input-icon" />
                  <input
                    id="personalName"
                    className={`lp-input ${errors.personalName ? "lp-invalid" : ""}`}
                    type="text"
                    name="personalName"
                    placeholder="Your full name"
                    autoComplete="name"
                    value={lostFoundUser.personalName}
                    onChange={onChangeHandler}
                  />
                </div>
                {errors.personalName && <p className="lp-field-error">{errors.personalName}</p>}
              </div>

              {/* Username */}
              <div className="lp-field">
                <label className="lp-label" htmlFor="username">Username</label>
                <div className="lp-input-wrap">
                  <FiUser className="lp-input-icon" />
                  <input
                    id="username"
                    className={`lp-input ${errors.username ? "lp-invalid" : ""}`}
                    type="text"
                    name="username"
                    placeholder="Choose a username"
                    autoComplete="username"
                    value={lostFoundUser.username}
                    onChange={onChangeHandler}
                  />
                </div>
                {errors.username && <p className="lp-field-error">{errors.username}</p>}
              </div>

              {/* Email */}
              <div className="lp-field">
                <label className="lp-label" htmlFor="email">Email</label>
                <div className="lp-input-wrap">
                  <FiMail className="lp-input-icon" />
                  <input
                    id="email"
                    className={`lp-input ${errors.email ? "lp-invalid" : ""}`}
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    autoComplete="email"
                    value={lostFoundUser.email}
                    onChange={onChangeHandler}
                  />
                </div>
                {errors.email && <p className="lp-field-error">{errors.email}</p>}
              </div>

              {/* Role */}
              <div className="lp-field">
                <label className="lp-label" htmlFor="role">Role</label>
                <div className="lp-input-wrap">
                  <FiUsers className="lp-input-icon" />
                  <select
                    id="role"
                    name="role"
                    className={`lp-input rp-select ${
                      lostFoundUser.role ? "" : "rp-empty"
                    } ${errors.role ? "lp-invalid" : ""}`}
                    value={lostFoundUser.role}
                    onChange={onChangeHandler}
                  >
                    <option value="" disabled>Select your role</option>
                    <option value="Student">Student</option>
                  </select>
                </div>
                {errors.role && <p className="lp-field-error">{errors.role}</p>}
              </div>

              {/* Password */}
              <div className="lp-field">
                <label className="lp-label" htmlFor="password">Password</label>
                <div className="lp-input-wrap">
                  <FiLock className="lp-input-icon" />
                  <input
                    id="password"
                    className={`lp-input ${errors.password ? "lp-invalid" : ""}`}
                    type={pwType}
                    name="password"
                    placeholder="Create a password"
                    autoComplete="new-password"
                    value={lostFoundUser.password}
                    onChange={onChangeHandler}
                  />
                  {eyeButton}
                </div>
                {errors.password ? (
                  <p className="lp-field-error">{errors.password}</p>
                ) : (
                  <p className="rp-hint">8 to 64 characters</p>
                )}
              </div>

              {/* Confirm password */}
              <div className="lp-field">
                <label className="lp-label" htmlFor="confirmPassword">Confirm password</label>
                <div className="lp-input-wrap">
                  <FiLock className="lp-input-icon" />
                  <input
                    id="confirmPassword"
                    className={`lp-input ${errors.confirmPassword ? "lp-invalid" : ""}`}
                    type={pwType}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={onConfirmChange}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="lp-field-error">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div className="lp-field">
              <label className="lp-label" htmlFor="photo">Profile photo (optional)</label>
              <input id="photo" type="file" accept="image/*" className="form-control" onChange={onPhotoChange} />
              {lostFoundUser.photo && (
                <img src={lostFoundUser.photo} alt="Preview" className="mt-2"
                  style={{ width: 64, height: 64, borderRadius: "50%" }} />
              )}
            </div>

            {serverError && (
              <div className="lp-alert" role="alert">{serverError}</div>
            )}
            {success && (
              <div className="lp-success" role="status">
                Account created successfully. Taking you to the sign-in page...
              </div>
            )}

            <button
              type="submit"
              className="lp-btn"
              disabled={loading || success}
            >
              {loading ? (
                <>
                  <span className="lp-spinner" /> Creating account...
                </>
              ) : (
                "Create account"
              )}
            </button>
          </form>

          <p className="rp-login-row">
            Already have an account?{" "}
            <button type="button" className="lp-link" onClick={() => navigate("/")}>
              Sign in
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};

export default RegisterUser;