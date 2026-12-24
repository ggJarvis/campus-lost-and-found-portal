import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import SockJS from "sockjs-client";
import { Client } from "@stomp/stompjs";
import {
  FiArrowLeft,
  FiSend,
  FiUsers,
  FiWifiOff,
  FiAlertCircle,
  FiMessageCircle,
} from "react-icons/fi";
import { getUserDetails } from "../../Services/LoginService";
import "./ChatMessage.css";

const MAX_LENGTH = 500;
const MAX_STORED = 200;
const MAX_ATTEMPTS = 4;

const initialsOf = (name) => {
  const s = String(name || "?").trim();
  const parts = s.split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : s.slice(0, 2);
  return letters.toUpperCase();
};

const formatTime = (ts) => {
  if (!ts) return "";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

const ChatMessage = () => {
  const navigate = useNavigate();
  const clientRef = useRef(null);
  const listRef = useRef(null);

  // loading | connecting | connected | reconnecting | auth | failed
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("");
  const [messages, setMessages] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [users, setUsers] = useState([]);
  const [input, setInput] = useState("");
  const [showUsers, setShowUsers] = useState(false);

  // Load the user, then open the chat connection
  useEffect(() => {
    let cancelled = false;
    let stopped = false;
    let client = null;
    let failures = 0;
    let everConnected = false;

    const start = async () => {
      setStatus("loading");
      let user = "";

      try {
        const res = await getUserDetails();
        const data = res.data;
        user =
          (data && (data.username || data.name)) ||
          (typeof data === "string" ? data : "");
        if (cancelled) return;
        if (!user) {
          setStatus("auth");
          return;
        }
        setRole((data && data.role) || "");
      } catch (err) {
        if (cancelled) return;
        console.error("Error fetching user details:", err);
        setStatus("failed");
        return;
      }

      // Chat history is kept in this browser only, separately for each user
      setUsername(user);
      try {
        const saved = localStorage.getItem(`chatMessages:${user}`);
        const parsed = saved ? JSON.parse(saved) : [];
        setMessages(Array.isArray(parsed) ? parsed : []);
      } catch {
        setMessages([]);
      }
      setHistoryLoaded(true);
      setStatus("connecting");

      const wsUrl = process.env.REACT_APP_WS_URL || "/lostfound/ws";

      client = new Client({
        webSocketFactory: () => new SockJS(wsUrl),
        reconnectDelay: 5000,

        onConnect: () => {
          if (cancelled) return;
          failures = 0;
          everConnected = true;
          setStatus("connected");

          // Register this user as online (the server uses the login session, not this body)
          client.publish({
            destination: "/app/register",
            body: JSON.stringify({ sender: user }),
          });

          client.subscribe("/topic/messages", (payload) => {
            try {
              const msg = JSON.parse(payload.body);
              setMessages((prev) =>
                [
                  ...prev,
                  { sender: msg.sender, content: msg.content, time: Date.now() },
                ].slice(-MAX_STORED)
              );
            } catch (e) {
              console.error("Bad chat message:", e);
            }
          });

          client.subscribe("/topic/users", (payload) => {
            try {
              const list = JSON.parse(payload.body);
              setUsers(Array.isArray(list) ? list : []);
            } catch (e) {
              console.error("Bad user list:", e);
            }
          });
        },

        onStompError: (frame) => {
          console.error("Broker error:", frame.headers["message"]);
        },

        onWebSocketClose: () => {
          if (cancelled || stopped) return;
          failures += 1;
          if (failures >= MAX_ATTEMPTS) {
            stopped = true;
            setStatus("failed");
            client.deactivate();
          } else {
            setStatus(everConnected ? "reconnecting" : "connecting");
          }
        },
      });

      clientRef.current = client;
      client.activate();
    };

    start();

    return () => {
      cancelled = true;
      if (client) client.deactivate();
      clientRef.current = null;
    };
  }, [attempt]);

  // Save history for this user
  useEffect(() => {
    if (!username || !historyLoaded) return;
    try {
      localStorage.setItem(
        `chatMessages:${username}`,
        JSON.stringify(messages.slice(-MAX_STORED))
      );
    } catch {
      /* storage full or unavailable: ignore */
    }
  }, [messages, username, historyLoaded]);

  // Keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status]);

  const sendMessage = () => {
    const text = input.trim();
    const client = clientRef.current;
    if (!text || !client || !client.connected) return;

    client.publish({
      destination: "/app/sendMessage",
      body: JSON.stringify({ sender: username, content: text }),
    });
    setInput("");
  };

  const backPath = role === "Admin" ? "/AdminMenu" : "/StudentMenu";
  const live = status === "connected" || status === "reconnecting";

  const sortedUsers = [...users].sort((a, b) =>
    a === username ? -1 : b === username ? 1 : String(a).localeCompare(String(b))
  );

  const renderState = () => {
    if (status === "loading" || status === "connecting") {
      return (
        <div className="ch-state">
          <span className="ch-spinner" />
          <p>{status === "loading" ? "Loading your account..." : "Connecting to chat..."}</p>
        </div>
      );
    }
    if (status === "auth") {
      return (
        <div className="ch-state">
          <FiAlertCircle className="ch-state-icon ch-state-error" />
          <p>Your session has expired. Please sign in again to join the chat.</p>
          <button type="button" className="ch-retry" onClick={() => navigate("/")}>
            Sign in again
          </button>
        </div>
      );
    }
    return (
      <div className="ch-state">
        <FiAlertCircle className="ch-state-icon ch-state-error" />
        <p>
          We couldn't connect to the chat. The server may be waking up, or your
          session may have expired.
        </p>
        <div className="ch-state-actions">
          <button type="button" className="ch-retry" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </button>
          <button type="button" className="ch-ghost" onClick={() => navigate("/")}>
            Sign in again
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="ch-page">
      <header className="ch-topbar">
        <div className="ch-topbar-inner">
          <img
            src={`${process.env.PUBLIC_URL}/img.jpg`}
            alt="Campus Compass Lost & Found"
            className="ch-logo"
          />
          <button type="button" className="ch-back" onClick={() => navigate(backPath)}>
            <FiArrowLeft /> Back to menu
          </button>
        </div>
      </header>

      <main className="ch-main">
        {!live ? (
          <section className="ch-panel">{renderState()}</section>
        ) : (
          <div className="ch-shell">
            <aside className={`ch-users ${showUsers ? "ch-users-open" : ""}`}>
              <div className="ch-users-head">
                <FiUsers /> Online <span className="ch-count">{users.length}</span>
              </div>
              {sortedUsers.length === 0 ? (
                <p className="ch-users-empty">No one is online yet.</p>
              ) : (
                <ul className="ch-user-list">
                  {sortedUsers.map((u) => (
                    <li className="ch-user" key={u}>
                      <span className="ch-avatar">
                        {initialsOf(u)}
                        <i className="ch-presence" />
                      </span>
                      <span className="ch-user-name">
                        {u}
                        {u === username && <em> (you)</em>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <section className="ch-chat">
              <div className="ch-chat-head">
                <div>
                  <h1 className="ch-title">General chat</h1>
                  <p className="ch-sub">
                    Signed in as <strong>{username}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="ch-users-toggle"
                  onClick={() => setShowUsers(!showUsers)}
                  aria-expanded={showUsers}
                >
                  <FiUsers /> {users.length} online
                </button>
              </div>

              {status === "reconnecting" && (
                <div className="ch-banner" role="status">
                  <FiWifiOff /> Connection lost. Reconnecting...
                </div>
              )}

              <div className="ch-messages" ref={listRef}>
                {messages.length === 0 && (
                  <div className="ch-empty">
                    <FiMessageCircle className="ch-empty-icon" />
                    <p>No messages yet. Say hello to the campus!</p>
                  </div>
                )}
                {messages.map((msg, i) => {
                  const mine = msg.sender === username;
                  return (
                    <div
                      key={i}
                      className={`ch-msg ${mine ? "ch-msg-self" : "ch-msg-other"}`}
                    >
                      {!mine && <span className="ch-msg-name">{msg.sender}</span>}
                      <div className="ch-bubble">{msg.content}</div>
                      {msg.time && (
                        <span className="ch-msg-time">{formatTime(msg.time)}</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <form
                className="ch-input-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
              >
                <input
                  type="text"
                  className="ch-input"
                  placeholder={
                    status === "connected" ? "Type a message..." : "Reconnecting..."
                  }
                  value={input}
                  maxLength={MAX_LENGTH}
                  autoComplete="off"
                  disabled={status !== "connected"}
                  onChange={(e) => setInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="ch-send"
                  disabled={status !== "connected" || !input.trim()}
                  aria-label="Send message"
                >
                  <FiSend />
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default ChatMessage;