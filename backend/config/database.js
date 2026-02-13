const sql = require('mssql');
require('dotenv').config();

const config = {
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_DATABASE || 'CiberCiudadanos',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD,
    options: {
        encrypt: false, // Para Azure
        trustServerCertificate: true, // Para desarrollo local
        enableArithAbort: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

let pool = null;

async function getConnection() {
    try {
        if (pool) {
            return pool;
        }
        
        pool = await sql.connect(config);
        console.log('✓ Conectado a SQL Server');
        return pool;
    } catch (err) {
        console.error('Error al conectar a SQL Server:', err);
        throw err;
    }
}

async function closeConnection() {
    try {
        if (pool) {
            await pool.close();
            pool = null;
            console.log('✓ Conexión a SQL Server cerrada');
        }
    } catch (err) {
        console.error('Error al cerrar la conexión:', err);
    }
}

module.exports = {
    getConnection,
    closeConnection,
    sql
};
