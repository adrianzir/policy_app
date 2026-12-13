import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

function Clientpage({ currentClient, onLoginSuccess, onLogout }) {
  const [rut, setRut] = useState('');
  const [password, setPassword] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Las pólizas las filtra el servidor usando el RUT del token JWT (sin enviar el listado completo)
  const fetchPolicies = async (search = '') => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const data = await api.clients.getPolicies(search);
      setPolicies(data);
      if (data.length === 0) {
        setSuccess('No se encontraron pólizas asociadas a este RUT.');
      }
    } catch (err) {
      setError(err.message || 'Error al cargar las pólizas.');
      setPolicies([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentClient) {
      fetchPolicies();
    }
  }, [currentClient]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const response = await api.clients.login(rut, password);
      // Guardamos el token JWT junto con los datos del cliente para las peticiones autenticadas
      const client = { ...response.client, token: response.token };
      onLoginSuccess(client);
      setRut('');
      setPassword('');
      setSearchQuery('');
      setSuccess('Inicio de sesión exitoso. Consultando tus pólizas...');
      await fetchPolicies();
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión. Verifica tus credenciales.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    if (!currentClient) {
      return;
    }
    fetchPolicies(searchQuery);
  };

  const formatCurrency = (value) => {
    if (value === null || value === undefined || value === '') {
      return 'N/A';
    }
    const numberValue = Number(value);
    if (Number.isNaN(numberValue)) {
      return value;
    }
    return numberValue.toLocaleString('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    });
  };

  return (
    <div className="client-page-container" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      {!currentClient ? (
        <div className="glass-card client-login-card">
          <h2>Portal de Clientes</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Ingresa con tu RUT y contraseña para consultar tus pólizas activas.
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="client-rut">RUT</label>
              <input
                id="client-rut"
                type="text"
                className="form-control"
                placeholder="12.345.678-9"
                value={rut}
                onChange={(e) => setRut(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="client-password">Contraseña</label>
              <input
                id="client-password"
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Validando credenciales...' : 'Ingresar'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => { setRut(''); setPassword(''); setError(null); setSuccess(null); }}
              style={{ marginTop: '0.75rem' }}
            >
              Limpiar campos
            </button>
          </form>
        </div>
      ) : (
        <div className="glass-card client-portal-card">
          <div className="client-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div>
              <h2>Bienvenido, {currentClient.nombre}</h2>
              <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                RUT: {currentClient.rut}
              </p>
            </div>
          </div>

          <div className="client-panel-actions" style={{ marginTop: '1rem' }}>
            <form onSubmit={handleSearch} className="search-form" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por número de póliza, tipo de seguro o estado"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Buscar entre tus pólizas
              </button>
            </form>
          </div>

          {error && <div className="alert alert-error" style={{ marginTop: '1rem' }}>{error}</div>}
          {success && <div className="alert alert-success" style={{ marginTop: '1rem' }}>{success}</div>}

          <div className="client-policies-table" style={{ marginTop: '1.5rem' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>Cargando tus pólizas...</div>
            ) : policies.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                No hay pólizas disponibles para mostrar.
              </div>
            ) : (
              <div className="table-container">
                <table className="modern-table">
                  <thead>
                    <tr>
                      <th>N° Póliza</th>
                      <th>Tipo de Seguro</th>
                      <th>Vigencia</th>
                      <th>Monto Asegurado</th>
                      <th>Prima</th>
                      <th>Estado</th>
                      <th>Descarga</th>
                    </tr>
                  </thead>
                  <tbody>
                    {policies.map((poliza) => (
                      <tr key={poliza.id}>
                        <td>{poliza.numero_poliza}</td>
                        <td>{poliza.tipo_seguro}</td>
                        <td>{poliza.fecha_inicio?.split('T')[0]} | {poliza.fecha_termino?.split('T')[0]}</td>
                        <td>{formatCurrency(poliza.monto_asegurado)}</td>
                        <td>{formatCurrency(poliza.prima)}</td>
                        <td><span className={`policy-badge ${poliza.estado}`}>{poliza.estado}</span></td>
                        <td>
                          <button
                            className="btn btn-secondary btn-icon-only"
                            type="button"
                            onClick={() => api.policies.downloadPdf(poliza.id, poliza.numero_poliza)}
                          >
                            <i className="fa-solid fa-download" aria-hidden="true"></i>
                            <span className="sr-only">Descargar PDF</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Clientpage;
