import { Link, NavLink } from "react-router-dom";
import Logo from "./Logo.jsx";

const publicNavItems = [
  ["/", "Beranda"],
];

const protectedNavItems = [
  ["/target", "Target OJT"],
  ["/tugas", "Tugas tim"],
  ["/siswa", "Daftar siswa"],
];

export default function Header({ currentUser, onLogout }) {
  const visibleNavItems = currentUser
    ? [...publicNavItems, ...protectedNavItems]
    : publicNavItems;

  return (
    <header>
      <div className="w">
        <Link to="/">
          <Logo />
        </Link>
        <nav aria-label="Navigasi utama">
          {visibleNavItems.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => (isActive ? "on" : "")}
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="hdr-actions">
          <span className="tag">ON THE JOB TRAINING</span>
          {currentUser ? (
            <button
              type="button"
              className="btn-login active"
              onClick={onLogout}
              title={currentUser.email}
            >
              Keluar
            </button>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) => `btn-login${isActive ? " active" : ""}`}
              >
                Login
              </NavLink>
              <NavLink
                to="/register"
                className={({ isActive }) => `btn-register${isActive ? " active" : ""}`}
              >
                Register
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}