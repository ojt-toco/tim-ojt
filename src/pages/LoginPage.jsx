import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/api";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { findRegisteredUser } from "../utils/authStorage.js";

export default function LoginPage({ currentUser, onLogin, onLogout, onShowToast }) {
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
      const user = data?.user || { email: trimmedEmail };
      onLogin(user);
      onShowToast?.(`Berhasil masuk sebagai ${user.email || trimmedEmail}`);
      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.error || "Login gagal, silakan coba lagi."
      );
    } finally {
      setIsSubmitting(false);
    }
    const registeredUser = findRegisteredUser(trimmedEmail);
    const userPayload = registeredUser
      ? { email: registeredUser.email, nama: registeredUser.nama }
      : { email: trimmedEmail };

    onLogin(userPayload);
    onShowToast?.(`Berhasil masuk sebagai ${userPayload.nama || userPayload.email}`);
    navigate("/");
  };

  if (currentUser) {
    return (
      <section className="page on" id="p-login">
        <div className="sec alt login-sec">
          <div className="w login-wrap">
            <div className="card login-card">
              <div className="eyebrow">SESI AKTIF</div>
              <h1 className="login-title">Sudah masuk</h1>
              <p className="mut sm" style={{ marginBottom: 20 }}>
                Anda sedang masuk sebagai{" "}
                <strong>
                  {currentUser.nama
                    ? `${currentUser.nama} (${currentUser.email})`
                    : currentUser.email}
                </strong>
                .
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="btn p" to="/">
                  Kembali ke Beranda
                </Link>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    onLogout();
                    onShowToast?.("Anda telah keluar.");
                  }}
                >
                  Keluar
                </button>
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
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                  >
                    {showPassword ? <FiEye/> : <FiEyeOff/>}
                  </button>
                </div>
              </div>

              {error ? (
                <p className="login-err" role="alert">
                  {error}
                </p>
              ) : null}

              <button type="submit" className="btn p login-submit" disabled={isSubmitting}>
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
