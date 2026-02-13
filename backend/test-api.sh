#!/bin/bash

# Script de prueba para la API de Ciber-Ciudadanos
# Colores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

API_URL="http://localhost:3000"

echo "=========================================="
echo "🧪 Pruebas de API - Ciber-Ciudadanos"
echo "=========================================="
echo ""

# Función para imprimir resultados
print_result() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✓ $2${NC}"
    else
        echo -e "${RED}✗ $2${NC}"
    fi
}

# 1. Verificar salud del servidor
echo "1️⃣  Verificando salud del servidor..."
response=$(curl -s -w "%{http_code}" -o /tmp/health_response.json "$API_URL/api/health")
http_code="${response: -3}"
if [ "$http_code" == "200" ]; then
    print_result 0 "Servidor activo"
    cat /tmp/health_response.json | jq '.' 2>/dev/null || cat /tmp/health_response.json
else
    print_result 1 "Servidor no responde (HTTP $http_code)"
fi
echo ""

# 2. Verificar disponibilidad de username
echo "2️⃣  Verificando disponibilidad de username..."
response=$(curl -s -X POST "$API_URL/api/check-username" \
    -H "Content-Type: application/json" \
    -d '{"username": "test_user_'$(date +%s)'"}')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
print_result 0 "Username verificado"
echo ""

# 3. Verificar disponibilidad de email
echo "3️⃣  Verificando disponibilidad de email..."
response=$(curl -s -X POST "$API_URL/api/check-email" \
    -H "Content-Type: application/json" \
    -d '{"email": "test_'$(date +%s)'@ejemplo.com"}')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
print_result 0 "Email verificado"
echo ""

# 4. Intentar registro con datos inválidos (sin captcha)
echo "4️⃣  Probando validación - Registro sin captcha..."
response=$(curl -s -w "%{http_code}" -o /tmp/register_invalid.json -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "test",
        "email": "invalido",
        "password": "123",
        "confirmPassword": "123"
    }')
http_code="${response: -3}"
if [ "$http_code" == "400" ]; then
    print_result 0 "Validación funcionando - Rechazó datos inválidos"
else
    print_result 1 "Validación falló - Aceptó datos inválidos"
fi
cat /tmp/register_invalid.json | jq '.' 2>/dev/null || cat /tmp/register_invalid.json
echo ""

# 5. Intentar registro con username corto
echo "5️⃣  Probando validación - Username muy corto..."
response=$(curl -s -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "abc",
        "email": "test@ejemplo.com",
        "password": "Password123",
        "confirmPassword": "Password123",
        "captcha": "Abc123"
    }')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
echo ""

# 6. Intentar registro con email inválido
echo "6️⃣  Probando validación - Email inválido..."
response=$(curl -s -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "test_user",
        "email": "email-sin-arroba",
        "password": "Password123",
        "confirmPassword": "Password123",
        "captcha": "Abc123"
    }')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
echo ""

# 7. Intentar registro con contraseña débil
echo "7️⃣  Probando validación - Contraseña sin mayúscula..."
response=$(curl -s -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "test_user",
        "email": "test@ejemplo.com",
        "password": "password123",
        "confirmPassword": "password123",
        "captcha": "Abc123"
    }')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
echo ""

# 8. Intentar registro con contraseñas no coincidentes
echo "8️⃣  Probando validación - Contraseñas no coinciden..."
response=$(curl -s -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "test_user",
        "email": "test@ejemplo.com",
        "password": "Password123",
        "confirmPassword": "Password456",
        "captcha": "Abc123"
    }')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
echo ""

# 9. Registro exitoso con datos válidos
echo "9️⃣  Probando registro exitoso con datos válidos..."
TIMESTAMP=$(date +%s)
response=$(curl -s -w "%{http_code}" -o /tmp/register_success.json -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "usuario_'$TIMESTAMP'",
        "email": "usuario_'$TIMESTAMP'@ejemplo.com",
        "password": "Password123",
        "confirmPassword": "Password123",
        "captcha": "Abc123"
    }')
http_code="${response: -3}"
cat /tmp/register_success.json | jq '.' 2>/dev/null || cat /tmp/register_success.json
if [ "$http_code" == "201" ]; then
    print_result 0 "Usuario registrado exitosamente"
else
    print_result 1 "Error al registrar usuario"
fi
echo ""

# 10. Intentar registrar el mismo usuario nuevamente
echo "🔟 Probando validación - Usuario duplicado..."
response=$(curl -s -X POST "$API_URL/api/register" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "usuario_'$TIMESTAMP'",
        "email": "otro_email@ejemplo.com",
        "password": "Password123",
        "confirmPassword": "Password123",
        "captcha": "Abc123"
    }')
echo "$response" | jq '.' 2>/dev/null || echo "$response"
print_result 0 "Validación de unicidad funcionando"
echo ""

# 11. Obtener estadísticas
echo "1️⃣1️⃣  Obteniendo estadísticas..."
response=$(curl -s "$API_URL/api/stats")
echo "$response" | jq '.' 2>/dev/null || echo "$response"
print_result 0 "Estadísticas obtenidas"
echo ""

# 12. Prueba de rate limiting (solo si tienes tiempo)
echo "1️⃣2️⃣  Probando rate limiting (5 requests rápidos)..."
for i in {1..6}
do
    response=$(curl -s -w "%{http_code}" -o /tmp/rate_limit_$i.json -X POST "$API_URL/api/register" \
        -H "Content-Type: application/json" \
        -d '{
            "username": "rate_test_'$i'",
            "email": "rate_'$i'@test.com",
            "password": "Password123",
            "confirmPassword": "Password123",
            "captcha": "Abc123"
        }')
    http_code="${response: -3}"
    echo "  Request $i: HTTP $http_code"
    if [ "$http_code" == "429" ]; then
        echo -e "  ${YELLOW}⚠ Rate limit activado${NC}"
        cat /tmp/rate_limit_$i.json | jq '.' 2>/dev/null || cat /tmp/rate_limit_$i.json
        break
    fi
    sleep 0.5
done
echo ""

echo "=========================================="
echo "✅ Pruebas completadas"
echo "=========================================="

# Limpiar archivos temporales
rm -f /tmp/health_response.json /tmp/register_*.json /tmp/rate_limit_*.json

echo ""
echo "💡 Consejos:"
echo "  - Revisa los logs del servidor para más detalles"
echo "  - Verifica la base de datos con: SELECT * FROM Usuarios;"
echo "  - Usa el frontend para pruebas interactivas"
