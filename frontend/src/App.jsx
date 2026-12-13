import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Clientpage from './pages/Clientpage';

function App() {
  // Vistas disponibles: 'landing' | 'login' | 'dashboard' | 'clientpage'
  const [currentView, setCurrentView] = useState('landing');
  const [currentUser, setCurrentUser] = useState(null);
  const [currentClient, setCurrentClient] = useState(null);

  // Intentar cargar las sesiones guardadas al iniciar
  useEffect(() => {
    const savedUser = localStorage.getItem('policy_app_user');
    const savedClient = localStorage.getItem('policy_app_client');

    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);
        setCurrentView('dashboard');
      } catch (e) {
        localStorage.removeItem('policy_app_user');
      }
    }

    if (savedClient) {
      try {
        const client = JSON.parse(savedClient);
        setCurrentClient(client);
        setCurrentView('clientpage');
      } catch (e) {
        localStorage.removeItem('policy_app_client');
      }
    }
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    localStorage.setItem('policy_app_user', JSON.stringify(user));
    setCurrentView('dashboard');
  };

  const handleClientLoginSuccess = (client) => {
    setCurrentClient(client);
    localStorage.setItem('policy_app_client', JSON.stringify(client));
    setCurrentView('clientpage');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('policy_app_user');
    setCurrentView('landing');
  };

  const handleClientLogout = () => {
    setCurrentClient(null);
    localStorage.removeItem('policy_app_client');
    setCurrentView('landing');
  };

  return (
    <div className="app-container">
      <Navbar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        currentUser={currentUser} 
        currentClient={currentClient}
        onLogout={handleLogout}
        onClientLogout={handleClientLogout}
      />
      
      <main className="main-content">
        {currentView === 'landing' && (
          <Landing goToClientPortal={() => setCurrentView('clientpage')} />
        )}
        
        {currentView === 'login' && (
          <Login onLoginSuccess={handleLoginSuccess} />
        )}
        
        {currentView === 'dashboard' && (
          <Dashboard currentUser={currentUser} onLogout={handleLogout} />
        )}
        
        {currentView === 'clientpage' && (
          <Clientpage currentClient={currentClient} onLoginSuccess={handleClientLoginSuccess} onLogout={handleClientLogout} />
        )}
      </main>
      
      <footer className="footer">
        <p>© 2026 Frontal. Todos los derechos reservados. Portal Oficial de Gestión y Consulta de Pólizas.</p>
      </footer>
    </div>
  );
}

export default App;
