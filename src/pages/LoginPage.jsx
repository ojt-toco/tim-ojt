import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/api";
import { findRegisteredUser, getRoleHomePath } from "../utils/authStorage.js";
import { FiEye, FiEyeOff } from "react-icons/fi";

function getUserInitial(user) {
  const sourceName =
    user?.nama || user?.username || user?.name || user?.email || "U";
  return sourceName.trim().charAt(0).toUpperCase() || "U";
}

function UserInitialAvatar({ user, size = 44, fontSize = 18 }) {
  const initial = getUserInitial(user);

  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        minWidth: size,
        borderRadius: "50%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: 700,
        fontSize,
        background: "var(--pri, #2563eb)",
        color: "#fff",
        userSelect: "none",
      }}
    >
      {initial}
    </div>
  );
}

export default function LoginPage({ currentUser, onLogin, onShowToast }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setError("Email wajib diisi.");
      return;
    }
    if (!password) {
      setError("Kata sandi wajib diisi.");
      return;
    }

    setError("");
    setIsSubmitting(true);
    try {
      const data = await login({ email: trimmedEmail, password });
      const registeredUser = findRegisteredUser?.(trimmedEmail);

      const resolvedNama =
        data?.user?.nama ||
        data?.user?.username ||
        data?.user?.name ||
        registeredUser?.nama ||
        registeredUser?.username ||
        "";

      const userPayload = {
        ...(data?.user || {}),
        email: data?.user?.email || registeredUser?.email || trimmedEmail,
        nama: resolvedNama,
        username: data?.user?.username || resolvedNama,
        role: String(data?.user?.role || registeredUser?.role || "member").toLowerCase(),
      };

      localStorage.setItem("user", JSON.stringify(userPayload));
      onLogin?.(userPayload);
      onShowToast?.(
        `Berhasil masuk sebagai ${userPayload.nama || userPayload.email}`
      );
      navigate(getRoleHomePath(userPayload));
    } catch (err) {
      setError(
        err?.response?.data?.error ||
          err?.message ||
          "Login gagal, silakan coba lagi."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (currentUser) {
    const displayName =
      currentUser.nama ||
      currentUser.username ||
      currentUser.name ||
      currentUser.email;

    return (
      <section className="page on" id="p-login">
        <div className="sec alt login-sec">
          <div className="w login-wrap">
            <div className="card login-card">
              <div className="eyebrow">SESI AKTIF</div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <UserInitialAvatar user={currentUser} size={48} fontSize={20} />
                <div>
                  <h1 className="login-title" style={{ marginBottom: 2 }}>
                    {displayName}
                  </h1>
                  {currentUser.email ? (
                    <div className="mut sm">{currentUser.email}</div>
                  ) : null}
                </div>
              </div>

              <p className="mut sm" style={{ marginBottom: 20 }}>
                Anda sedang masuk sebagai <strong>{displayName}</strong>
                {currentUser.email && displayName !== currentUser.email
                  ? ` (${currentUser.email})`
                  : ""}
                .
              </p>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="btn p" to={getRoleHomePath(currentUser)}>
                  {String(currentUser.role || "").toLowerCase() === "pembimbing" ||
                  String(currentUser.role || "").toLowerCase() === "admin"
                    ? "Dashboard Pembimbing"
                    : "Dashboard Member"}
                </Link>
                <Link className="btn" to="/profile">
                  Profile Page
                </Link>
                <Link className="btn" to="/">
                  Kembali ke Beranda
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="page on" id="p-login">
      <div className="sec alt login-sec">
        <div className="w login-wrap">
          <div className="card login-card">
            <div className="eyebrow">AKSES PORTAL OJT</div>
            <h1 className="login-title">Masuk ke akun Anda</h1>
            <p className="mut sm" style={{ marginBottom: 22 }}>
              Masuk untuk mengakses dokumentasi dan progres tim On the Job Training.
            </p>

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  type="text"
                  className="input"
                  placeholder="nama@toco.id"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username"
                />
              </div>

              <div className="field">
                <label htmlFor="login-password">Kata Sandi</label>
                <div className="input-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    className="input"
                    placeholder="Masukkan kata sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                    }
                  >
                    {showPassword ? <FiEye /> : <FiEyeOff />}
                  </button>
                </div>
              </div>

              {error ? (
                <p className="login-err" role="alert">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                className="btn p login-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Memproses..." : "Login →"}
              </button>
            </form>

            <p className="sm mut" style={{ textAlign: "center", marginTop: "18px" }}>
              Belum punya akun?{" "}
              <Link to="/register" style={{ color: "var(--pri)", fontWeight: 600 }}>
                Register
              </Link>
            </p>

            <div className="login-foot">
              <Link to="/" className="mut sm">
                ← Kembali ke Beranda
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}