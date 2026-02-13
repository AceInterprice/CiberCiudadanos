// Validación de formato de email
function validateEmail(email) {
    if (!email || typeof email !== 'string') {
        return false;
    }
    
    const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email.trim());
}

// Validación de username
function validateUsername(username) {
    if (!username || typeof username !== 'string') {
        return false;
    }
    
    const trimmed = username.trim();
    
    // Longitud entre 4 y 20 caracteres
    if (trimmed.length < 4 || trimmed.length > 20) {
        return false;
    }
    
    // Solo letras, números, guiones y guiones bajos
    const usernameRegex = /^[a-zA-Z0-9_-]+$/;
    return usernameRegex.test(trimmed);
}

// Validación de contraseña
function validatePassword(password) {
    if (!password || typeof password !== 'string') {
        return {
            valid: false,
            message: 'La contraseña es requerida'
        };
    }
    
    // Mínimo 8 caracteres
    if (password.length < 8) {
        return {
            valid: false,
            message: 'La contraseña debe tener al menos 8 caracteres'
        };
    }
    
    // Al menos una mayúscula
    if (!/[A-Z]/.test(password)) {
        return {
            valid: false,
            message: 'La contraseña debe contener al menos una letra mayúscula'
        };
    }
    
    // Al menos un número
    if (!/[0-9]/.test(password)) {
        return {
            valid: false,
            message: 'La contraseña debe contener al menos un número'
        };
    }
    
    return {
        valid: true,
        message: 'Contraseña válida'
    };
}

// Middleware para validar el registro
function validateRegistration(req, res, next) {
    const { username, email, password, confirmPassword, captcha } = req.body;
    
    // Validar que todos los campos estén presentes
    if (!username || !email || !password || !confirmPassword || !captcha) {
        return res.status(400).json({
            success: false,
            message: 'Todos los campos son requeridos',
            missing: {
                username: !username,
                email: !email,
                password: !password,
                confirmPassword: !confirmPassword,
                captcha: !captcha
            }
        });
    }
    
    // Validar username
    if (!validateUsername(username)) {
        return res.status(400).json({
            success: false,
            message: 'El nombre de usuario no es válido. Debe tener entre 4 y 20 caracteres y contener solo letras, números, guiones y guiones bajos'
        });
    }
    
    // Validar email
    if (!validateEmail(email)) {
        return res.status(400).json({
            success: false,
            message: 'El formato del correo electrónico no es válido'
        });
    }
    
    // Validar contraseña
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
        return res.status(400).json({
            success: false,
            message: passwordValidation.message
        });
    }
    
    // Validar que las contraseñas coincidan
    if (password !== confirmPassword) {
        return res.status(400).json({
            success: false,
            message: 'Las contraseñas no coinciden'
        });
    }
    
    // Validar longitud del captcha (debe ser exactamente 6 caracteres)
    if (typeof captcha !== 'string' || captcha.length !== 6) {
        return res.status(400).json({
            success: false,
            message: 'El código de verificación no es válido'
        });
    }
    
    // Si todas las validaciones pasan, continuar
    next();
}

// Middleware para sanitizar datos
function sanitizeInput(req, res, next) {
    if (req.body.username) {
        req.body.username = req.body.username.trim();
    }
    
    if (req.body.email) {
        req.body.email = req.body.email.trim().toLowerCase();
    }
    
    next();
}

// Middleware para logging de requests
function logRequest(req, res, next) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${req.ip}`);
    next();
}

// Middleware para rate limiting simple (en memoria)
const requestCounts = new Map();

function rateLimit(maxRequests = 5, windowMs = 60000) {
    return (req, res, next) => {
        const ip = req.ip;
        const now = Date.now();
        
        if (!requestCounts.has(ip)) {
            requestCounts.set(ip, []);
        }
        
        const requests = requestCounts.get(ip);
        
        // Limpiar requests antiguos
        const recentRequests = requests.filter(time => now - time < windowMs);
        
        if (recentRequests.length >= maxRequests) {
            return res.status(429).json({
                success: false,
                message: 'Demasiados intentos. Por favor, espera un momento antes de intentar nuevamente'
            });
        }
        
        recentRequests.push(now);
        requestCounts.set(ip, recentRequests);
        
        next();
    };
}

module.exports = {
    validateEmail,
    validateUsername,
    validatePassword,
    validateRegistration,
    sanitizeInput,
    logRequest,
    rateLimit
};
