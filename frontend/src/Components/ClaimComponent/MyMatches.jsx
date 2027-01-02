import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { FiArrowLeft, FiCheck, FiSend } from "react-icons/fi";
import { reason } from "./Page";
import { getMyMatches } from "../../Services/MatchItemService";
import "./PrivateChat.css";

const keyOf = (m) => `${m.lostItemId}:${m.foundItemId}`;
const urlOf = (m) => `/lostfound/messages/${m.lostItemId}/${m.foundItemId}`;
const roleOf = (m) => (m.side === "lost" ? "Finder" : "Owner");
const nameOf = (m) => m.otherName || roleOf(m);

const clock = (ts) =>
  new Date(ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

const dayLabel = (ts) => {
  const day = new Date(ts);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day.toDateString() === new Date().toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

// Their profile photo, or their initial if they have not added one
const Avatar = ({ match }) => {
  const [missing, setMissing] = useState(false);
  return (
    <span className="pc-avatar">
      {missing ? (
        nameOf(match).charAt(0).toUpperCase()
      ) : (
        <img src={`${urlOf(match)}/photo`} alt="" onError={() => setMissing(true)} />
      )}
    </span>
  );
};

// Where the item is now, and the code to show at the admin office
const Handover = ({ match }) => {
  const when = (ts) => new Date(ts).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  let text = match.side === "lost"
    ? "Waiting for the finder to drop your item at the admin office."
    : "Please drop the item at the admin office.";
  if (match.receivedAt) {
    text = `Received at the office on ${when(match.receivedAt)}.`;
    if (match.side === "lost") text += " Collect it with your student ID.";
  }
  if (match.returnedAt) text = `Returned to the owner on ${when(match.returnedAt)}.`;
  const code = match.dropCode || match.collectCode;

  return (
    <div className="alert alert-info m-2 py-2 small" role="status">
      {text}
      {code && (
        <div>
          Your {match.dropCode ? "drop-off" : "collection"} code: <strong className="fs-5">{code}</strong>.
          Show it only to the admin.
        </div>
      )}
    </div>
  );
};

// One conversation. It checks for new messages every 4 seconds
const Conversation = ({ match, onBack, onMessages }) => {
  const url = urlOf(match);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef(null);
  const atBottom = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await axios.get(url);
      setMessages(res.data);
      onMessages(keyOf(match), res.data);
      setError("");
    } catch (err) {
      setError(reason(err));
    }
  }, [url, match, onMessages]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [load]);

  // Follow new messages, unless the reader has scrolled up
  useEffect(() => {
    const el = listRef.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = async (e) => {
    e?.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await axios.post(url, { content: text });
      setText("");
      atBottom.current = true;
      await load();
    } catch (err) {
      setError(reason(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="pc-chat" aria-label={`Chat about ${match.itemName}`}>
      <header className="pc-head">
        <button type="button" className="pc-icon pc-back" onClick={onBack} aria-label="Back to chats">
          <FiArrowLeft />
        </button>
        <Avatar match={match} />
        <span className="pc-title">
          <strong>{nameOf(match)}</strong>
          <small>{roleOf(match)} · {match.itemName}</small>
        </span>
      </header>

      <Handover match={match} />

      <div
        className="pc-messages"
        ref={listRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
      >
        <p className="pc-note">Only you and the {roleOf(match).toLowerCase()} can see this chat.</p>
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const newDay = !prev || dayLabel(prev.time) !== dayLabel(m.time);
          const first = newDay || prev.mine !== m.mine;
          return (
            <React.Fragment key={m.id}>
              {newDay && <div className="pc-day">{dayLabel(m.time)}</div>}
              <div className={`pc-msg ${m.mine ? "pc-mine" : ""} ${first ? "pc-first" : ""}`}>
                {m.content}
                <small>
                  {clock(m.time)}
                  {m.mine && <FiCheck aria-label="Sent" />}
                </small>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {error && <p className="pc-error" role="alert">{error}</p>}
      <form className="pc-bar" onSubmit={send}>
        <textarea
          rows={Math.min(4, text.split("\n").length)}
          value={text}
          maxLength={500}
          placeholder="Type a message"
          aria-label="Message"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter sends on a computer; on touch keyboards it makes a new line
            if (e.key === "Enter" && !e.shiftKey && !window.matchMedia?.("(pointer: coarse)").matches) {
              send(e);
            }
          }}
        />
        <button type="submit" disabled={sending || !text.trim()} aria-label="Send message">
          <FiSend />
        </button>
      </form>
    </section>
  );
};

const MyMatches = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [matches, setMatches] = useState([]);
  const [last, setLast] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const remember = useCallback((key, messages) => {
    setLast((prev) => ({ ...prev, [key]: messages[messages.length - 1] }));
  }, []);

  useEffect(() => {
    getMyMatches()
      .then((res) => {
        setMatches(res.data);
        // last message of each chat, for the list
        res.data.forEach((m) =>
          axios.get(urlOf(m)).then((r) => remember(keyOf(m), r.data)).catch(() => {})
        );
      })
      .catch((err) => setError(reason(err)))
      .finally(() => setLoading(false));
  }, [remember]);

  // The open chat is kept in the address, so the phone's back button closes it
  const active = matches.find((m) => keyOf(m) === params.get("chat"));

  return (
    <div className={`pc-page ${active ? "pc-open" : ""}`}>
      <div className="pc-app">
        <aside className="pc-list">
          <header className="pc-head">
            <button type="button" className="pc-icon" onClick={() => navigate("/StudentMenu")} aria-label="Back to menu">
              <FiArrowLeft />
            </button>
            <span className="pc-title"><strong>Chats</strong></span>
          </header>
          {error && <p className="pc-error" role="alert">{error}</p>}
          {loading && <p className="pc-empty">Loading your chats...</p>}
          {!loading && !error && matches.length === 0 && (
            <p className="pc-empty">No chats yet. One opens when an item of yours is matched.</p>
          )}
          <ul>
            {matches.map((m) => {
              const message = last[keyOf(m)];
              return (
                <li key={keyOf(m)}>
                  <button
                    type="button"
                    className={`pc-row ${active === m ? "pc-active" : ""}`}
                    onClick={() => setParams({ chat: keyOf(m) }, { replace: Boolean(active) })}
                  >
                    <Avatar match={m} />
                    <span className="pc-title">
                      <strong>{nameOf(m)}</strong>
                      <em>{m.itemName}</em>
                      <small>
                        {message
                          ? `${message.mine ? "You: " : ""}${message.content}`
                          : `Say hello to the ${roleOf(m).toLowerCase()}`}
                      </small>
                    </span>
                    {message && <time>{dayLabel(message.time) === "Today" ? clock(message.time) : dayLabel(message.time)}</time>}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {active ? (
          <Conversation key={keyOf(active)} match={active} onMessages={remember}
            onBack={() => setParams({}, { replace: true })} />
        ) : (
          <div className="pc-placeholder">Select a chat to start messaging</div>
        )}
      </div>
    </div>
  );
};

export default MyMatches;
