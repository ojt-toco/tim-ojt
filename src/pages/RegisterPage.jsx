import { useState } from "react";
import { FiEye, FiEyeOff, FiLock, FiMail, FiUser } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { register } from "../services/api";
import { getRoleHomePath, saveRegisteredUser } from "../utils/authStorage.js";

export default function RegisterPage({ onLogin, onShowToast }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nama: "",
    email: "",
    password: "",
    role: "member",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedNama = formData.nama.trim();
    const trimmedEmail = formData.email.trim();

    if (!trimmedNama) {
      onShowToast?.("Nama lengkap wajib diisi");
      return;
    }

    if (formData.password.length < 8) {
      onShowToast?.("Password minimal 8 karakter");
      return;
    }

    setIsSubmitting(true);
    try {
      const data = await register({
        name: trimmedNama,
        email: trimmedEmail,
        password: formData.password,
        role: formData.role,
      });

      // Simpan ke authStorage lokal sebagai cadangan
      saveRegisteredUser?.({
        nama: trimmedNama,
        email: trimmedEmail,
      });

      const resolvedNama =
        data?.user?.nama ||
        data?.user?.name ||
        data?.user?.username ||
        trimmedNama;

      const userPayload = {
        ...(data?.user || {}),
        email: data?.user?.email || trimmedEmail,
        nama: resolvedNama,
        username: data?.user?.username || resolvedNama,
        role: String(data?.user?.role || formData.role || "member").toLowerCase(),
      };

      // Simpan user ke localStorage & langsung login
      localStorage.setItem("user", JSON.stringify(userPayload));
      onLogin?.(userPayload);

      onShowToast?.(`Akun ${resolvedNama} berhasil didaftarkan & masuk!`);
      navigate(getRoleHomePath(userPayload));
    } catch (error) {
      const message =
        error.response?.data?.error ||
        error.message ||
        "Registrasi gagal, silakan coba lagi.";
      onShowToast?.(message);
    } finally {
      setIsSubmitting(false);
    }
  };
  const inputStyle = {
    width: "100%",
    padding: "11px 14px 11px 40px",
    borderRadius: "10px",
    border: "1px solid var(--line)",
    background: "var(--alt)",
    color: "var(--ink)",
    fontSize: "14px",
    fontFamily: "inherit",
  };

  const labelStyle = {
    display: "block",
    fontSize: "13px",
    fontWeight: 500,
    color: "var(--ink)",
  };

  const leftIconStyle = {
    position: "absolute",
    left: "14px",
    top: "50%",
    transform: "translateY(-50%)",
    color: "var(--mut)",
    pointerEvents: "none",
  };

  return (
    <section
      className="page on"
      id="p-register"
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 0",
      }}
    >
      <div className="w" style={{ maxWidth: "460px", width: "100%" }}>
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div className="logo" style={{ marginBottom: "12px" }}>
            OJT <span>/ TOCO</span>
          </div>
          <div className="eyebrow" style={{ marginBottom: "8px" }}>
            AKSES PORTAL / REGISTRASI PESERTA
          </div>
          <h2 style={{ fontSize: "28px", marginBottom: "8px" }}>
            Buat akun baru.
          </h2>
          <p className="sm mut" style={{ maxWidth: "380px", margin: "0 auto" }}>
            Daftarkan akun anggota OJT untuk mengelola profil CV dan memantau
            progres harian.
          </p>
        </div>

        <div className="card" style={{ padding: "28px" }}>
          <form
            onSubmit={handleSubmit}
            style={{ display: "flex", flexDirection: "column", gap: "16px" }}
          >
            <div>
              <label style={labelStyle} htmlFor="reg-nama">
                Nama Lengkap
              </label>
              <div style={{ position: "relative", marginTop: "6px" }}>
                <FiUser size={17} style={leftIconStyle} />
                <input
                  id="reg-nama"
                  type="text"
                  name="nama"
                  value={formData.nama}
                  onChange={handleChange}
                  required
                  placeholder="Masukkan nama lengkap"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle} htmlFor="reg-email">
                Email
              </label>
              <div style={{ position: "relative", marginTop: "6px" }}>
                <FiMail size={17} style={leftIconStyle} />
                <input
                  id="reg-email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="nama@email.com"
                  style={inputStyle}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle} htmlFor="reg-role">
                Peran Pengguna
              </label>
              <select
                id="reg-role"
                name="role"
                value={formData.role}
                onChange={handleChange}
                style={{
                  ...inputStyle,
                  paddingLeft: "14px",
                  marginTop: "6px",
                }}
              >
                <option value="member">Member (Peserta OJT)</option>
                <option value="pembimbing">Pembimbing (Supervisor/Mentor)</option>
              </select>
            </div>

            <div>
              <label style={labelStyle} htmlFor="reg-pass">
                Password
              </label>
              <div style={{ position: "relative", marginTop: "6px" }}>
                <FiLock size={17} style={leftIconStyle} />
                <input
                  id="reg-pass"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="Minimal 8 karakter"
                  style={{
                    ...inputStyle,
                    paddingRight: "42px",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Tampilkan password"
                  }
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    padding: "4px",
                    display: "flex",
                    alignItems: "center",
                    color: "var(--mut)",
                  }}
                >
                  {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn p"
              disabled={isSubmitting}
              style={{
                width: "100%",
                justifyContent: "center",
                marginTop: "6px",
              }}
            >
              {isSubmitting ? "Mendaftar..." : "Daftar"}
            </button>
          </form>

          <p
            className="sm mut"
            style={{ textAlign: "center", marginTop: "18px" }}
          >
            Sudah punya akun?{" "}
            <Link to="/login" style={{ color: "var(--pri)", fontWeight: 600 }}>
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
