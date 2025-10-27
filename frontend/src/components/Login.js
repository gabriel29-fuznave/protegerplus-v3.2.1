
import React, { useState } from "react";

export default function Login({ onLogin, onSwitch, error }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(username, password);
  };

  return (
    <div className="form">
      <h2>Login no Proteger</h2>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit">Entrar</button>
      </form>
      <p className="switch" onClick={onSwitch}>Não tem conta? Registre-se</p>
      {error && <p className="error">{error}</p>}
    </div>
  );
}