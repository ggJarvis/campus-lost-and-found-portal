import React from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import "./Claim.css";

export const formatDate = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  if (!m) return value || "-";
  return new Date(m[1], m[2] - 1, m[3]).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// The server's plain-text reason if it sent one, otherwise a general message
export const reason = (err) => {
  const data = err?.response?.data;
  return typeof data === "string" && data && !data.startsWith("<")
    ? data
    : "That didn't work. The server may be waking up, so please try again in a minute.";
};

const Page = ({ title, subtitle, back, children }) => {
  const navigate = useNavigate();
  return (
    <div className="cl-page">
      <header className="cl-topbar">
        <img src={`${process.env.PUBLIC_URL}/img.jpg`} alt="Campus Compass Lost & Found" />
        <button type="button" className="cl-btn cl-ghost" onClick={() => navigate(back)}>
          <FiArrowLeft /> Back to menu
        </button>
      </header>
      <main className="cl-main">
        <h1>{title}</h1>
        <p className="cl-sub">{subtitle}</p>
        {children}
      </main>
    </div>
  );
};

export default Page;
