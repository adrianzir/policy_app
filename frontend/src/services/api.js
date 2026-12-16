// URL base de la API: en desarrollo usa localhost, en producción (Vercel)
// se inyecta desde la variable de entorno VITE_API_URL.
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Obtiene el token JWT de la sesión activa (colaborador o cliente)
const getSessionToken = () => {
  const keys = ['policy_app_user', 'policy_app_client'];

  for (const key of keys) {
    const saved = localStorage.getItem(key);
    if (!saved) continue;

    try {
      const session = JSON.parse(saved);
      if (session && session.token) {
        return session.token;
      }
    } catch (e) {
      // Ignorar errores de parsing
    }
  }

  return null;
};

// Helper para generar cabeceras autenticadas
const getHeaders = () => {
  const headers = {
    'Content-Type': 'application/json'
  };

  // Adjuntamos el token JWT: el backend valida la sesión y los permisos
  const token = getSessionToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

// Manejador de respuestas para simplificar peticiones fetch
const handleResponse = async (response) => {
  if (!response.ok) {
    let errorMsg = 'Error en la petición del servidor';
    try {
      const errData = await response.json();
      errorMsg = errData.error || errorMsg;
    } catch (e) {
      // Si la respuesta no es JSON
    }
    throw new Error(errorMsg);
  }

  // Si la respuesta es un PDF (binary data)
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/pdf')) {
    return response.blob();
  }

  return response.json();
};

// Construye la query string ignorando los parámetros vacíos
const buildQuery = (params = {}) => {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`);

  return query.length > 0 ? `?${query.join('&')}` : '';
};

export const api = {
  // --- MÓDULO AUTENTICACIÓN ---
  auth: {
    login: async (username, password) => {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ username, password })
      });
      return handleResponse(res);
    },

    getLogs: async () => {
      const res = await fetch(`${API_BASE_URL}/auth/logs`, {
        headers: getHeaders()
      });
      return handleResponse(res);
    }
  },

  // --- MÓDULO PÓLIZAS (Admin/COLABORADOR) ---
  policies: {
    getAll: async (search = '', tipoSeguro = '', estado = '') => {
      const url = `${API_BASE_URL}/policies${buildQuery({
        search,
        tipo_seguro: tipoSeguro,
        estado
      })}`;
      const res = await fetch(url, {
        headers: getHeaders()
      });
      return handleResponse(res);
    },

    // Opciones de los desplegables de filtro (tipo de seguro y estado)
    getFilters: async () => {
      const res = await fetch(`${API_BASE_URL}/policies/meta/filters`, {
        headers: getHeaders()
      });
      return handleResponse(res);
    },

    getById: async (id) => {
      const res = await fetch(`${API_BASE_URL}/policies/${id}`, {
        headers: getHeaders()
      });
      return handleResponse(res);
    },

    create: async (policyData) => {
      const res = await fetch(`${API_BASE_URL}/policies`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(policyData)
      });
      return handleResponse(res);
    },

    update: async (id, policyData) => {
      const res = await fetch(`${API_BASE_URL}/policies/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(policyData)
      });
      return handleResponse(res);
    },

    // Anula la póliza: registra la fecha de anulación como fecha de término
    anular: async (id) => {
      const res = await fetch(`${API_BASE_URL}/policies/${id}/anular`, {
        method: 'PUT',
        headers: getHeaders()
      });
      return handleResponse(res);
    },

    downloadPdf: async (id, numeroPoliza) => {
      const res = await fetch(`${API_BASE_URL}/policies/${id}/download`, {
        headers: getHeaders()
      });
      const blob = await handleResponse(res);

      // Crear un enlace temporal para forzar la descarga del PDF en el navegador
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Poliza_${numeroPoliza}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    }
  },

  // --- MÓDULO PORTAL CLIENTES ---
  clients: {
    login: async (rut, password) => {
      const res = await fetch(`${API_BASE_URL}/clients/login`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ rut, contraseña: password })
      });
      return handleResponse(res);
    },

    // Devuelve solo las pólizas del cliente autenticado:
    // el backend filtra por el RUT del token (nunca se descarga el listado completo)
    getPolicies: async (search = '') => {
      const res = await fetch(
        `${API_BASE_URL}/clients/policies${buildQuery({ search })}`,
        {
          headers: getHeaders()
        }
      );
      return handleResponse(res);
    }
  }
};
