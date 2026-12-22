import { Link, Navigate, Route, Routes } from "react-router-dom";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";

export default function App() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <Link className="brand" to="/signup" aria-label="Lasagna Lending home">
          <span className="brand-mark" aria-hidden="true">LL</span>
          <span>Lasagna Lending</span>
        </Link>
      </header>
      <main>
        <Routes>
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="*" element={<Navigate to="/signup" replace />} />
        </Routes>
      </main>
    </div>
  );
}
