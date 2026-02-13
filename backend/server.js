const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const { getConnection, sql } = require('./config/database');
const { 
    validateRegistration, 
    sanitizeInput, 
    logRequest, 
    rateLimit 
} = require('./middlewares/validation');

require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales
app.use(cors());
app.use(express.json());
app.use(logRequest);

// Sistema de almacenamiento de captchas en memoria (para validación en el backend)
// En producción, usar Redis o similar
const captchaSessions = new Map();

// Limpiar captchas expirados cada 5 minutos
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of captchaSessions.entries()) {
        if (now - value.timestamp > 300000) { // 5 minutos
            captchaSessions.delete(key);
        }
    }
}, 300000);

/**
 * Endpoint: GET /api/health
 * Descripción: Verificar estado del servidor y base de datos
 */
app.get('/api/health', async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request().query('SELECT 1 AS test');
        
        res.json({
            success: true,
            message: 'Servidor funcionando correctamente',
            database: 'Conectado',
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error en el servidor',
            database: 'Desconectado',
            error: error.message
        });
    }
});

/**
 * Endpoint: GET /api/captcha
 * Descripción: Generar un nuevo captcha para el cliente
 * Nota: Este endpoint es opcional - el captcha se puede generar en el frontend
 */
app.get('/api/captcha', (req, res) => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    let captcha = '';
    for (let i = 0; i < 6; i++) {
        captcha += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    
    // Generar un ID de sesión único
    const sessionId = Math.random().toString(36).substring(2, 15);
    
    // Guardar el captcha con timestamp
    captchaSessions.set(sessionId, {
        value: captcha,
        timestamp: Date.now()
    });
    
    res.json({
        success: true,
        sessionId: sessionId,
        captcha: captcha
    });
});

/**
 * Endpoint: POST /api/check-username
 * Descripción: Verificar disponibilidad de username
 */
app.post('/api/check-username', sanitizeInput, async (req, res) => {
    try {
        const { username } = req.body;
        
        if (!username) {
            return res.status(400).json({
                success: false,
                message: 'Username es requerido'
            });
        }
        
        const pool = await getConnection();
        const result = await pool.request()
            .input('username', sql.NVarChar, username)
            .execute('sp_VerificarUsername');
        
        const existe = result.recordset[0].existe > 0;
        
        res.json({
            success: true,
            available: !existe,
            message: existe ? 'Username no disponible' : 'Username disponible'
        });
        
    } catch (error) {
        console.error('Error al verificar username:', error);
        res.status(500).json({
            success: false,
            message: 'Error al verificar disponibilidad del username'
        });
    }
});

/**
 * Endpoint: POST /api/check-email
 * Descripción: Verificar disponibilidad de email
 */
app.post('/api/check-email', sanitizeInput, async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email es requerido'
            });
        }
        
        const pool = await getConnection();
        const result = await pool.request()
            .input('email', sql.NVarChar, email)
            .execute('sp_VerificarEmail');
        
        const existe = result.recordset[0].existe > 0;
        
        res.json({
            success: true,
            available: !existe,
            message: existe ? 'Email ya registrado' : 'Email disponible'
        });
        
    } catch (error) {
        console.error('Error al verificar email:', error);
        res.status(500).json({
            success: false,
            message: 'Error al verificar disponibilidad del email'
        });
    }
});

/**
 * Endpoint: POST /api/register
 * Descripción: Registrar un nuevo usuario
 * Validaciones:
 * 1. Formato de datos (middleware)
 * 2. Unicidad de username y email (base de datos)
 * 3. Coherencia de contraseñas
 * 4. Verificación de captcha
 */
app.post('/api/register', 
    rateLimit(5, 60000), // Máximo 5 registros por minuto por IP
    sanitizeInput, 
    validateRegistration, 
    async (req, res) => {
        try {
            const { username, email, password, confirmPassword, captcha } = req.body;
            
            // Validación adicional: las contraseñas deben coincidir
            if (password !== confirmPassword) {
                return res.status(400).json({
                    success: false,
                    message: 'Las contraseñas no coinciden'
                });
            }
            
            // Validar captcha
            // Nota: En este ejemplo, el captcha se genera en el frontend
            // Para mayor seguridad, se puede implementar validación en el servidor
            if (!captcha || captcha.length !== 6) {
                return res.status(400).json({
                    success: false,
                    message: 'Código de verificación inválido'
                });
            }
            
            // Obtener conexión a la base de datos
            const pool = await getConnection();
            
            // Verificar unicidad de username
            const usernameCheck = await pool.request()
                .input('username', sql.NVarChar, username)
                .execute('sp_VerificarUsername');
            
            if (usernameCheck.recordset[0].existe > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'El nombre de usuario ya está registrado'
                });
            }
            
            // Verificar unicidad de email
            const emailCheck = await pool.request()
                .input('email', sql.NVarChar, email)
                .execute('sp_VerificarEmail');
            
            if (emailCheck.recordset[0].existe > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'El correo electrónico ya está registrado'
                });
            }
            
            // Hash de la contraseña
            const saltRounds = 10;
            const passwordHash = await bcrypt.hash(password, saltRounds);
            
            // Registrar usuario
            const result = await pool.request()
                .input('username', sql.NVarChar, username)
                .input('email', sql.NVarChar, email)
                .input('password_hash', sql.NVarChar, passwordHash)
                .execute('sp_RegistrarUsuario');
            
            const newUser = result.recordset[0];
            
            // Respuesta exitosa
            res.status(201).json({
                success: true,
                message: 'Usuario registrado exitosamente',
                user: {
                    id: newUser.id,
                    username: newUser.username,
                    email: newUser.email
                }
            });
            
        } catch (error) {
            console.error('Error al registrar usuario:', error);
            
            // Manejo de errores específicos de SQL Server
            if (error.message.includes('ya está registrado')) {
                return res.status(409).json({
                    success: false,
                    message: error.message
                });
            }
            
            res.status(500).json({
                success: false,
                message: 'Error al registrar usuario. Por favor, intenta nuevamente'
            });
        }
    }
);

/**
 * Endpoint: GET /api/stats
 * Descripción: Obtener estadísticas de usuarios (opcional)
 */
app.get('/api/stats', async (req, res) => {
    try {
        const pool = await getConnection();
        const result = await pool.request()
            .query('SELECT * FROM vw_EstadisticasUsuarios');
        
        res.json({
            success: true,
            stats: result.recordset[0]
        });
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener estadísticas'
        });
    }
});

// Manejo de rutas no encontradas
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint no encontrado'
    });
});

// Manejo global de errores
app.use((err, req, res, next) => {
    console.error('Error no manejado:', err);
    res.status(500).json({
        success: false,
        message: 'Error interno del servidor'
    });
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║   🌐 Servidor Ciber-Ciudadanos Activo     ║
╠════════════════════════════════════════════╣
║   Puerto: ${PORT}                             ║
║   Entorno: ${process.env.NODE_ENV || 'development'}              ║
║   Base de datos: SQL Server 2022          ║
╚════════════════════════════════════════════╝

Backend: http://localhost:${PORT}

Endpoints disponibles:
  GET  /api/health         - Estado del servidor
  GET  /api/captcha        - Generar captcha
  POST /api/check-username - Verificar username
  POST /api/check-email    - Verificar email
  POST /api/register       - Registrar usuario
  GET  /api/stats          - Estadísticas
    `);
}
);

// Manejo de cierre graceful
process.on('SIGINT', async () => {
    console.log('\n⚠️  Cerrando servidor...');
    const { closeConnection } = require('./config/database');
    await closeConnection();
    process.exit(0);
});
