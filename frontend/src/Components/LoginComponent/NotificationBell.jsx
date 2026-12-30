import React, { useEffect, useState } from "react";
import axios from "axios";
import { FiBell } from "react-icons/fi";
import { getMyMatches } from "../../Services/MatchItemService";
import "./NotificationBell.css";

const pairId = (m) => `${m.lostItemId}:${m.foundItemId}`;

const readSeen = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
};

const NotificationBell = () => {
  const [matches, setMatches] = useState([]);
  const [seenKey, setSeenKey] = useState("");
  const [seen, setSeen] = useState([]);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([axios.get("/lostfound/user"), getMyMatches()])
      .then(([user, res]) => {
        const key = `seenMatches:${user.data}`;
        setSeenKey(key);
        setSeen(readSeen(key));
        setMatches(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => setFailed(true));
  }, []);

  const unseen = matches.filter((m) => !seen.includes(pairId(m)));

  // Matches stay highlighted while the panel is open and count as seen once it closes
  const toggle = () => {
    if (open && seenKey) {
      const all = matches.map(pairId);
      localStorage.setItem(seenKey, JSON.stringify(all));
      setSeen(all);
    }
    setOpen(!open);
  };

  return (
    <div className="nb-wrap">
      <button
        type="button"
        className="nb-btn"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`Notifications, ${unseen.length} new`}
      >
        <FiBell />
        {unseen.length > 0 && <span className="nb-count">{unseen.length}</span>}
      </button>

      {open && (
        <div className="nb-panel">
          {failed && <p>Couldn't load notifications. Refresh to try again.</p>}
          {!failed && matches.length === 0 && <p>No matches yet.</p>}
          {matches.map((m) => (
            <p key={pairId(m)} className={seen.includes(pairId(m)) ? "" : "nb-new"}>
              {m.side === "lost"
                ? `Your lost item "${m.itemName}" (${m.lostItemId}) has been matched.`
                : `The item you found, "${m.itemName}" (${m.foundItemId}), has been matched.`}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
