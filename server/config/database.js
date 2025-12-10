const sql = require('mssql');

// Конфигурация подключения к SQL Server
const config = {
    server: 'localhost',
    database: 'KSUP_DB',
    user: 'sa',
    password: 'YOUR_PASSWORD',
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true,
    },
    port: 1433,
};

let poolPromise;

async function getPool() {
    if (!poolPromise) {
        poolPromise = new sql.ConnectionPool(config)
            .connect()
            .then((pool) => {
                console.log('Connected to SQL Server');
                return pool;
            })
            .catch((err) => {
                console.error('Database Connection Failed! Bad Config: ', err);
                throw err;
            });
    }
    return poolPromise;
}

module.exports = { sql, getPool, config };