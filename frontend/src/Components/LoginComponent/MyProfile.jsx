import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiUser,
  FiLock,
  FiEye,
  FiEyeOff,
  FiMail,
  FiAtSign,
  FiCopy,
  FiCheck,
  FiLogOut,
  FiAlertCircle,
  FiSearch,
  FiPackage,
  FiCheckCircle,
  FiPlusCircle,
  FiMessageCircle,
  FiUsers,
  FiBarChart2,
  FiGitMerge,
  FiList,
  FiArrowRight,
  FiInbox,
} from "react-icons/fi";
import {
  getUserDetails,
  logoutUser,
  updateProfile,
  changePassword,
} from "../../Services/LoginService";
import { getLostItemsByUsername } from "../../Services/LostItemService";
import { getFoundItemsByUsername } from "../../Services/FoundItemService";
import styles from "./MyProfile.module.css";
import { clearStorage } from "../../Services/clearStorage";
import ProfilePhoto from "./ProfilePhoto";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Show the server's message for a 400, a generic one for anything else
const serverMessage = (err, fallback) => {
  const data = err?.response?.data;
  if (
    err?.response?.status === 400 &&
    typeof data === "string" &&
    data.trim() &&
    !data.trim().startsWith("<")
  ) {
    return data;
  }
  return fallback;
};

const formatDate = (value) => {
  if (!value) return "-";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const initialsOf = (user) => {
  const source = (user.personalName || user.username || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
};

const MyProfile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(""); // "" | "auth" | "failed"

  const [lost, setLost] = useState([]);
  const [found, setFound] = useState([]);
  const [activityState, setActivityState] = useState("idle"); // idle | loading | ready | error

  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Account settings
  const [tab, setTab] = useState("details"); // details | password

  const [profileForm, setProfileForm] = useState({ personalName: "", email: "" });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");
  const [showPw, setShowPw] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getUserDetails();
      const data = res.data;
      if (data && typeof data === "object" && data.username) {
        setUser(data);
        setProfileForm({
          personalName: data.personalName || "",
          email: data.email || "",
        });
      } else {
        setError("auth"); // an empty reply means there is no active session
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

  const isAdmin = user?.role === "Admin";

  const loadActivity = useCallback(async () => {
    setActivityState("loading");
    const [l, f] = await Promise.allSettled([
      getLostItemsByUsername(),
      getFoundItemsByUsername(),
    ]);
    setLost(l.status === "fulfilled" && Array.isArray(l.value.data) ? l.value.data : []);
    setFound(f.status === "fulfilled" && Array.isArray(f.value.data) ? f.value.data : []);
    if (l.status === "rejected" || f.status === "rejected") {
      console.error("Load activity error:", l.reason || f.reason);
      setActivityState("error");
    } else {
      setActivityState("ready");
    }
  }, []);

  // Students see their own activity; admins don't report items
  useEffect(() => {
    if (user && user.role !== "Admin") loadActivity();
  }, [user, loadActivity]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutUser();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      clearStorage();
      navigate("/");
    }
  };

  const copyUsername = async () => {
    try {
      await navigator.clipboard.writeText(user.username);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      console.error("Copy failed:", err);
    }
  };

  // ---------- Personal details ----------
  const onProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileForm((p) => ({ ...p, [name]: value }));
    if (profileErrors[name]) setProfileErrors((p) => ({ ...p, [name]: "" }));
    setProfileMsg("");
    setProfileError("");
  };

  const detailsChanged =
    !!user &&
    (profileForm.personalName.trim() !== (user.personalName || "") ||
      profileForm.email.trim() !== (user.email || ""));

  const saveProfile = async (e) => {
    e.preventDefault();
    const name = profileForm.personalName.trim();
    const email = profileForm.email.trim();

    const errs = {};
    if (!name) errs.personalName = "Full name is required";
    else if (name.length > 100) errs.personalName = "Full name is too long";
    if (!email) errs.email = "Email is required";
    else if (!EMAIL_PATTERN.test(email)) errs.email = "Invalid email format";
    else if (email.length > 100) errs.email = "Email is too long";
    setProfileErrors(errs);
    if (Object.keys(errs).length) return;

    setProfileSaving(true);
    setProfileMsg("");
    setProfileError("");
    try {
      const res = await updateProfile({ personalName: name, email });
      const data = res.data && typeof res.data === "object" ? res.data : {};
      const savedName = data.personalName ?? name;
      const savedEmail = data.email ?? email;
      setUser((prev) => ({ ...prev, personalName: savedName, email: savedEmail }));
      setProfileForm({ personalName: savedName, email: savedEmail });
      setProfileMsg("Your details were updated.");
    } catch (err) {
      console.error("Update profile error:", err);
      setProfileError(
        serverMessage(
          err,
          "We couldn't save your details. The server may be waking up, so please wait a minute and try again."
        )
      );
    } finally {
      setProfileSaving(false);
    }
  };

  // ---------- Password ----------
  const onPwChange = (e) => {
    const { name, value } = e.target;
    setPwForm((p) => ({ ...p, [name]: value }));
    if (pwErrors[name]) setPwErrors((p) => ({ ...p, [name]: "" }));
    setPwMsg("");
    setPwError("");
  };

  const savePassword = async (e) => {
    e.preventDefault();

    const errs = {};
    if (!pwForm.current) errs.current = "Enter your current password";
    if (!pwForm.next) errs.next = "Enter a new password";
    else if (pwForm.next.length < 8 || pwForm.next.length > 64)
      errs.next = "Password must be 8-64 characters long";
    else if (pwForm.next === pwForm.current)
      errs.next = "New password must be different from the current one";
    if (!pwForm.confirm) errs.confirm = "Please confirm the new password";
    else if (pwForm.confirm !== pwForm.next) errs.confirm = "Passwords do not match";
    setPwErrors(errs);
    if (Object.keys(errs).length) return;

    setPwSaving(true);
    setPwMsg("");
    setPwError("");
    try {
      await changePassword({ currentPassword: pwForm.current, newPassword: pwForm.next });
      setPwForm({ current: "", next: "", confirm: "" });
      setShowPw(false);
      setPwMsg("Your password was changed. Use the new one the next time you sign in.");
    } catch (err) {
      console.error("Change password error:", err);
      setPwError(
        serverMessage(
          err,
          "We couldn't change your password. The server may be waking up, so please wait a minute and try again."
        )
      );
    } finally {
      setPwSaving(false);
    }
  };

  const pwField = (id, label, name, autoComplete, placeholder) => (
    <div className={styles.field}>
      <label className={styles.fieldLabel} htmlFor={id}>{label}</label>
      <div className={styles.inputWrap}>
        <FiLock className={styles.inputIcon} />
        <input
          id={id}
          name={name}
          type={showPw ? "text" : "password"}
          className={`${styles.input} ${styles.inputPw} ${pwErrors[name] ? styles.inputInvalid : ""}`}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={pwForm[name]}
          onChange={onPwChange}
        />
        <button
          type="button"
          className={styles.eye}
          onClick={() => setShowPw(!showPw)}
          aria-label={showPw ? "Hide passwords" : "Show passwords"}
        >
          {showPw ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
      {pwErrors[name] && <p className={styles.fieldError}>{pwErrors[name]}</p>}
    </div>
  );

  // ---------- Stats and activity ----------
  const resolved = lost.filter((i) => i.status).length + found.filter((i) => i.status).length;
  const showCounts = activityState === "ready";

  const activity = useMemo(() => {
    const lostRows = lost.map((i) => ({
      key: `L-${i.lostItemId}`,
      kind: "Lost",
      id: i.lostItemId,
      name: i.lostItemName,
      date: i.lostDate,
      done: !!i.status,
      doneLabel: "Found",
      waitLabel: "Not found",
    }));
    const foundRows = found.map((i) => ({
      key: `F-${i.foundItemId}`,
      kind: "Found",
      id: i.foundItemId,
      name: i.foundItemName,
      date: i.foundDate,
      done: !!i.status,
      doneLabel: "Returned",
      waitLabel: "Not returned",
    }));
    return [...lostRows, ...foundRows]
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
      .slice(0, 5);
  }, [lost, found]);

  const studentActions = [
    {
      icon: <FiPlusCircle />,
      title: "Report a lost item",
      text: "Tell us what you lost and where.",
      path: "/lost-entry",
    },
    {
      icon: <FiPackage />,
      title: "Report a found item",
      text: "Help an item find its owner.",
      path: "/found-entry",
    },
    {
      icon: <FiMessageCircle />,
      title: "Campus chat",
      text: "Talk with other students online.",
      path: "/chat-msg",
    },
  ];

  const adminActions = [
    { icon: <FiUsers />, title: "Students", text: "View and manage student accounts.", path: "/student-list" },
    { icon: <FiSearch />, title: "Lost items", text: "Review reported lost items.", path: "/lost-report" },
    { icon: <FiList />, title: "Found items", text: "Review items handed in.", path: "/found-report" },
    { icon: <FiGitMerge />, title: "Matches", text: "See confirmed lost and found matches.", path: "/match-list" },
    { icon: <FiBarChart2 />, title: "Analytics", text: "Monitor lost and found trends.", path: "/analysis-dashboard" },
    { icon: <FiMessageCircle />, title: "Campus chat", text: "Talk with people online.", path: "/chat-msg" },
  ];

  const actions = isAdmin ? adminActions : studentActions;
  const backPath = isAdmin ? "/AdminMenu" : "/StudentMenu";
  const displayName = user ? user.personalName || user.username : "";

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
        <div className={styles.rule} />
        <h1 className={styles.title}>My profile</h1>
        <p className={styles.subtitle}>
          {isAdmin
            ? "Your administrator account and shortcuts."
            : "Your account details and recent activity."}
        </p>

        {loading && (
          <section className={styles.panel}>
            <div className={styles.state}>
              <span className={styles.spinner} />
              <p>Loading your profile...</p>
            </div>
          </section>
        )}

        {!loading && error === "auth" && (
          <section className={styles.panel}>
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
          <section className={styles.panel}>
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
          <div className={styles.layout}>
            {/* ===== Identity card ===== */}
            <aside className={styles.identity}>
              <ProfilePhoto className={styles.avatar} initials={initialsOf(user)} />
              <h2 className={styles.name}>{displayName}</h2>
              <span className={styles.roleBadge}>{user.role || "User"}</span>

              <ul className={styles.contact}>
                <li className={styles.contactRow}>
                  <span className={styles.contactIcon}><FiMail /></span>
                  <div className={styles.contactText}>
                    <span className={styles.contactLabel}>Email</span>
                    <span className={styles.contactValue}>{user.email || "-"}</span>
                  </div>
                </li>
                <li className={styles.contactRow}>
                  <span className={styles.contactIcon}><FiAtSign /></span>
                  <div className={styles.contactText}>
                    <span className={styles.contactLabel}>Username / ID</span>
                    <span className={styles.contactValue}>{user.username}</span>
                  </div>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={copyUsername}
                    aria-label="Copy username"
                  >
                    {copied ? <FiCheck /> : <FiCopy />}
                  </button>
                </li>
              </ul>

              <button
                type="button"
                className={styles.signOut}
                onClick={handleSignOut}
                disabled={signingOut}
              >
                <FiLogOut /> {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </aside>

            {/* ===== Content ===== */}
            <div className={styles.content}>
              {!isAdmin && (
                <>
                  <section className={styles.stats}>
                    <div className={styles.stat}>
                      <span className={`${styles.statIcon} ${styles.red}`}><FiSearch /></span>
                      <div>
                        <span className={styles.statValue}>{showCounts ? lost.length : "-"}</span>
                        <span className={styles.statLabel}>Lost reported</span>
                      </div>
                    </div>
                    <div className={styles.stat}>
                      <span className={`${styles.statIcon} ${styles.blue}`}><FiPackage /></span>
                      <div>
                        <span className={styles.statValue}>{showCounts ? found.length : "-"}</span>
                        <span className={styles.statLabel}>Found reported</span>
                      </div>
                    </div>
                    <div className={styles.stat}>
                      <span className={`${styles.statIcon} ${styles.green}`}><FiCheckCircle /></span>
                      <div>
                        <span className={styles.statValue}>{showCounts ? resolved : "-"}</span>
                        <span className={styles.statLabel}>Resolved</span>
                      </div>
                    </div>
                  </section>

                  <section className={styles.panel}>
                    <div className={styles.panelHead}>
                      <h2 className={styles.panelTitle}>Recent activity</h2>
                      <div className={styles.viewAll}>
                        <button type="button" onClick={() => navigate("/lost-report")}>
                          My lost items
                        </button>
                        <button type="button" onClick={() => navigate("/found-report")}>
                          My found items
                        </button>
                      </div>
                    </div>

                    {activityState === "loading" && (
                      <div className={styles.stateSmall}>
                        <span className={styles.spinner} />
                        <p>Loading your reports...</p>
                      </div>
                    )}

                    {activityState === "error" && (
                      <div className={styles.stateSmall}>
                        <FiAlertCircle className={`${styles.stateIcon} ${styles.stateError}`} />
                        <p>We couldn't load your reports right now.</p>
                        <button type="button" className={styles.retry} onClick={loadActivity}>
                          Try again
                        </button>
                      </div>
                    )}

                    {activityState === "ready" && activity.length === 0 && (
                      <div className={styles.stateSmall}>
                        <FiInbox className={styles.stateIcon} />
                        <p>You haven't reported anything yet. Your reports will appear here.</p>
                      </div>
                    )}

                    {activityState === "ready" && activity.length > 0 && (
                      <ul className={styles.activityList}>
                        {activity.map((a) => (
                          <li className={styles.activityItem} key={a.key}>
                            <span
                              className={`${styles.kind} ${
                                a.kind === "Lost" ? styles.kindLost : styles.kindFound
                              }`}
                            >
                              {a.kind}
                            </span>
                            <div className={styles.activityText}>
                              <span className={styles.activityName}>{a.name || a.id}</span>
                              <span className={styles.activityMeta}>
                                {a.id} · {formatDate(a.date)}
                              </span>
                            </div>
                            <span
                              className={`${styles.pill} ${a.done ? styles.pillOk : styles.pillWait}`}
                            >
                              {a.done ? a.doneLabel : a.waitLabel}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}

              {/* ===== Account settings ===== */}
              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2 className={styles.panelTitle}>Account settings</h2>
                  <div className={styles.tabs} role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "details"}
                      className={`${styles.tab} ${tab === "details" ? styles.tabActive : ""}`}
                      onClick={() => setTab("details")}
                    >
                      Personal details
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "password"}
                      className={`${styles.tab} ${tab === "password" ? styles.tabActive : ""}`}
                      onClick={() => setTab("password")}
                    >
                      Password
                    </button>
                  </div>
                </div>

                <div className={styles.settingsBody}>
                  {tab === "details" && (
                    <form onSubmit={saveProfile} noValidate>
                      <div className={styles.formGrid}>
                        <div className={styles.field}>
                          <label className={styles.fieldLabel} htmlFor="personalName">
                            Full name
                          </label>
                          <div className={styles.inputWrap}>
                            <FiUser className={styles.inputIcon} />
                            <input
                              id="personalName"
                              name="personalName"
                              type="text"
                              className={`${styles.input} ${
                                profileErrors.personalName ? styles.inputInvalid : ""
                              }`}
                              placeholder="Your full name"
                              autoComplete="name"
                              value={profileForm.personalName}
                              onChange={onProfileChange}
                            />
                          </div>
                          {profileErrors.personalName && (
                            <p className={styles.fieldError}>{profileErrors.personalName}</p>
                          )}
                        </div>

                        <div className={styles.field}>
                          <label className={styles.fieldLabel} htmlFor="email">
                            Email
                          </label>
                          <div className={styles.inputWrap}>
                            <FiMail className={styles.inputIcon} />
                            <input
                              id="email"
                              name="email"
                              type="email"
                              className={`${styles.input} ${
                                profileErrors.email ? styles.inputInvalid : ""
                              }`}
                              placeholder="you@example.com"
                              autoComplete="email"
                              value={profileForm.email}
                              onChange={onProfileChange}
                            />
                          </div>
                          {profileErrors.email && (
                            <p className={styles.fieldError}>{profileErrors.email}</p>
                          )}
                        </div>

                        <div className={`${styles.field} ${styles.fullRow}`}>
                          <label className={styles.fieldLabel} htmlFor="usernameReadOnly">
                            Username / ID
                          </label>
                          <div className={styles.inputWrap}>
                            <FiAtSign className={styles.inputIcon} />
                            <input
                              id="usernameReadOnly"
                              type="text"
                              className={styles.input}
                              value={user.username}
                              disabled
                              readOnly
                            />
                          </div>
                          <p className={styles.hint}>Your username can't be changed.</p>
                        </div>
                      </div>

                      {profileError && (
                        <div className={styles.alert} role="alert">{profileError}</div>
                      )}
                      {profileMsg && (
                        <div className={styles.success} role="status">
                          <FiCheckCircle /> {profileMsg}
                        </div>
                      )}

                      <div className={styles.formActions}>
                        <button
                          type="submit"
                          className={styles.primaryBtn}
                          disabled={profileSaving || !detailsChanged}
                        >
                          {profileSaving ? (
                            <>
                              <span className={styles.spinnerSm} /> Saving...
                            </>
                          ) : (
                            "Save changes"
                          )}
                        </button>
                      </div>
                    </form>
                  )}

                  {tab === "password" && (
                    <form onSubmit={savePassword} noValidate>
                      <div className={styles.formStack}>
                        {pwField("currentPassword", "Current password", "current", "current-password", "Enter your current password")}
                        {pwField("newPassword", "New password", "next", "new-password", "Create a new password")}
                        <p className={styles.hint}>8 to 64 characters.</p>
                        {pwField("confirmPassword", "Confirm new password", "confirm", "new-password", "Re-enter the new password")}
                      </div>

                      {pwError && <div className={styles.alert} role="alert">{pwError}</div>}
                      {pwMsg && (
                        <div className={styles.success} role="status">
                          <FiCheckCircle /> {pwMsg}
                        </div>
                      )}

                      <div className={styles.formActions}>
                        <button type="submit" className={styles.primaryBtn} disabled={pwSaving}>
                          {pwSaving ? (
                            <>
                              <span className={styles.spinnerSm} /> Updating...
                            </>
                          ) : (
                            "Update password"
                          )}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2 className={styles.panelTitle}>
                    {isAdmin ? "Admin shortcuts" : "Quick actions"}
                  </h2>
                </div>
                <div className={styles.actions}>
                  {actions.map((a) => (
                    <button
                      type="button"
                      key={a.title}
                      className={styles.action}
                      onClick={() => navigate(a.path)}
                    >
                      <span className={styles.actionIcon}>{a.icon}</span>
                      <span className={styles.actionTitle}>{a.title}</span>
                      <span className={styles.actionText}>{a.text}</span>
                      <FiArrowRight className={styles.actionArrow} />
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default MyProfile;