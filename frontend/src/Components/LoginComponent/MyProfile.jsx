import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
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
import { getUserDetails, logoutUser } from "../../Services/LoginService";
import { getLostItemsByUsername } from "../../Services/LostItemService";
import { getFoundItemsByUsername } from "../../Services/FoundItemService";
import styles from "./MyProfile.module.css";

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

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getUserDetails();
      const data = res.data;
      if (data && typeof data === "object" && data.username) {
        setUser(data);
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
      localStorage.clear();
      sessionStorage.clear();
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
              <div className={styles.avatar}>{initialsOf(user)}</div>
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