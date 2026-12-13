# POLICY-APP - Sistema de Gestión y Consulta de Pólizas

Este proyecto es un sistema cliente-servidor desarrollado como propuesta para la gestión interna de pólizas de seguros (postventa) y la consulta pública de clientes.

## Estructura del Proyecto

El sistema está dividido en dos partes principales:

1. **`backend/`**: Servidor API REST desarrollado en Node.js y Express que interactúa con una base de datos PostgreSQL.

      1. `package.json`
      : Declaración de scripts de arranque (dev con nodemon y start) y dependencias estándar (express, pg, cors, dotenv).
      2. `.env.example`
      : Variables de entorno del servidor y credenciales de base de datos PostgreSQL.
      3. `src/server.js`
      : Punto de arranque y escucha del servidor Express.
      4. `src/app.js`
      : Middleware y configuración global de la API.
      5. `src/models/db.js`
      : Configuración y conexión de PostgreSQL a través del Pool de pg.
      6. `src/middleware/logging.middleware.js`
      : Middleware de auditoría que registra de manera asíncrona las operaciones en la bitácora tras una respuesta exitosa.
      7. `src/controllers/auth.controller.js`
      : Controla el login directo y la obtención de logs de auditoría.
      8. `src/controllers/policy.controller.js`
      : Operaciones CRUD completas para pólizas y generación asíncrona de un Buffer PDF dinámico en memoria (sin requerir librerías pesadas externas).
      9. `src/controllers/client.controller.js`
         : Procesa la búsqueda pública de clientes (por RUT o número de póliza).
      10. `src/routes/auth.routes.js`
         : Enrutamiento mapeado a las funciones controladoras correspondientes.
      11. `src/routes/policy.routes.js`
         : Enrutamiento mapeado a las funciones controladoras correspondientes.
      12. `src/routes/client.routes.js`
         : Enrutamiento mapeado a las funciones controladoras correspondientes.

2. **`frontend/`**: Aplicación web desarrollada en React y Vite utilizando CSS para un diseño moderno.

      1. `package.json`
         : Scripts de Vite y dependencias básicas de React (react, react-dom).
      2. `vite.config.js`
         : Configuración del entorno de desarrollo Vite.
      3. `index.html`
         : Configuración de la cabecera e importación de la tipografía moderna Outfit y Plus Jakarta Sans.
      4. `src/main.jsx`
         : Montaje del root de React.
      5. `src/App.jsx`
         : Enrutador SPA reactivo mediante estados, control de sesión de usuario de manera persistente con localStorage.
      6. `src/styles/global.css`
         : Estilos en CSS con luces de fondo difuminadas, variables personalizadas, botones con sombras interactivas y efectos de vidrio.
      7. `src/services/api.js`
         : Cliente API Fetch centralizado. Asocia automáticamente el header x-user-id a las peticiones del backend si el usuario está logueado para que la bitácora registre correctamente quién realizó el cambio.
      8. `src/components/Navbar.jsx`
         : Barra de navegación dinámica responsiva.
      9. `src/pages/PortalCliente.jsx`
         : Página pública para que el cliente ingrese su RUT o número de póliza y descargue su PDF.
      10. `src/pages/Login.jsx`
         : Acceso seguro para colaboradores del área de postventa.
      11. `src/pages/Dashboard.jsx`
         : Consola interna interactiva para crear, actualizar y borrar pólizas, junto a una pestaña para supervisar la Bitácora de Auditoría en tiempo real.

## Requisitos Previos

- **Node.js** (versión 16 o superior)
- **PostgreSQL** instalado y configurado
- Administrador de paquetes **npm** (incluido con Node.js)

## Instrucciones de Inicio Rápido

### 1. Configurar y Levantar el Servidor (Backend)
1. Ir al directorio `backend`:
   ```bash
   cd backend
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Copia el archivo `.env.example` a `.env` y configura tus credenciales de PostgreSQL:
   ```bash
   cp .env.example .env
   ```
4. Inicia el servidor en modo desarrollo:
   ```bash
   npm run dev
   ```
   El servidor estará disponible por defecto en `http://localhost:5000`.

### 2. Configurar y Levantar el Cliente (Frontend)

1. Ir al directorio `frontend`:
   ```bash
   cd ../frontend
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Inicia la aplicación en modo desarrollo:
   ```bash
   npm run dev
   ```
   La aplicación se abrirá por defecto en `http://localhost:5173`.
