import { Routes, Route, Navigate, Link, useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import LoginPage from "./pages/LoginPage";
import GamePage from "./pages/GamePage";
import RankingPage from "./pages/RankingPage";
import AdminPage from "./pages/AdminPage";
import { API_URL } from "./config";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  if (!user) return <Navigate to="/login" replace />;
  return user.role === "admin" ? children : <Navigate to="/jogo" replace />;
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("user") || "null"));
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    navigate("/login");
  }

  useEffect(() => {
    const syncUser = () => setUser(JSON.parse(localStorage.getItem("user") || "null"));
    window.addEventListener("storage", syncUser);
    return () => window.removeEventListener("storage", syncUser);
  }, []);

  const nav = useMemo(() => (
    user ? (
      <header className="topbar">
        <div>
          <div className="brand">🕵️ Agência Detetive das Palavras</div>
          <div className="subtitle">
            {user.name} {user.className ? `• ${user.className}` : "• Área do professor"}
          </div>
        </div>
        <nav className="nav">
          <Link to="/jogo">Jogo</Link>
          <Link to="/ranking">Ranking</Link>
          {user.role === "admin" && <Link to="/admin">Painel do Professor</Link>}
          <button onClick={logout} className="ghost-button">Sair</button>
        </nav>
      </header>
    ) : null
  ), [user]);

  return (
    <div>
      {nav}
      <Routes>
        <Route path="/login" element={<LoginPage apiUrl={API_URL} onLogin={setUser} />} />
        <Route path="/jogo" element={<ProtectedRoute><GamePage apiUrl={API_URL} /></ProtectedRoute>} />
        <Route path="/ranking" element={<ProtectedRoute><RankingPage apiUrl={API_URL} /></ProtectedRoute>} />
        <Route path="/admin" element={<AdminRoute><AdminPage apiUrl={API_URL} /></AdminRoute>} />
        <Route path="*" element={<Navigate to={user ? "/jogo" : "/login"} replace />} />
      </Routes>
    </div>
  );
}
