import React, { useState } from "react";

export default function Register({ onRegister, onSwitch, error }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    onRegister(username, password);
  };

  return (
    <div className="form">
      <h2>Registrar no Proteger</h2>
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
        <button type="submit">Registrar</button>
      </form>
      <p className="switch" onClick={onSwitch}>Já tem conta? Faça login</p>
      {error && <p className="error">{error}</p>}
    </div>
  );
}