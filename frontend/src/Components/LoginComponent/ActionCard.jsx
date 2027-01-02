import React, { useEffect, useState } from "react";
import { getMyMatches } from "../../Services/MatchItemService";

// Shown only while the student has something to do at the admin office
const ActionCard = () => {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const load = () =>
      getMyMatches()
        .then((res) => setTasks((Array.isArray(res.data) ? res.data : []).filter((m) => m.dropCode || m.collectCode)))
        .catch(() => {});
    load();
    // pick up changes when the student comes back to this tab
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, []);

  if (tasks.length === 0) return null;

  return (
    <section className="alert alert-warning mt-3" aria-label="Action needed">
      <h5>Action needed</h5>
      {tasks.map((m) => (
        <div key={`${m.lostItemId}:${m.foundItemId}`} className="d-flex flex-wrap align-items-center gap-3 mb-2">
          <span>
            {m.dropCode
              ? `Drop "${m.itemName}" at the admin office.`
              : `"${m.itemName}" is ready to collect. Bring your student ID.`}
          </span>
          <strong style={{ fontSize: 28, letterSpacing: 4 }}>{m.dropCode || m.collectCode}</strong>
        </div>
      ))}
      <small>Show the code only to the admin.</small>
    </section>
  );
};

export default ActionCard;
