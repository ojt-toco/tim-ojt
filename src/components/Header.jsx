import { Link, NavLink } from "react-router-dom";
import { getRoleHomePath } from "../utils/authStorage.js";

function getUserInitial(user) {
  const name = user?.nama || user?.username || user?.name || user?.email || "U";
  return name.trim().charAt(0).toUpperCase() || "U";
}

export default function Header({ currentUser }) {
  const initial = getUserInitial(currentUser);
  const role = String(currentUser?.role || "").toLowerCase();
  const dashboardPath = getRoleHomePath(currentUser);
  const dashboardLabel =
    role === "pembimbing" || role === "admin" ? "Monitoring" : "Daily Task";

  return (
    <header className="hd">
      <div className="w hd-in">
        <Link to="/" className="logo">
          OJT <span>/ TOCO</span>
        </Link>

        <nav className="nav">
          <NavLink to="/">Beranda</NavLink>
          <NavLink to="/target">Target</NavLink>
          <NavLink to="/tugas">Tugas tim</NavLink>
          <NavLink to="/siswa">Daftar siswa</NavLink>
          {currentUser ? (
            <NavLink to={dashboardPath}>{dashboardLabel}</NavLink>
          ) : null}
          <NavLink to="/antigravity">Antigravity</NavLink>     
        </nav>

        <div className="hd-act" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {currentUser ? (
            <Link
              to="/profile"
              aria-label="Profile Page"
              title="Profile Page"
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "15px",
                fontWeight: 700,
                background: "var(--pri, #2563eb)",
                color: "#fff",
                textDecoration: "none",
                userSelect: "none",
              }}
            >
              {initial}
            </Link>
          ) : (
            <Link to="/login" className="btn p">
              Masuk
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}