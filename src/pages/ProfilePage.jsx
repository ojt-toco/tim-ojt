import { Link, useNavigate } from "react-router-dom";

function getUserDisplayName(user) {
  return user?.nama || user?.username || user?.name || user?.email || "Pengguna";
}

function getUserInitial(user) {
  const name = getUserDisplayName(user);
  return name.trim().charAt(0).toUpperCase() || "U";
}

export default function ProfilePage({ currentUser, onLogout, onShowToast }) {
  const navigate = useNavigate();

  if (!currentUser) {
    return (
      <section className="page on" id="p-profile">
        <div className="sec alt">
          <div className="w" style={{ maxWidth: "520px" }}>
            <div className="card" style={{ padding: "28px", textAlign: "center" }}>
              <div className="eyebrow">PROFIL PESERTA</div>
              <h1 style={{ fontSize: "24px", marginBottom: "10px" }}>
                Anda belum masuk
              </h1>
              <p className="sm mut" style={{ marginBottom: "20px" }}>
                Silakan masuk terlebih dahulu untuk melihat halaman profil.
              </p>
              <Link className="btn p" to="/login">
                Masuk ke Akun
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const displayName = getUserDisplayName(currentUser);
  const initial = getUserInitial(currentUser);

  const handleLogoutClick = () => {
    onLogout?.();
    onShowToast?.("Anda telah keluar.");
    navigate("/login");
  };

  return (
    <section className="page on" id="p-profile">
      <div className="sec alt" style={{ minHeight: "70vh", display: "flex", alignItems: "center" }}>
        <div className="w" style={{ maxWidth: "540px", width: "100%" }}>
          <div className="card" style={{ padding: "32px" }}>
            <div className="eyebrow" style={{ marginBottom: "12px" }}>
              PROFIL SAYA
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                marginBottom: "24px",
              }}
            >
              {/* Avatar Lingkaran Inisial Nama Depan */}
              <div
                aria-label={`Avatar ${displayName}`}
                style={{
                  width: "68px",
                  height: "68px",
                  minWidth: "68px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "28px",
                  fontWeight: 700,
                  background: "var(--pri, #2563eb)",
                  color: "#fff",
                  userSelect: "none",
                }}
              >
                {initial}
              </div>

              <div>
                <h1 style={{ fontSize: "24px", margin: "0 0 4px 0" }}>
                  {displayName}
                </h1>
                <div className="sm mut">
                  {currentUser.email || "Peserta On the Job Training"}
                </div>
              </div>
            </div>

            <div
              style={{
                borderTop: "1px solid var(--line)",
                borderBottom: "1px solid var(--line)",
                padding: "16px 0",
                marginBottom: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
              }}
            >
              <div>
                <div className="sm mut">Nama / Username</div>
                <div style={{ fontWeight: 600 }}>{displayName}</div>
              </div>

              {currentUser.email ? (
                <div>
                  <div className="sm mut">Email</div>
                  <div style={{ fontWeight: 600 }}>{currentUser.email}</div>
                </div>
              ) : null}
            </div>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <Link className="btn" to="/">
                ← Kembali ke Beranda
              </Link>
              <button
                type="button"
                className="btn p"
                onClick={handleLogoutClick}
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