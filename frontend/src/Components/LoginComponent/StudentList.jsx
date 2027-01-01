import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiSearch,
  FiInbox,
  FiUsers,
  FiAlertCircle,
  FiTrash2,
  FiCheckCircle,
} from "react-icons/fi";
import { getAllStudents, deleteStudent } from "../../Services/LoginService";
import "./StudentList.css";
import { createPortal } from "react-dom";

// The student's photo in the round circle (click to enlarge), or their initials
const StudentAvatar = ({ username, initials }) => {
  const [missing, setMissing] = useState(false);
  const [open, setOpen] = useState(false);
  const src = `/lostfound/profile-photo/${encodeURIComponent(username)}`;

  if (missing) return <span className="sl-avatar">{initials}</span>;

  return (
    <>
      <button type="button" className="sl-avatar" onClick={() => setOpen(true)}
        aria-label={`View photo of ${username}`} style={{ border: 0, padding: 0, overflow: "hidden", cursor: "zoom-in" }}>
        <img src={src} alt="" loading="lazy" onError={() => setMissing(true)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </button>
      {open && createPortal(
        <div role="dialog" aria-modal="true" onClick={() => setOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 1050, background: "rgba(0,0,0,.85)",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <img src={src} alt={username} style={{ maxWidth: "90%", maxHeight: "80vh" }} />
          <button type="button" className="btn btn-light btn-sm">Close</button>
        </div>,
        document.body
      )}
    </>
  );
};

const initialsOf = (student) => {
  const source = (student.personalName || student.username || "?").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : source.slice(0, 2);
  return letters.toUpperCase();
};

const StudentList = () => {
  const navigate = useNavigate();
  const [studentList, setStudentList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  const [pendingUser, setPendingUser] = useState(null); // username awaiting confirmation
  const [deletingUser, setDeletingUser] = useState(null);
  const [successMsg, setSuccessMsg] = useState("");
  const [actionError, setActionError] = useState("");

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAllStudents();
      setStudentList(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load students error:", err);
      if (err?.response?.status === 403) {
        setError("Admin access is required to view this page.");
      } else {
        setError(
          "We couldn't load the students. The server may be waking up, so please wait a minute and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleDelete = async (username) => {
    setDeletingUser(username);
    setActionError("");
    setSuccessMsg("");
    try {
      await deleteStudent(username);
      setStudentList((prev) => prev.filter((s) => s.username !== username));
      setPendingUser(null);
      setSuccessMsg(`Student "${username}" was deleted.`);
    } catch (err) {
      console.error("Delete student error:", err);
      if (err?.response?.status === 403) {
        setActionError("Admin access is required to delete students.");
      } else {
        setActionError(
          `We couldn't delete "${username}". Please check your connection and try again.`
        );
      }
    } finally {
      setDeletingUser(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return studentList;
    return studentList.filter((s) =>
      [s.personalName, s.username, s.email]
        .map((v) => String(v ?? "").toLowerCase())
        .some((v) => v.includes(q))
    );
  }, [studentList, query]);

  return (
    <div className="sl-page">
      <header className="sl-topbar">
        <div className="sl-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="sl-logo"
          />
          <button type="button" className="sl-back" onClick={() => navigate("/AdminMenu")}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="sl-main">
        <div className="sl-rule" />
        <h1 className="sl-title">Students</h1>
        <p className="sl-subtitle">All registered student accounts.</p>

        <section className="sl-stats">
          <div className="sl-stat">
            <span className="sl-stat-icon"><FiUsers /></span>
            <div>
              <span className="sl-stat-value">{studentList.length}</span>
              <span className="sl-stat-label">Registered students</span>
            </div>
          </div>
        </section>

        {successMsg && (
          <div className="sl-success" role="status">
            <FiCheckCircle /> {successMsg}
          </div>
        )}
        {actionError && (
          <div className="sl-alert" role="alert">
            {actionError}
          </div>
        )}

        <section className="sl-panel">
          <div className="sl-toolbar">
            <div className="sl-search">
              <FiSearch className="sl-search-icon" />
              <input
                type="text"
                className="sl-search-input"
                placeholder="Search by name, username or email..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {loading && (
            <div className="sl-state">
              <span className="sl-spinner" />
              <p>Loading students...</p>
            </div>
          )}

          {!loading && error && (
            <div className="sl-state">
              <FiAlertCircle className="sl-state-icon sl-state-error" />
              <p>{error}</p>
              <button type="button" className="sl-retry" onClick={fetchStudents}>
                Try again
              </button>
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <div className="sl-state">
              <FiInbox className="sl-state-icon" />
              <p>
                {studentList.length === 0
                  ? "No students have registered yet."
                  : "No students match your search."}
              </p>
            </div>
          )}

          {!loading && !error && filtered.length > 0 && (
            <div className="sl-table-wrap">
              <table className="sl-table rt">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((student) => {
                    const isPending = pendingUser === student.username;
                    const isDeleting = deletingUser === student.username;
                    return (
                      <tr key={student.username}>
                        <td data-label="Student">
                          <div className="sl-person">
                            <StudentAvatar username={student.username} initials={initialsOf(student)} />
                            <span className="sl-strong">
                              {student.personalName || student.username}
                            </span>
                          </div>
                        </td>
                        <td data-label="Username" className="sl-mono">{student.username}</td>
                        <td data-label="Email">{student.email || "-"}</td>
                        <td data-label="Action">
                          {!isPending ? (
                            <button
                              type="button"
                              className="sl-delete-btn"
                              disabled={deletingUser !== null}
                              onClick={() => {
                                setSuccessMsg("");
                                setActionError("");
                                setPendingUser(student.username);
                              }}
                            >
                              <FiTrash2 /> Delete
                            </button>
                          ) : (
                            <div className="sl-confirm">
                              <button
                                type="button"
                                className="sl-confirm-btn"
                                disabled={isDeleting}
                                onClick={() => handleDelete(student.username)}
                              >
                                {isDeleting ? (
                                  <>
                                    <span className="sl-spinner-sm" /> Deleting
                                  </>
                                ) : (
                                  "Confirm delete"
                                )}
                              </button>
                              <button
                                type="button"
                                className="sl-cancel-btn"
                                disabled={isDeleting}
                                onClick={() => setPendingUser(null)}
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default StudentList;