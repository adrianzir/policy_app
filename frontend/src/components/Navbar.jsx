import React from 'react';

function Navbar({ currentView, setCurrentView, currentUser, currentClient, onLogout, onClientLogout }) {
  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" style={{ cursor: 'pointer' }} onClick={() => setCurrentView('landing')}>
          Frontal Seguros
        </div>
        
        <ul className="navbar-nav">
          {!currentUser && (
            <li className="nav-item">
              <span 
                className={`nav-link ${currentView === 'landing' ? 'active' : ''}`}
                onClick={() => setCurrentView('landing')}
              >
                Inicio
              </span>
            </li>
          )}
          {!currentClient && !currentUser && (
            <li className="nav-item">
              <span 
                className={`nav-link nav-link-primary ${currentView === 'clientpage' ? 'active' : ''}`}
                onClick={() => setCurrentView('clientpage')}
              >
                Portal Cliente
              </span>
            </li>
          )}
          
          {!currentClient && !currentUser ? (
            <li className="nav-item">
              <span 
                className={`nav-link nav-link-primary ${currentView === 'login' ? 'active' : ''}`}
                onClick={() => setCurrentView('login')}
              >
                Acceso Colaboradores
              </span>
            </li>
          ) : currentUser ? (
            <>
              <li className="nav-item">
                <span 
                  className={`nav-link ${currentView === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setCurrentView('dashboard')}
                >
                  Gestión Pólizas
                </span>
              </li>
              <li className="nav-item">
                <span className="user-tag">
                  {currentUser.nombre} ({currentUser.rol})
                </span>
              </li>
              <li className="nav-item">
                <button className="btn btn-secondary" onClick={onLogout} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                  Salir
                </button>
              </li>
            </>
          ) : null}

          {currentClient && (
            <>
              <li className="nav-item">
                <span className="user-tag">
                  {currentClient.nombre} (Cliente)
                </span>
              </li>
              <li className="nav-item">
                <button className="btn btn-secondary" onClick={onClientLogout} style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}>
                  Cerrar sesión
                </button>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}

export default Navbar;
