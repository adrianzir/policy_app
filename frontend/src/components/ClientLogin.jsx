import React, { useState } from "react";
import { api } from "../services/api";

function ClientLogin({ onLoginSuccess }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await api.auth.login(username, password);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || "Error al intentar iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="glass-card">
        <h2 className="login-title">Acceso Personal</h2>
        <p className="login-subtitle">Área de Postventa y Administración</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Nombre de Usuario</label>
            <input
              type="text"
              id="username"
              className="form-control"
              placeholder="Ej: colab1"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginBottom: "2rem" }}>
            <label htmlFor="password">Contraseña</label>
            <input
              type="password"
              id="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", height: "48px" }}
            disabled={loading}
          >
            {loading ? "Iniciando Sesión..." : "Entrar al Sistema"}
          </button>
        </form>

        <div
          style={{
            marginTop: "1.5rem",
            textAlign: "center",
            fontSize: "0.85rem",
            color: "var(--text-muted)",
          }}
        >
          <p>
            Credenciales de prueba: <strong>admin</strong> /{" "}
            <strong>admin123</strong>
          </p>
        </div>
      </div>
    </div>
  );
}

export default ClientLogin;
