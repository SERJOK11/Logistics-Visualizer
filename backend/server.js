const app = require('./app');
const { port } = require('./config');
const { runSchemaSync } = require('./db/schemaSync');

function startServer() {
  const server = app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ Port ${port} is already in use.\nRun this to free it:\n  npx kill-port ${port}\nor:\n  Get-NetTCPConnection -LocalPort ${port} -State Listen | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }\n`);
      process.exit(1);
    } else {
      throw err;
    }
  });
}

runSchemaSync()
  .then(startServer)
  .catch((err) => {
    console.error('Schema sync failed (проверьте PostgreSQL и переменные DB_*):', err.message);
    if (err.code === 'ECONNREFUSED' || (err.errors && err.errors[0]?.code === 'ECONNREFUSED')) {
      console.error('\n  → Запустите базу из корня репозитория:  docker compose up -d\n  → Затем снова:  npm start\n');
    }
    process.exit(1);
  });
