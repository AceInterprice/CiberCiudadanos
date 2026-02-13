# 🚀 Guía Rápida de Inicio

## Configuración en 5 Pasos

### 1. Preparar SQL Server
```bash
# Ejecutar desde SQL Server Management Studio o sqlcmd
sqlcmd -S localhost -U sa -P TuPassword -i backend/database/init.sql
```

### 2. Configurar Backend
```bash
cd backend
npm install
cp .env.example .env
# Editar .env con tus credenciales
nano .env
```

### 3. Iniciar Backend
```bash
npm run dev
```
El servidor estará en `http://localhost:3000`

### 4. Abrir Frontend
```bash
# Opción 1: Doble clic en frontend/index.html
# Opción 2: Servidor HTTP
cd frontend
python3 -m http.server 8080
```
El frontend estará en `http://localhost:8080`

### 5. Probar la Aplicación
1. Abre el frontend en tu navegador
2. Completa el formulario con datos válidos:
   - Username: `ciber_user123` (4-20 caracteres, alfanumérico)
   - Email: `usuario@ejemplo.com`
   - Password: `Password123` (mín 8 chars, 1 mayúscula, 1 número)
   - Confirmar password
   - Captcha: Escribe exactamente lo que ves
3. Haz clic en "Registrar Cuenta"

## ✅ Verificación Rápida

### ¿El servidor está funcionando?
```bash
curl http://localhost:3000/api/health
```

### ¿La base de datos está conectada?
```sql
SELECT * FROM Usuarios;
```

### Probar API desde terminal
```bash
cd backend
./test-api.sh
```

## 🔧 Solución de Problemas

### Error: Cannot connect to database
- Verifica que SQL Server esté corriendo
- Verifica credenciales en `.env`
- Prueba conexión: `sqlcmd -S localhost -U sa -P TuPassword`

### Error: Port 3000 already in use
- Cambia el puerto en `.env`: `PORT=3001`
- O mata el proceso: `lsof -ti:3000 | xargs kill`

### Error: CORS
- Verifica que `app.use(cors())` esté en `server.js`
- Reinicia el backend

## 📝 Datos de Ejemplo

### Usuario Válido
```json
{
  "username": "ciber_user",
  "email": "usuario@ejemplo.com",
  "password": "Password123",
  "confirmPassword": "Password123",
  "captcha": "Abc123"
}
```

### Usuario Inválido (para probar validaciones)
```json
{
  "username": "ab",           // Muy corto
  "email": "sin-arroba",      // Email inválido
  "password": "pass",         // Muy corto
  "confirmPassword": "pass"
}
```

## 📊 Consultas SQL Útiles

```sql
-- Ver todos los usuarios
SELECT * FROM Usuarios;

-- Contar usuarios
SELECT COUNT(*) FROM Usuarios;

-- Ver estadísticas
SELECT * FROM vw_EstadisticasUsuarios;

-- Buscar usuario específico
SELECT * FROM Usuarios WHERE username = 'ciber_user';

-- Eliminar un usuario (para pruebas)
DELETE FROM Usuarios WHERE username = 'test_user';

-- Limpiar toda la tabla (¡CUIDADO!)
TRUNCATE TABLE Usuarios;
```

## 🎯 Funcionalidades Clave

### Frontend
- ✅ Validación en tiempo real
- ✅ Feedback visual (verde/rojo)
- ✅ Captcha aleatorio
- ✅ Botón deshabilitado si hay errores

### Backend
- ✅ Re-validación de todos los campos
- ✅ Verificación de unicidad (username/email)
- ✅ Hash de contraseñas
- ✅ Rate limiting (5 requests/minuto)

### Base de Datos
- ✅ Constraints de integridad
- ✅ Procedimientos almacenados
- ✅ Índices para performance

## 🔐 Validaciones Implementadas

| Campo | Frontend | Backend | Base de Datos |
|-------|----------|---------|---------------|
| Username | HTML5 + Regex | Middleware | CHECK Constraint |
| Email | type="email" | Regex | UNIQUE + CHECK |
| Password | Regex (mayús + num) | Regex + length | Hash storage |
| Captcha | String match | Length check | N/A |

## 📞 Soporte

Si tienes problemas:
1. Revisa los logs del backend
2. Verifica la consola del navegador (F12)
3. Ejecuta `./test-api.sh` para diagnóstico
4. Consulta el README.md completo

---
**Happy Coding! 🚀**
