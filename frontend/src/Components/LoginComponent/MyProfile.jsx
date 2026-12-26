import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiUser,
  FiAtSign,
  FiMail,
  FiShield,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";
import { getUserDetails } from "../../Services/LoginService";
import styles from "./MyProfile.module.css";

const MyProfile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); // "" | "auth" | "failed"

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getUserDetails();
      const data = res.data;
      if (data && typeof data === "object" && data.username) {
        setUser(data);
      } else {
        setError("auth"); // empty reply means there is no active session
      }
    } catch (err) {
      console.error("Load profile error:", err);
      setError("failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const backPath = user?.role === "Admin" ? "/AdminMenu" : "/StudentMenu";
  const displayName = user ? user.personalName || user.username : "";
  const initial = displayName ? displayName.charAt(0).toUpperCase() : "?";

  const rows = user
    ? [
        { icon: <FiUser />, label: "Full name", value: user.personalName },
        { icon: <FiAtSign />, label: "Username / Student ID", value: user.username },
        { icon: <FiMail />, label: "Email", value: user.email },
        { icon: <FiShield />, label: "Role", value: user.role },
      ]
    : [];

  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className={styles.logo}
          />
          <button type="button" className={styles.back} onClick={() => navigate(backPath)}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className={styles.main}>
        {loading && (
          <section className={styles.card}>
            <div className={styles.state}>
              <span className={styles.spinner} />
              <p>Loading your profile...</p>
            </div>
          </section>
        )}

        {!loading && error === "auth" && (
          <section className={styles.card}>
            <div className={styles.state}>
              <FiAlertCircle className={`${styles.stateIcon} ${styles.stateError}`} />
              <p>Your session has expired. Please sign in again to see your profile.</p>
              <button type="button" className={styles.retry} onClick={() => navigate("/")}>
                Sign in again
              </button>
            </div>
          </section>
        )}

        {!loading && error === "failed" && (
          <section className={styles.card}>
            <div className={styles.state}>
              <FiAlertCircle className={`${styles.stateIcon} ${styles.stateError}`} />
              <p>
                We couldn't load your profile. The server may be waking up, so please wait a
                minute and try again.
              </p>
              <button type="button" className={styles.retry} onClick={load}>
                Try again
              </button>
            </div>
          </section>
        )}

        {!loading && !error && user && (
          <section className={styles.card}>
            <div className={styles.banner}>
              <div className={styles.avatar}>{initial}</div>
              <h1 className={styles.name}>{displayName}</h1>
              <span className={styles.roleLine}>{user.role || "User"} account</span>
            </div>

            <div className={styles.body}>
              <h2 className={styles.sectionTitle}>Account details</h2>
              <dl className={styles.details}>
                {rows.map((r) => (
                  <div className={styles.row} key={r.label}>
                    <span className={styles.rowIcon}>{r.icon}</span>
                    <div className={styles.rowText}>
                      <dt className={styles.label}>{r.label}</dt>
                      <dd className={styles.value}>{r.value || "-"}</dd>
                    </div>
                  </div>
                ))}
              </dl>

              <div className={styles.statusRow}>
                <span className={styles.label}>Account status</span>
                <span className={styles.status}>
                  <FiCheckCircle /> Active
                </span>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};

export default MyProfile;