import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

function Dashboard({ currentUser }) {
  const [activeTab, setActiveTab] = useState('policies'); // 'policies' | 'logs'
  const [policies, setPolicies] = useState([]);
  const [logs, setLogs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [filterOptions, setFilterOptions] = useState({ tipos: [], estados: [] });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  // Estados de Modal (Creación y Edición)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('edit');
  const [selectedPolicyId, setSelectedPolicyId] = useState(null);
  // Segundo paso de anulación: evita acciones irreversibles por un clic accidental
  const [confirmAnular, setConfirmAnular] = useState(false);

  // Campos del Formulario
  const [formData, setFormData] = useState({
    numero_poliza: '',
    cliente_rut: '',
    cliente_nombre: '',
    cliente_email: '',
    cliente_telefono: '',
    tipo_seguro: 'Seguro Automotriz',
    fecha_inicio: '',
    fecha_termino: '',
    monto_asegurado: '',
    prima: '',
    estado: 'Activa',
    clausula_especial: ''
  });

  useEffect(() => {
    if (activeTab === 'policies') {
      fetchPolicies();
    } else {
      fetchLogs();
    }
  }, [activeTab]);

  // Cargar las opciones de los desplegables de filtro (tipo de seguro y estado)
  useEffect(() => {
    api.policies
      .getFilters()
      .then((options) => setFilterOptions(options))
      .catch(() => {
        // Si falla, los desplegables quedan solo con la opción "Todos"
      });
  }, []);

  const fetchPolicies = async (search = searchQuery, tipoSeguro = filterTipo, estado = filterEstado) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.policies.getAll(search, tipoSeguro, estado);
      setPolicies(data);
    } catch (err) {
      setError(err.message || 'Error al cargar pólizas.');
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.auth.getLogs();
      setLogs(data);
    } catch (err) {
      setError(err.message || 'Error al cargar la bitácora.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchPolicies(searchQuery, filterTipo, filterEstado);
  };

  // Aplican el filtro al cambiar el desplegable
  const handleTipoChange = (e) => {
    const value = e.target.value;
    setFilterTipo(value);
    fetchPolicies(searchQuery, value, filterEstado);
  };

  const handleEstadoChange = (e) => {
    const value = e.target.value;
    setFilterEstado(value);
    fetchPolicies(searchQuery, filterTipo, value);
  };

  // Limpia todos los filtros y recarga la lista completa
  const handleClearFilters = () => {
    setSearchQuery('');
    setFilterTipo('');
    setFilterEstado('');
    fetchPolicies('', '', '');
  };


  // Abre el modal vacío para registrar una póliza nueva
  const handleOpenCreateModal = () => {
    setActiveTab('policies');
    setModalMode('create');
    setSelectedPolicyId(null);
    setConfirmAnular(false);
    setFormData({
      numero_poliza: '',
      cliente_rut: '',
      cliente_nombre: '',
      cliente_email: '',
      cliente_telefono: '',
      tipo_seguro: 'Seguro Automotriz',
      fecha_inicio: '',
      fecha_termino: '',
      monto_asegurado: '',
      prima: '',
      estado: 'Activa',
      clausula_especial: ''
    });
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (policy) => {
    setModalMode('edit');
    setSelectedPolicyId(policy.id);
    setConfirmAnular(false);
    // Convertir fechas SQL a formato YYYY-MM-DD
    const formatDate = (isoString) => {
      if (!isoString) return '';
      return isoString.split('T')[0];
    };

    setFormData({
      numero_poliza: policy.numero_poliza,
      cliente_rut: policy.cliente_rut,
      cliente_nombre: policy.cliente_nombre,
      cliente_email: policy.cliente_email || '',
      cliente_telefono: policy.cliente_telefono || '',
      tipo_seguro: policy.tipo_seguro,
      fecha_inicio: formatDate(policy.fecha_inicio),
      fecha_termino: formatDate(policy.fecha_termino),
      monto_asegurado: policy.monto_asegurado,
      prima: policy.prima,
      estado: policy.estado,
      clausula_especial: policy.clausula_especial || ''
    });
    setIsModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      if (modalMode === 'create') {
        const response = await api.policies.create(formData);
        setSuccess(response.message || 'Póliza creada exitosamente.');
      } else {
        const response = await api.policies.update(selectedPolicyId, formData);
        setSuccess(response.message || 'Póliza actualizada exitosamente.');
      }
      setIsModalOpen(false);
      fetchPolicies(searchQuery, filterTipo, filterEstado);
    } catch (err) {
      setError(err.message || 'Error al guardar la póliza.');
    }
  };

  const handleDownloadPdf = async (id, numeroPoliza) => {
    try {
      await api.policies.downloadPdf(id, numeroPoliza);
    } catch (err) {
      setError(err.message || 'Error al descargar el PDF.');
    }
  };

  // Anula la póliza: la fecha de hoy queda registrada como fecha de término
  // (aparece en la columna "Vence") y el estado pasa a "Anulada".
  const handleAnular = async () => {
    setError(null);
    setSuccess(null);
    try {
      const response = await api.policies.anular(selectedPolicyId);
      setSuccess(response.message || 'Póliza anulada.');
      setConfirmAnular(false);
      setIsModalOpen(false);
      // Recarga la lista y las opciones de filtro (ahora aparece "Anulada")
      fetchPolicies();
      api.policies
        .getFilters()
        .then((options) => setFilterOptions(options))
        .catch(() => {});
    } catch (err) {
      setError(err.message || 'Error al anular la póliza.');
      setConfirmAnular(false);
    }
  };

  return (
    <div className="dashboard-container" style={{ animation: 'fadeIn 0.4s ease-out' }}>
      <div className="dashboard-header">
        <div>
          <h2>Panel de Gestión Interna</h2>
          <p style={{ color: 'var(--text-muted)' }}>Operaciones y Auditoría de Pólizas</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleOpenCreateModal}
          title="Registrar una nueva póliza"
        >
          <i className="fa-solid fa-plus" aria-hidden="true"></i> Crear Póliza
        </button>
      </div>

      {success && (
        <div className="alert alert-success">
          <i className="fa-solid fa-circle-check" aria-hidden="true"></i> {success}
        </div>
      )}
      
      {error && (
        <div className="alert alert-error">
          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {error}
        </div>
      )}

      <div className="dashboard-tabs">
        <button 
          className={`tab-btn ${activeTab === 'policies' ? 'active' : ''}`}
          onClick={() => setActiveTab('policies')}
        >
          <i className="fa-solid fa-file-shield" aria-hidden="true"></i> Pólizas Registradas
        </button>
        <button 
          className={`tab-btn ${activeTab === 'logs' ? 'active' : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          <i className="fa-solid fa-clock-rotate-left" aria-hidden="true"></i> Bitácora de Auditoría
        </button>
      </div>

      {activeTab === 'policies' ? (
        <div className="tab-content" style={{ animation: 'fadeIn 0.3s ease-out' }}>
          <div className="tab-header-actions">
            <form onSubmit={handleSearch} className="tab-search-wrapper">
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por N° póliza, RUT o nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select
                className="form-control"
                value={filterTipo}
                onChange={handleTipoChange}
                aria-label="Filtrar por tipo de seguro"
                title="Filtrar por tipo de seguro"
              >
                <option value="">Todos los tipos de seguro</option>
                {filterOptions.tipos.map((tipo) => (
                  <option key={tipo} value={tipo}>{tipo}</option>
                ))}
              </select>
              <select
                className="form-control"
                value={filterEstado}
                onChange={handleEstadoChange}
                aria-label="Filtrar por estado"
                title="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                {filterOptions.estados.map((opcion) => (
                  <option key={opcion} value={opcion}>{opcion}</option>
                ))}
              </select>
              <button type="submit" className="btn btn-secondary">Buscar</button>
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>Limpiar</button>
            </form>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Cargando pólizas...</div>
          ) : policies.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No se encontraron pólizas registradas.</div>
          ) : (
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>N° Póliza</th>
                    <th>Asegurado</th>
                    <th>RUT Cliente</th>
                    <th>Tipo Seguro</th>
                    <th>Inicio de Vigencia</th>
                    <th>Vence</th>
                    <th>Monto Asegurado</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {policies.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 'bold' }}>{p.numero_poliza}</td>
                      <td>{p.cliente_nombre}</td>
                      <td>{p.cliente_rut}</td>
                      <td>{p.tipo_seguro}</td>
                      <td>{p.fecha_inicio ? p.fecha_inicio.split('T')[0] : 'N/A'}</td>
                      <td>{p.fecha_termino ? p.fecha_termino.split('T')[0] : 'N/A'}</td>
                      <td>${parseFloat(p.monto_asegurado).toLocaleString('es-CL')}</td>
                      <td>
                        <span className={`policy-badge ${p.estado}`}>{p.estado}</span>
                      </td>
                      <td className="actions-cell">
                        <button 
                          className="btn btn-secondary btn-icon-only" 
                          title="Descargar PDF"
                          onClick={() => handleDownloadPdf(p.id, p.numero_poliza)}
                        >
                          <i className="fa-solid fa-download" aria-hidden="true"></i>
                          <span className="sr-only">Descargar PDF</span>
                        </button>
                        <button 
                          className="btn btn-secondary btn-icon-only" 
                          title="Editar Póliza"
                          onClick={() => handleOpenEditModal(p)}
                        >
                          <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                          <span className="sr-only">Editar Póliza</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="tab-content" style={{ animation: 'fadeIn 0.3s ease-out' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Cargando bitácora de auditoría...</div>
          ) : logs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>No hay operaciones registradas en el historial.</div>
          ) : (
            <div className="table-container">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Operación</th>
                    <th>Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {new Date(log.fecha).toLocaleString('es-CL')}
                      </td>
                      <td>{log.usuario_nombre || 'Cliente / Anónimo'}</td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {log.usuario_rol || 'Público'}
                      </td>
                      <td>
                        <span style={{ 
                          fontWeight: 'bold', 
                          fontSize: '0.8rem',
                          background: 'rgba(255,255,255,0.08)',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px'
                        }}>
                          {log.operacion}
                        </span>
                      </td>
                      <td>{log.descripcion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal de Registro / Edición */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">
                {modalMode === 'create' ? 'Registrar Nueva Póliza' : 'Editar Póliza'}
              </h3>
              <button
                className="modal-close"
                onClick={() => {
                  setConfirmAnular(false);
                  setIsModalOpen(false);
                }}
              >
                ×
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Número de Póliza</label>
                  <input
                    type="text"
                    name="numero_poliza"
                    className="form-control"
                    placeholder="Ej: 26XXXXXX"
                    value={formData.numero_poliza}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} 
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Tipo de Seguro</label>
                  <input
                    name="tipo_seguro" 
                    className="form-control"
                    value={formData.tipo_seguro}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>RUT Cliente</label>
                  <input
                    type="text"
                    name="cliente_rut"
                    className="form-control"
                    placeholder="Ej: 12.345.678-9"
                    value={formData.cliente_rut}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} // El titular no cambia de RUT directamente
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Nombre del Cliente</label>
                  <input
                    type="text"
                    name="cliente_nombre"
                    className="form-control"
                    placeholder="Nombre Completo"
                    value={formData.cliente_nombre}
                    onChange={handleFormChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email del Cliente</label>
                  <input
                    type="email"
                    name="cliente_email"
                    className="form-control"
                    placeholder="correo@ejemplo.com"
                    value={formData.cliente_email}
                    onChange={handleFormChange}
                  />
                </div>
                <div className="form-group">
                  <label>Teléfono Cliente</label>
                  <input
                    type="text"
                    name="cliente_telefono"
                    className="form-control"
                    placeholder="+56 9 XXXX XXXX"
                    value={formData.cliente_telefono}
                    onChange={handleFormChange}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Inicio</label>
                  <input
                    type="date"
                    name="fecha_inicio"
                    className="form-control"
                    value={formData.fecha_inicio}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} // No se puede cambiar la fecha de inicio al editar
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Fecha de Término</label>
                  <input
                    type="date"
                    name="fecha_termino"
                    className="form-control"
                    value={formData.fecha_termino}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} // No se puede cambiar la fecha de término al editar
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Monto Asegurado ($)</label>
                  <input
                    type="number"
                    name="monto_asegurado"
                    className="form-control"
                    placeholder="Monto total cubierto"
                    value={formData.monto_asegurado}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Prima Mensual ($)</label>
                  <input
                    type="number"
                    name="prima"
                    className="form-control"
                    placeholder="Costo mensual"
                    value={formData.prima}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Estado de la Póliza</label>
                <input
                  type="text"
                  name="estado" 
                  className="form-control"
                  value={formData.estado}
                  onChange={handleFormChange}
                  disabled={modalMode === 'edit'}
                />
              </div>

              <div className="form-group">
                <label>Cláusula Especial</label>
                <textarea
                  name="clausula_especial"
                  className="form-control"
                  rows={3}
                  placeholder="Condiciones o cláusulas especiales de la póliza (opcional)"
                  value={formData.clausula_especial}
                  onChange={handleFormChange}
                  style={{ resize: 'vertical', minHeight: '80px' }}
                />
              </div>

              <div className="modal-actions">
                {modalMode === 'edit' && formData.estado !== 'Anulada' && (
                  <div className="anular-group">
                    {confirmAnular ? (
                      <>
                        <span className="anular-aviso">
                          <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                          {' '}Se registrará la fecha de hoy como fecha de término. No se puede deshacer.
                        </span>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => setConfirmAnular(false)}
                        >
                          Volver
                        </button>
                        <button type="button" className="btn btn-danger" onClick={handleAnular}>
                          <i className="fa-solid fa-ban" aria-hidden="true"></i> Sí, anular póliza
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => setConfirmAnular(true)}
                      >
                        <i className="fa-solid fa-ban" aria-hidden="true"></i> Anular Póliza
                      </button>
                    )}
                  </div>
                )}

                {!confirmAnular && (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setConfirmAnular(false);
                        setIsModalOpen(false);
                      }}
                    >
                      Cancelar
                    </button>
                    <button type="submit" className="btn btn-primary">
                      {modalMode === 'create' ? 'Registrar Póliza' : 'Guardar Cambios'}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
