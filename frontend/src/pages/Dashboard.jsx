import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

// Opciones predefinidas de los desplegables del formulario
const TIPOS_SEGURO = [
  'Seguro Automotriz',
  'Seguro de Hogar',
  'Seguro de Vida',
  'Seguro de Salud',
  'Seguro de Viaje',
  'Seguro de Educación',
  'Seguro de Responsabilidad Civil',
  'Seguro Empresarial'
];

const ESTADOS_POLIZA = ['Activa', 'Vencida', 'Anulada'];

// Normaliza un RUT chileno: "123456789" o "12.345.678-9" -> "12.345.678-9".
// Devuelve null cuando el RUT no tiene un formato posible: el cuerpo debe ser
// numérico de 6 a 8 dígitos y el verificador un dígito o K.
const normalizarRut = (valor) => {
  const limpio = String(valor ?? '').replace(/[^0-9kK]/g, '').toUpperCase();
  if (!/^\d{1,8}[0-9K]$/.test(limpio)) return null;
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);
  if (cuerpo.length < 6) return null;
  return `${cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
};

// Valida el formulario y devuelve un objeto { campo: mensaje }.
// En modo 'edit' se omiten las reglas de lista para no bloquear datos
// ya guardados que pudieran tener otro formato.
const validarPoliza = (data, modo = 'create') => {
  const errs = {};
  const esCreacion = modo === 'create';
  const texto = (v) => String(v ?? '').trim();

  // Número de póliza: entero de 1 a 8 dígitos (columna numeric(8,0))
  const numCrudo = texto(data.numero_poliza);
  const num = numCrudo.replace(/\.0+$/, '');
  if (!numCrudo) errs.numero_poliza = 'Ingresa el número de póliza.';
  else if (!/^\d{1,8}$/.test(num))
    errs.numero_poliza = 'Debe ser numérico de 1 a 8 dígitos (ej: 26000001).';

  // Tipo de seguro
  if (!texto(data.tipo_seguro)) errs.tipo_seguro = 'Selecciona un tipo de seguro.';
  else if (esCreacion && !TIPOS_SEGURO.includes(data.tipo_seguro))
    errs.tipo_seguro = 'Selecciona una opción de la lista.';

  // RUT del cliente
  const rut = texto(data.cliente_rut);
  if (!rut) errs.cliente_rut = 'Ingresa el RUT del cliente.';
  else if (!normalizarRut(rut)) errs.cliente_rut = 'Formato inválido. Usa 12.345.678-9.';

  // Nombre del cliente
  const nombre = texto(data.cliente_nombre);
  if (!nombre) errs.cliente_nombre = 'Ingresa el nombre del cliente.';
  else if (nombre.length < 3) errs.cliente_nombre = 'Debe tener al menos 3 caracteres.';
  else if (nombre.length > 100) errs.cliente_nombre = 'Máximo 100 caracteres.';
  else if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'\-]+$/.test(nombre))
    errs.cliente_nombre = 'Solo letras, espacios y acentos.';

  // Email (opcional, pero si viene debe ser válido)
  const email = texto(data.cliente_email);
  if (email.length > 100) errs.cliente_email = 'Máximo 100 caracteres.';
  else if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))
    errs.cliente_email = 'Correo inválido. Ej: correo@ejemplo.com';

  // Teléfono (opcional)
  const tel = texto(data.cliente_telefono);
  if (tel.length > 20) errs.cliente_telefono = 'Máximo 20 caracteres.';
  else if (tel) {
    const digitos = tel.replace(/\D/g, '');
    if (!/^[+\d\s().-]+$/.test(tel)) errs.cliente_telefono = 'Caracteres no permitidos.';
    else if (digitos.length < 8 || digitos.length > 15)
      errs.cliente_telefono = 'Debe tener entre 8 y 15 dígitos.';
  }

  // Fechas de vigencia
  const inicio = texto(data.fecha_inicio);
  const termino = texto(data.fecha_termino);
  if (!inicio) errs.fecha_inicio = 'Selecciona la fecha de inicio.';
  if (!termino) errs.fecha_termino = 'Selecciona la fecha de término.';
  else if (inicio && termino <= inicio)
    errs.fecha_termino = 'Debe ser posterior a la fecha de inicio.';

  // Monto asegurado (numeric(12,2))
  const montoCrudo = texto(data.monto_asegurado);
  const monto = Number(montoCrudo);
  if (!montoCrudo) errs.monto_asegurado = 'Ingresa el monto asegurado.';
  else if (!Number.isFinite(monto)) errs.monto_asegurado = 'Debe ser un número.';
  else if (monto <= 0) errs.monto_asegurado = 'Debe ser mayor a 0.';
  else if (monto > 999999999999) errs.monto_asegurado = 'Máximo 12 dígitos.';

  // Prima mensual (numeric(10,2))
  const primaCruda = texto(data.prima);
  const prima = Number(primaCruda);
  if (!primaCruda) errs.prima = 'Ingresa la prima mensual.';
  else if (!Number.isFinite(prima)) errs.prima = 'Debe ser un número.';
  else if (prima <= 0) errs.prima = 'Debe ser mayor a 0.';
  else if (prima > 9999999999) errs.prima = 'Máximo 10 dígitos.';

  // Estado
  if (!texto(data.estado)) errs.estado = 'Selecciona el estado.';
  else if (esCreacion && !ESTADOS_POLIZA.includes(data.estado))
    errs.estado = 'Selecciona una opción de la lista.';

  return errs;
};

// Mensaje de error que aparece debajo de cada campo
const CampoError = ({ mensaje }) =>
  mensaje ? (
    <span className="field-error">
      <i className="fa-solid fa-circle-exclamation" aria-hidden="true"></i> {mensaje}
    </span>
  ) : null;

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
  // Errores de validación por campo, mostrados dentro del modal
  const [formErrors, setFormErrors] = useState({});

  // Campos del Formulario
  const [formData, setFormData] = useState({
    numero_poliza: '',
    cliente_rut: '',
    cliente_nombre: '',
    cliente_email: '',
    cliente_telefono: '',
    tipo_seguro: '',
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
      tipo_seguro: '',
      fecha_inicio: '',
      fecha_termino: '',
      monto_asegurado: '',
      prima: '',
      estado: 'Activa',
      clausula_especial: ''
    });
    setFormErrors({});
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
    setFormErrors({});
    setIsModalOpen(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
    // Borra el error del campo en cuanto el usuario empieza a corregirlo
    if (formErrors[name]) {
      const resto = { ...formErrors };
      delete resto[name];
      setFormErrors(resto);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validación en el navegador: evita el viaje de ida y vuelta al servidor
    const errores = validarPoliza(formData, modalMode);
    if (Object.keys(errores).length > 0) {
      setFormErrors(errores);
      return;
    }
    setFormErrors({});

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

  // Opciones de los desplegables del modal. Si un registro guardado tiene un
  // valor que ya no está en la lista, se agrega para no perderlo al editar.
  const opcionesTipoSeguro = TIPOS_SEGURO.includes(formData.tipo_seguro)
    ? TIPOS_SEGURO
    : [formData.tipo_seguro, ...TIPOS_SEGURO].filter(Boolean);

  const estadosParaModo = modalMode === 'create'
    ? ESTADOS_POLIZA.filter((e) => e !== 'Anulada')
    : ESTADOS_POLIZA;

  const opcionesEstado = estadosParaModo.includes(formData.estado)
    ? estadosParaModo
    : [formData.estado, ...estadosParaModo].filter(Boolean);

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
      
      {error && !isModalOpen && (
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
              {error && (
                <div className="alert alert-error">
                  <i className="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {error}
                </div>
              )}
              <div className="form-row">
                <div className="form-group">
                  <label>Número de Póliza</label>
                  <input
                    type="text"
                    name="numero_poliza"
                    className={`form-control ${formErrors.numero_poliza ? 'is-invalid' : ''}`}
                    placeholder="Ej: 26XXXXXX"
                    inputMode="numeric"
                    value={formData.numero_poliza}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} 
                    required
                  />
                  <CampoError mensaje={formErrors.numero_poliza} />
                </div>
                <div className="form-group">
                  <label>Tipo de Seguro</label>
                  <select
                    name="tipo_seguro"
                    className={`form-control ${formErrors.tipo_seguro ? 'is-invalid' : ''}`}
                    value={formData.tipo_seguro}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'}
                  >
                    <option value="">Selecciona un tipo de seguro</option>
                    {opcionesTipoSeguro.map((tipo) => (
                      <option key={tipo} value={tipo}>{tipo}</option>
                    ))}
                  </select>
                  <CampoError mensaje={formErrors.tipo_seguro} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>RUT Cliente</label>
                  <input
                    type="text"
                    name="cliente_rut"
                    className={`form-control ${formErrors.cliente_rut ? 'is-invalid' : ''}`}
                    placeholder="Ej: 12.345.678-9"
                    value={formData.cliente_rut}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} // El titular no cambia de RUT directamente
                    required
                  />
                  <CampoError mensaje={formErrors.cliente_rut} />
                </div>
                <div className="form-group">
                  <label>Nombre del Cliente</label>
                  <input
                    type="text"
                    name="cliente_nombre"
                    className={`form-control ${formErrors.cliente_nombre ? 'is-invalid' : ''}`}
                    placeholder="Nombre Completo"
                    value={formData.cliente_nombre}
                    onChange={handleFormChange}
                    required
                  />
                  <CampoError mensaje={formErrors.cliente_nombre} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email del Cliente</label>
                  <input
                    type="email"
                    name="cliente_email"
                    className={`form-control ${formErrors.cliente_email ? 'is-invalid' : ''}`}
                    placeholder="correo@ejemplo.com"
                    value={formData.cliente_email}
                    onChange={handleFormChange}
                  />
                  <CampoError mensaje={formErrors.cliente_email} />
                </div>
                <div className="form-group">
                  <label>Teléfono Cliente</label>
                  <input
                    type="text"
                    name="cliente_telefono"
                    className={`form-control ${formErrors.cliente_telefono ? 'is-invalid' : ''}`}
                    placeholder="+56 9 XXXX XXXX"
                    value={formData.cliente_telefono}
                    onChange={handleFormChange}
                  />
                  <CampoError mensaje={formErrors.cliente_telefono} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Fecha de Inicio</label>
                  <input
                    type="date"
                    name="fecha_inicio"
                    className={`form-control ${formErrors.fecha_inicio ? 'is-invalid' : ''}`}
                    value={formData.fecha_inicio}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} // No se puede cambiar la fecha de inicio al editar
                    required
                  />
                  <CampoError mensaje={formErrors.fecha_inicio} />
                </div>
                <div className="form-group">
                  <label>Fecha de Término</label>
                  <input
                    type="date"
                    name="fecha_termino"
                    className={`form-control ${formErrors.fecha_termino ? 'is-invalid' : ''}`}
                    value={formData.fecha_termino}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'} // No se puede cambiar la fecha de término al editar
                    required
                  />
                  <CampoError mensaje={formErrors.fecha_termino} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Monto Asegurado ($)</label>
                  <input
                    type="number"
                    name="monto_asegurado"
                    className={`form-control ${formErrors.monto_asegurado ? 'is-invalid' : ''}`}
                    placeholder="Monto total cubierto"
                    min="0"
                    step="0.01"
                    value={formData.monto_asegurado}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'}
                    required
                  />
                  <CampoError mensaje={formErrors.monto_asegurado} />
                </div>
                <div className="form-group">
                  <label>Prima Mensual ($)</label>
                  <input
                    type="number"
                    name="prima"
                    className={`form-control ${formErrors.prima ? 'is-invalid' : ''}`}
                    placeholder="Costo mensual"
                    min="0"
                    step="0.01"
                    value={formData.prima}
                    onChange={handleFormChange}
                    disabled={modalMode === 'edit'}
                    required
                  />
                  <CampoError mensaje={formErrors.prima} />
                </div>
              </div>

              <div className="form-group">
                <label>Estado de la Póliza</label>
                <select
                  name="estado"
                  className={`form-control ${formErrors.estado ? 'is-invalid' : ''}`}
                  value={formData.estado}
                  onChange={handleFormChange}
                  disabled={modalMode === 'edit'}
                >
                  {opcionesEstado.map((opcion) => (
                    <option key={opcion} value={opcion}>{opcion}</option>
                  ))}
                </select>
                <CampoError mensaje={formErrors.estado} />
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
