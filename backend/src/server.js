const app = require('./app');
require('dotenv').config();

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` Servidor de Pólizas corriendo en puerto: ${PORT}`);
  console.log(` Enlace local: http://localhost:${PORT}`);
  console.log(`==================================================`);
});
