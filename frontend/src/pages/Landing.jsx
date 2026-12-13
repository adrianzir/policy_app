import React from 'react';

function Landing({ goToClientPortal }) {
  return (
    <div className="client-portal-container" style={{ animation: 'fadeIn 0.5s ease-out' }}>
      <div className="hero-section">
        <h1>Consulta de Pólizas de Seguro</h1>
        <p>Accede de forma rápida y segura a tus pólizas vigentes. Inicia sesión como cliente para ver la información de tus pólizas.</p>
      </div>

      <div className="landing-showcase-container">
        {/* Mockup Showcase Panel */}
        <div className="landing-mockup-wrapper">
          
          {/* Mini Cards Stats Header */}
          <div className="mockup-header-stats">
            <div className="stat-mini-card">
              <div className="stat-icon-wrapper">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <div className="stat-details">
                <span className="stat-value">99.8%</span>
                <span className="stat-label">Disponibilidad</span>
              </div>
            </div>

            <div className="stat-mini-card">
              <div className="stat-icon-wrapper">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
              </div>
              <div className="stat-details">
                <span className="stat-value">&lt; 5 ms</span>
                <span className="stat-label">Respuesta</span>
              </div>
            </div>

            <div className="stat-mini-card">
              <div className="stat-icon-wrapper">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <div className="stat-details">
                <span className="stat-value">AES-256</span>
                <span className="stat-label">Encriptación</span>
              </div>
            </div>
          </div>

          {/* Visualization area */}
          <div className="mockup-visualization">
            
            {/* Chart column */}
            <div className="mockup-chart-container">
              <div className="mockup-chart-header">
                <span className="mockup-chart-title">Monitoreo de Consultas</span>
                <div className="mockup-chart-legend">
                  <div className="legend-item">
                    <span className="legend-color-cyan"></span>
                    <span>Clientes</span>
                  </div>
                  <div className="legend-item">
                    <span className="legend-color-indigo"></span>
                    <span>Consultas</span>
                  </div>
                </div>
              </div>

              {/* Responsive interactive-looking SVG Chart */}
              <svg viewBox="0 0 400 200" width="100%" height="100%" style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id="cyanGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent-cyan)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="var(--accent-cyan)" stopOpacity="0.0" />
                  </linearGradient>
                  <linearGradient id="indigoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="40" x2="400" y2="40" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
                <line x1="0" y1="80" x2="400" y2="80" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
                <line x1="0" y1="120" x2="400" y2="120" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
                <line x1="0" y1="160" x2="400" y2="160" stroke="rgba(148, 163, 184, 0.08)" strokeWidth="1" />
                
                <path
                  d="M0,150 Q50,110 100,130 T200,90 T300,120 T400,70 L400,200 L0,200 Z"
                  fill="url(#indigoGrad)"
                />
                <path
                  d="M0,150 Q50,110 100,130 T200,90 T300,120 T400,70"
                  fill="none"
                  stroke="#4f46e5"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />

                <path
                  d="M0,130 Q60,80 120,110 T240,60 T360,90 T400,40 L400,200 L0,200 Z"
                  fill="url(#cyanGrad)"
                />
                <path
                  d="M0,130 Q60,80 120,110 T240,60 T360,90 T400,40"
                  fill="none"
                  stroke="var(--accent-cyan)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="drop-shadow(0 0 4px rgba(6, 182, 212, 0.3))"
                />

                <circle cx="240" cy="60" r="5" fill="var(--accent-cyan)" />
                <circle cx="240" cy="60" r="10" fill="none" stroke="var(--accent-cyan)" strokeWidth="1" opacity="0.6">
                  <animate attributeName="r" values="5;15;5" dur="3s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.8;0;0.8" dur="3s" repeatCount="indefinite" />
                </circle>
              </svg>
            </div>

            {/* Sidebar illustration */}
            <div className="mockup-illustration-sidebar">
              <div className="pulse-shield-wrapper">
                <div className="pulse-ring"></div>
                <div className="pulse-ring-delayed"></div>
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shield-icon">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M12 8v4" />
                  <path d="M12 16h.01" />
                </svg>
              </div>
              <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
                <div style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-main)' }}>Servicio Activo</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', fontWeight: '500' }}>Conexión segura SSL</div>
              </div>
            </div>

          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid-pills">
          <div className="premium-feature-card">
            <h3>Acceso Inmediato</h3>
            <p>Visualiza y administra tus coberturas en tiempo real desde cualquier dispositivo.</p>
          </div>
          <div className="premium-feature-card">
            <h3>Descarga Segura</h3>
            <p>Obtén certificados oficiales de tus pólizas y documentos en formato PDF al instante.</p>
          </div>
          <div className="premium-feature-card">
            <h3>Soporte En Línea</h3>
            <p>Canales digitales siempre activos para guiarte en tus solicitudes y consultas.</p>
          </div>
        </div>

      </div>
    </div>
  );
}

export default Landing;
