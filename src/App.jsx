import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Toast from "./components/Toast.jsx";
import { statuses, tasks } from "./data/ojtData.js";
import BerandaPage from "./pages/BerandaPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MemberDashboardPage from "./pages/MemberDashboardPage.jsx";
import PembimbingDashboardPage from "./pages/PembimbingDashboardPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import SiswaFormPage from "./pages/SiswaFormPage.jsx";
import SiswaPage from "./pages/SiswaPage.jsx";
import TargetPage from "./pages/TargetPage.jsx";
import TaskFormPage from "./pages/TaskFormPage.jsx";
import TugasFormPage from "./pages/TugasFormPage.jsx";
import TugasPage from "./pages/TugasPage.jsx";
import { logout } from "./services/api.js";
import Antigravity from "./pages/Antigravity.jsx";
import {
  clearStoredUser,
  getStoredUser,
  saveStoredUser,
} from "./utils/authStorage.js";

const routeTitles = {
  "/": "Beranda",
  "/antigravity": "Antigravity",
  "/target": "Target",
  "/tugas": "Tugas tim",
  "/tugas/tambah": "Tambah Tugas",
  "/tugas/antigravity/tambah": "Tambah Tugas",
  "/siswa": "Daftar siswa",
  "/siswa/tambah": "Tambah Siswa",
  "/profile": "Profile",
  "/member": "Dashboard Member",
  "/pembimbing": "Dashboard Pembimbing",
  "/login": "Login",
  "/register": "Register",
};

function App() {
  const { pathname } = useLocation();
  const [taskFilter, setTaskFilter] = useState("all");
  const [taskStatuses, setTaskStatuses] = useState(() =>
    tasks.map((task) => task[5])
  );
  const [toastMessage, setToastMessage] = useState("");
  const [currentUser, setCurrentUser] = useState(() =>
    localStorage.getItem("token") ? getStoredUser() : null
  );

  const isAuthPage = pathname === "/register" || pathname === "/login";

  useEffect(() => {
    const pageTitle =
      pathname.startsWith("/tugas/edit/") ||
      pathname.startsWith("/tugas/antigravity/edit/")
        ? "Edit Tugas"
        : pathname.startsWith("/siswa/edit/")
          ? "Edit Siswa"
          : routeTitles[pathname] || "Beranda";
    document.title = `${pageTitle} • toco.id`;
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!toastMessage) return undefined;

    const timeout = window.setTimeout(() => setToastMessage(""), 2200);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  useEffect(() => {
    const handleStorageChange = () => {
      setCurrentUser(localStorage.getItem("token") ? getStoredUser() : null);
    };

    const handleAuthExpired = () => {
      clearStoredUser();
      setCurrentUser(null);
      setToastMessage("Sesi login berakhir, silakan masuk kembali.");
    };

    window.addEventListener("storage", handleStorageChange);
    window.addEventListener("auth:expired", handleAuthExpired);
    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("auth:expired", handleAuthExpired);
    };
  }, []);

  const showToast = (message) => setToastMessage(message);

  const handleLogin = (user) => {
    const savedUser = saveStoredUser(user);
    setCurrentUser(savedUser);
  };

  const changeTaskStatus = (index) => {
    const nextStatus = (taskStatuses[index] + 1) % statuses.length;

    setTaskStatuses((current) =>
      current.map((status, taskIndex) =>
        taskIndex === index ? nextStatus : status
      )
    );

    showToast(`${tasks[index][0]} diubah menjadi ${statuses[nextStatus]}`);
  };

  const handleLogout = () => {
    logout();
    clearStoredUser();
    setCurrentUser(null);
  };

  return (
    <>
      {!isAuthPage && <Header currentUser={currentUser} />}

      <main>
        <Routes>
          {/* Halaman Publik (Bisa diakses tanpa login) */}
          <Route
            path="/"
            element={
              <BerandaPage onSelectTeamTasks={() => setTaskFilter("all")} />
            }
          />

          <Route path="/target" element={<TargetPage />} />

          <Route
            path="/tugas"
            element={
              <TugasPage
                currentUser={currentUser}
                taskFilter={taskFilter}
                onFilterChange={setTaskFilter}
                taskStatuses={taskStatuses}
                onChangeTaskStatus={changeTaskStatus}
                onShowToast={showToast}
              />
            }
          />

          <Route
            path="/siswa"
            element={
              <SiswaPage currentUser={currentUser} onShowToast={showToast} />
            }
          />
          <Route path="/antigravity" element={<Antigravity />} />

          <Route
            path="/login"
            element={
              <LoginPage
                currentUser={currentUser}
                onLogin={handleLogin}
                onShowToast={showToast}
              />
            }
          />

          <Route
            path="/register"
            element={
              <RegisterPage onLogin={handleLogin} onShowToast={showToast} />
            }
          />

          {/* Halaman Terkunci (Wajib login) */}
          <Route
            path="/member"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member"]}>
                <MemberDashboardPage
                  currentUser={currentUser}
                  onLogout={handleLogout}
                  onShowToast={showToast}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/pembimbing"
            element={
              <ProtectedRoute
                currentUser={currentUser}
                allowedRoles={["pembimbing", "admin"]}
              >
                <PembimbingDashboardPage
                  currentUser={currentUser}
                  onLogout={handleLogout}
                  onShowToast={showToast}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute currentUser={currentUser}>
                <ProfilePage
                  currentUser={currentUser}
                  onLogout={handleLogout}
                  onShowToast={showToast}
                />
              </ProtectedRoute>
            }
          />

          {/* Form CRUD Team Gemini */}
          <Route
            path="/tugas/tambah"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member", "admin"]}>
                <TugasFormPage onShowToast={showToast} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tugas/edit/:id"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member", "admin"]}>
                <TugasFormPage onShowToast={showToast} />
              </ProtectedRoute>
            }
          />

          {/* Form CRUD Team Antigravity */}
          <Route
            path="/tugas/antigravity/tambah"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member", "admin"]}>
                <TaskFormPage onShowToast={showToast} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/tugas/antigravity/edit/:id"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member", "admin"]}>
                <TaskFormPage onShowToast={showToast} />
              </ProtectedRoute>
            }
          />

          <Route
            path="/siswa/tambah"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member", "admin"]}>
                <SiswaFormPage
                  currentUser={currentUser}
                  onShowToast={showToast}
                />
              </ProtectedRoute>
            }
          />

          <Route
            path="/siswa/edit/:id"
            element={
              <ProtectedRoute currentUser={currentUser} allowedRoles={["member", "admin"]}>
                <SiswaFormPage
                  currentUser={currentUser}
                  onShowToast={showToast}
                />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {!isAuthPage && <Footer />}

      <Toast message={toastMessage} />
    </>
  );
}

export default App;
