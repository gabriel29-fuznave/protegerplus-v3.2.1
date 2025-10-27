import React from "react";
import "./Loading.css";

export default function Loading() {
  return (
    <div className="loading-screen">
      <div className="spinner"></div>
      <h2>Proteger</h2>
      <p>Carregando...</p>
    </div>
  );
}