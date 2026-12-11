import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();

  // Ambil data user yang disimpan saat login/register berhasil
  // Contoh format di localStorage: { username: "Panji", email: "panji@mail.com" }
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  // Ambil huruf depan username (kapital), default 'U' jika kosong
  const initial = user?.username ? user.username.charAt(0).toUpperCase() : 'U';

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark px-4">
      <Link className="navbar-brand fw-bold" to="/">
        Tim OJT
      </Link>

      <div className="ms-auto d-flex align-items-center">
        {token && user ? (
          /* Tampilan setelah berhasil Login / Register */
          <div className="dropdown">
            <button
              className="btn btn-link text-decoration-none d-flex align-items-center gap-2 dropdown-toggle text-white"
              type="button"
              id="profileDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              {/* Avatar Lingkaran Inisial Nama Depan */}
              <div
                className="rounded-circle bg-primary text-white d-flex justify-content-center align-items-center fw-bold"
                style={{ width: '38px', height: '38px', fontSize: '18px' }}
              >
                {initial}
              </div>
              <span className="d-none d-sm-inline">{user.username}</span>
            </button>

            <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="profileDropdown">
              <li>
                <Link className="dropdown-item" to="/profile">
                  Profile Page
                </Link>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button className="dropdown-item text-danger" onClick={handleLogout}>
                  Keluar (Logout)
                </button>
              </li>
            </ul>
          </div>
        ) : (
          /* Tampilan sebelum Login */
          <div className="d-flex gap-2">
            <Link to="/login" className="btn btn-outline-light btn-sm">
              Masuk
            </Link>
            <Link to="/register" className="btn btn-primary btn-sm">
              Daftar
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;