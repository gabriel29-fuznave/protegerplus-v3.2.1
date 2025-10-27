import React, { useEffect, useState, useCallback } from "react";
import Loading from "./components/Loading";
import Login from "./components/Login";
import Register from "./components/Register";
import "./App.css";

function App() {
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [protectedData, setProtectedData] = useState(null);
  const [error, setError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  const fetchProtectedData = useCallback(async (token) => {
    try {
      const res = await fetch(`http://localhost:9000/protected`, {  // URL completa
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.message);
        setProtectedData(data.data);
      } else {
        logout();
      }
    } catch (err) {
      setError("Erro ao carregar dados protegidos");
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      setIsLoggedIn(true);
      fetchProtectedData(token);
    }
    setLoading(false);
  }, [fetchProtectedData]);

  const handleLogin = async (username, password) => {
    try {
      const res = await fetch(`http://localhost:9000/login`, {  // URL completa
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        setIsLoggedIn(true);
        fetchProtectedData(data.token);
        setError("");
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError("Erro de rede");
    }
  };

  const handleRegister = async (username, password) => {
    try {
      const res = await fetch(`http://localhost:9000/register`, {  // URL completa
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok) {
        setError("Registro bem-sucedido! Faça login.");
        setIsRegistering(false);
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError("Erro de rede");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setIsLoggedIn(false);
    setUser(null);
    setProtectedData(null);
  };

  if (loading) return <Loading />;

  return (
    <div className="app">
      {!isLoggedIn ? (
        <div>
          {isRegistering ? (
            <Register onRegister={handleRegister} onSwitch={() => setIsRegistering(false)} error={error} />
          ) : (
            <Login onLogin={handleLogin} onSwitch={() => setIsRegistering(true)} error={error} />
          )}
        </div>
      ) : (
        <div className="dashboard">
          <h1>Dashboard Proteger 🚀</h1>
          <p>{user}</p>
          {protectedData && <p>Hora atual do BD: {protectedData[0]?.current_time}</p>}
          <button onClick={logout}>Logout</button>
        </div>
      )}
    </div>
  );
}

export default App;