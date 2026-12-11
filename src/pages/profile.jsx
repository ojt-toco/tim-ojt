import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');

    // Proteksi route: jika belum login, kembalikan ke halaman login
    if (!token || !savedUser) {
      navigate('/login');
      return;
    }

    setUser(JSON.parse(savedUser));
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (!user) return null;

  const initial = user.username ? user.username.charAt(0).toUpperCase() : 'U';

  return (
    <div className="container mt-5">
      <div className="row justify-content-center">
        <div className="col-md-6">
          <div className="card shadow-sm border-0">
            <div className="card-body text-center p-5">
              {/* Avatar Besar Inisial Nama Depan */}
              <div
                className="rounded-circle bg-primary text-white d-flex justify-content-center align-items-center fw-bold mx-auto mb-3 shadow-sm"
                style={{ width: '90px', height: '90px', fontSize: '36px' }}
              >
                {initial}
              </div>

              <h3 className="fw-bold mb-1">{user.username}</h3>
              <p className="text-muted mb-4">{user.email || 'Anggota Tim OJT'}</p>

              <hr />

              <div className="text-start my-4">
                <div className="mb-3">
                  <small className="text-muted d-block">Username</small>
                  <span className="fw-semibold">{user.username}</span>
                </div>
                {user.email && (
                  <div className="mb-3">
                    <small className="text-muted d-block">Email</small>
                    <span className="fw-semibold">{user.email}</span>
                  </div>
                )}
              </div>

              <div className="d-grid gap-2">
                <button
                  onClick={() => navigate('/')}
                  className="btn btn-outline-secondary"
                >
                  Kembali ke Beranda
                </button>
                <button
                  onClick={handleLogout}
                  className="btn btn-danger"
                >
                  Keluar dari Akun
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;