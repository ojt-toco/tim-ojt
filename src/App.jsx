
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Footer from "./components/Footer.jsx";
import Header from "./components/Header.jsx";
import Toast from "./components/Toast.jsx";
import { statuses, tasks } from "./data/ojtData.js";
import BerandaPage from "./pages/BerandaPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import SiswaPage from "./pages/SiswaPage.jsx";
import TargetPage from "./pages/TargetPage.jsx";
import TugasPage from "./pages/TugasPage.jsx";
import {
  clearStoredUser,
  getStoredUser,
  saveStoredUser,
} from "./utils/authStorage.js";

const routeTitles = {
  "/": "Beranda",
  "/target": "Target",
  "/tugas": "Tugas",
  "/siswa": "Siswa",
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
  const [currentUser, setCurrentUser] = useState(() => getStoredUser());

  const isAuthPage = pathname === "/register" || pathname === "/login";

  useEffect(() => {
    const pageTitle = routeTitles[pathname] || "Beranda";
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
      setCurrentUser(getStoredUser());
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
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

    showToast(`${tasks[index][0]} diubah menjadi${statuses[nextStatus]}`);
  };

  const handleLogout = () => {
    clearStoredUser();
    setCurrentUser(null);
    showToast("Anda telah keluar.");
  };

  return (
    <>
      {!isAuthPage && (
        <Header
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      <main>
        <Routes>
          <Route
            path="/"
            element={
              <BerandaPage
                onSelectTeamTasks={() => setTaskFilter("all")}
              />
            }
          />

          <Route path="/target" element={<TargetPage />} />

          <Route
            path="/tugas"
            element={
              <TugasPage
                taskFilter={taskFilter}
                onFilterChange={setTaskFilter}
                taskStatuses={taskStatuses}
                onChangeTaskStatus={changeTaskStatus}
              />
            }
          />

          <Route
            path="/siswa"
            element={<SiswaPage onShowToast={showToast} />}
          />

          <Route
            path="/login"
            element={
              <LoginPage
                currentUser={currentUser}
                onLogin={handleLogin}
                onLogout={handleLogout}
                onShowToast={showToast}
              />
            }
          />

          <Route
            path="/register"
            element={<RegisterPage onShowToast={showToast} />}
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
