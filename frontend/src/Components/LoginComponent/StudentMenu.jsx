import React, { useState, useEffect, useRef } from "react";
import {
  FiUser,
  FiPackage,
  FiClipboard,
  FiMessageCircle,
  FiLogOut,
  FiChevronDown,
  FiMenu,
  FiX,
  FiSearch,
  FiArrowRight,
  FiPlusCircle,
  FiList,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { logoutUser } from "../../Services/LoginService";
import styles from "./StudentMenu.module.css";
import NotificationBell from "./NotificationBell";
import ActionCard from "./ActionCard";
import { clearStorage } from "../../Services/clearStorage";

const StudentMenu = () => {
  const navigate = useNavigate();
  const navRef = useRef(null);
  const [openMenu, setOpenMenu] = useState(null); // null | "lost" | "found"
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

  const quickActions = [
    {
      icon: <FiPackage />,
      title: "Report a lost item",
      text: "Tell us what you lost and where.",
      path: "/lost-entry",
    },
    {
      icon: <FiSearch />,
      title: "Browse found items",
      text: "See what others have handed in.",
      path: "/browse",
    },
    {
      icon: <FiPlusCircle />,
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
            <button type="button" className={styles.linkBtn} onClick={() => go("/profile")}>
              <FiUser className={styles.linkIcon} /> Personal
            </button>

            {/* Lost Item */}
            <div className={styles.dropWrap}>
              <button
                type="button"
                className={`${styles.linkBtn} ${openMenu === "lost" ? styles.linkBtnActive : ""}`}
                onClick={() => toggleMenu("lost")}
                aria-expanded={openMenu === "lost"}
              >
                <FiPackage className={styles.linkIcon} /> Lost Item
                <FiChevronDown
                  className={`${styles.chev} ${openMenu === "lost" ? styles.chevOpen : ""}`}
                />
              </button>
              {openMenu === "lost" && (
                <div className={styles.dropdown}>
                  <button type="button" className={styles.dropItem} onClick={() => go("/lost-entry")}>
                    <FiPlusCircle /> Report a lost item
                  </button>
                  <button type="button" className={styles.dropItem} onClick={() => go("/lost-report")}>
                    <FiList /> View lost items
                  </button>
                </div>
              )}
            </div>

            {/* Found Item */}
            <div className={styles.dropWrap}>
              <button
                type="button"
                className={`${styles.linkBtn} ${openMenu === "found" ? styles.linkBtnActive : ""}`}
                onClick={() => toggleMenu("found")}
                aria-expanded={openMenu === "found"}
              >
                <FiClipboard className={styles.linkIcon} /> Found Item
                <FiChevronDown
                  className={`${styles.chev} ${openMenu === "found" ? styles.chevOpen : ""}`}
                />
              </button>
              {openMenu === "found" && (
                <div className={styles.dropdown}>
                  <button type="button" className={styles.dropItem} onClick={() => go("/found-entry")}>
                    <FiPlusCircle /> Report a found item
                  </button>
                  <button type="button" className={styles.dropItem} onClick={() => go("/found-report")}>
                    <FiList /> My found reports
                  </button>
                </div>
              )}
            </div>

            <button type="button" className={styles.linkBtn} onClick={() => go("/chat-msg")}>
              <FiMessageCircle className={styles.linkIcon} /> Chat
            </button>

            <button type="button" className={styles.linkBtn} onClick={() => go("/browse")}>
              <FiSearch className={styles.linkIcon} /> Browse
            </button>
            <button type="button" className={styles.linkBtn} onClick={() => go("/my-matches")}>
              <FiMessageCircle className={styles.linkIcon} /> Matches
            </button>
            <NotificationBell />

            <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
              <FiLogOut /> Logout
            </button>
          </nav>
        </div>
      </header>

      {/* ===== Main ===== */}
      <main className={styles.main}>
        <ActionCard />
        <section className={styles.hero}>
          <div className={styles.heroText}>
            <div className={styles.rule} />
            <h1 className={styles.title}>Welcome, University Students!</h1>
            <p className={styles.description}>
              Our mission is simple: to help you find your lost items quickly
              and report items easily.
            </p>
            <div className={styles.buttonRow}>
              <button type="button" className={styles.primaryBtn} onClick={() => go("/lost-entry")}>
                Report a lost item
              </button>
              <button type="button" className={styles.secondaryBtn} onClick={() => go("/browse")}>
                Browse found items
              </button>
            </div>
          </div>

          <div className={styles.heroImageBox}>
            <img
              src={`${process.env.PUBLIC_URL}/gyc.jpg`}
              alt="Lost & Found"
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

export default StudentMenu;