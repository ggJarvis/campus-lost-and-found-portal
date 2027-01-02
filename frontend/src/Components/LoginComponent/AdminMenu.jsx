import React, { useState, useEffect, useRef } from "react";
import {
  FiUsers,
  FiPackage,
  FiBarChart2,
  FiMessageCircle,
  FiLogOut,
  FiChevronDown,
  FiMenu,
  FiX,
  FiArrowRight,
  FiList,
  FiGitMerge,
  FiSearch,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../../Services/LoginService";
import styles from "./AdminMenu.module.css";
import { clearStorage } from "../../Services/clearStorage";

const AdminMenu = () => {
  const navigate = useNavigate();
  const navRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null); // null | "students" | "lostfound" | "reports"
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close dropdowns on outside click or Escape
  useEffect(() => {
    const onDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const go = (path) => {
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(path);
  };

  const toggleMenu = (name) => setOpenMenu(openMenu === name ? null : name);

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      clearStorage();
      navigate("/");
    }
  };

  const dropdowns = [
    {
      key: "students",
      label: "Students",
      icon: <FiUsers className={styles.linkIcon} />,
      items: [{ label: "Student list", path: "/student-list", icon: <FiList /> }],
    },
    {
      key: "lostfound",
      label: "Lost - Found",
      icon: <FiPackage className={styles.linkIcon} />,
      items: [
        { label: "Found item list", path: "/found-report", icon: <FiList /> },
        { label: "Lost item list", path: "/lost-report", icon: <FiList /> },
        { label: "Match item list", path: "/match-list", icon: <FiGitMerge /> },
        { label: "Claims to review", path: "/claims", icon: <FiList /> },
      ],
    },
    {
      key: "reports",
      label: "Reports",
      icon: <FiBarChart2 className={styles.linkIcon} />,
      items: [
        { label: "Found item report", path: "/found-report", icon: <FiList /> },
        { label: "Lost item report", path: "/lost-report", icon: <FiList /> },
        { label: "Lost + Found analysis", path: "/analysis-dashboard", icon: <FiBarChart2 /> },
      ],
    },
  ];

  const quickActions = [
    {
      icon: <FiGitMerge />,
      title: "Review claims",
      text: "Approve or reject students' claims.",
      path: "/claims",
    },
    {
      icon: <FiSearch />,
      title: "Review lost items",
      text: "Check reports of items students lost.",
      path: "/lost-report",
    },
    {
      icon: <FiPackage />,
      title: "Review found items",
      text: "Verify items that have been handed in.",
      path: "/found-report",
    },
    {
      icon: <FiUsers />,
      title: "Manage students",
      text: "View and manage student accounts.",
      path: "/student-list",
    },
    {
      icon: <FiBarChart2 />,
      title: "Analysis dashboard",
      text: "Monitor lost and found trends.",
      path: "/analysis-dashboard",
    },
  ];

  return (
    <div className={styles.page}>
      {/* ===== Navbar ===== */}
      <header className={styles.nav} ref={navRef}>
        <div className={styles.navInner}>
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className={styles.logo}
          />

          <button
            type="button"
            className={styles.hamburger}
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <FiX /> : <FiMenu />}
          </button>

          <nav className={`${styles.links} ${mobileOpen ? styles.linksOpen : ""}`}>
            {dropdowns.map((d) => (
              <div className={styles.dropWrap} key={d.key}>
                <button
                  type="button"
                  className={`${styles.linkBtn} ${openMenu === d.key ? styles.linkBtnActive : ""}`}
                  onClick={() => toggleMenu(d.key)}
                  aria-expanded={openMenu === d.key}
                >
                  {d.icon} {d.label}
                  <FiChevronDown
                    className={`${styles.chev} ${openMenu === d.key ? styles.chevOpen : ""}`}
                  />
                </button>
                {openMenu === d.key && (
                  <div className={styles.dropdown}>
                    {d.items.map((item) => (
                      <button
                        type="button"
                        key={item.label}
                        className={styles.dropItem}
                        onClick={() => go(item.path)}
                      >
                        {item.icon} {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <button type="button" className={styles.linkBtn} onClick={() => go("/chat-msg")}>
              <FiMessageCircle className={styles.linkIcon} /> Chat
            </button>

            <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
              <FiLogOut /> Logout
            </button>
          </nav>
        </div>
      </header>

      {/* ===== Main ===== */}
      <main className={styles.main}>
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <div className={styles.rule} />
            <h1 className={styles.title}>Admin dashboard</h1>
            <p className={styles.description}>
              Manage students, review lost and found items, verify reports and
              monitor system analytics.
            </p>
            <div className={styles.buttonRow}>
              <button type="button" className={styles.primaryBtn} onClick={() => go("/lost-report")}>
                Review lost items
              </button>
              <button type="button" className={styles.secondaryBtn} onClick={() => go("/found-report")}>
                Review found items
              </button>
            </div>
          </div>

          <div className={styles.heroImageBox}>
            <img
              src={`${process.env.PUBLIC_URL}/gyc.jpg`}
              alt="Admin"
              className={styles.heroImage}
            />
          </div>
        </section>

        <h2 className={styles.sectionTitle}>Quick actions</h2>
        <section className={styles.cards}>
          {quickActions.map((a) => (
            <button
              type="button"
              key={a.title}
              className={styles.card}
              onClick={() => go(a.path)}
            >
              <span className={styles.cardIcon}>{a.icon}</span>
              <span className={styles.cardTitle}>{a.title}</span>
              <span className={styles.cardText}>{a.text}</span>
              <FiArrowRight className={styles.cardArrow} />
            </button>
          ))}
        </section>
      </main>
    </div>
  );
};

export default AdminMenu;