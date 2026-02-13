# 🌐 Proyecto Full Stack – Frontend + Backend + SQL Server

Este proyecto está dividido en **Frontend** y **Backend**, utilizando **SQL Server** como base de datos y **Vue.js vía CDN** para la interfaz.

---

## 🧱 Arquitectura del Proyecto

- **Frontend**: HTML + CSS + JavaScript con Vue.js (CDN)
- **Backend**: Node.js + Express
- **Base de datos**: SQL Server
- **Comunicación**: API REST (JSON)

---

## 🗄️ Base de Datos – SQL Server

El backend se conecta a **SQL Server**, por lo que es obligatorio que la base de datos esté correctamente configurada.

### ⚠️ Requisitos importantes

Para que la conexión funcione correctamente:

- SQL Server debe estar **en ejecución**
- El protocolo **TCP/IP debe estar habilitado**
- El puerto **1433 debe estar activo**

### Configuración requerida

En **SQL Server Configuration Manager**:

1. Ir a: SQLServerManager16.msc ( se puede hacer usando Windows + r)
2. Vaya a la seccion SQL SERVER NETWORK CONFIGURATION al apartado PROTOCOLS FOR SQLEXPRESS y Habilitar **TCP/IP**
3. En las propiedades de TCP/IP en IP address en IPALL se deja como TCP PORT: 1433 y dinamic: 0
4. Reiniciar el servicio de SQL Server

> Sin TCP/IP en el puerto 1433, el backend **no podrá conectarse** a la base de datos.

---

## ▶️ Ejecución del Backend

1. Abrir una terminal y posicionarse en la carpeta del backend:
   cd backend
2. Instalas las dependencias del proyecto: 
   npm install
3. Iniciar el servidor en modo desarollador:
   npm run dev

---

## ⚙️ Variables de entorno (.env)

El backend requiere un archivo `.env` en la raíz del proyecto con la siguiente configuración:

```env
DB_SERVER=localhost
DB_DATABASE=Basededatos
DB_USER=Usuario
DB_PASSWORD=Contraseña
# Puerto del servidor
PORT=3000