# 📚 Agenda - Backend API

API RESTful construida con Node.js, Express y MongoDB para la gestión de contactos con autenticación JWT.

🌐 **Demo en producción:** https://agenda-service-omega.vercel.app (desplegado en Vercel como función serverless)

## 🚀 Características

- ✅ Autenticación con JWT (JSON Web Tokens)
- ✅ CRUD completo de contactos
- ✅ Validación de datos con express-validator
- ✅ Encriptación de contraseñas con bcryptjs
- ✅ Base de datos MongoDB con Mongoose
- ✅ Manejo de errores centralizado
- ✅ CORS configurado
- ✅ Variables de entorno con dotenv
- ✅ Arquitectura MVC (Model-View-Controller)

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- [Node.js](https://nodejs.org/) (v20.19 o superior)
- [MongoDB](https://www.mongodb.com/try/download/community) (v6 o superior)
- [pnpm](https://pnpm.io/) (v11 o superior)

## 🛠️ Instalación

### 1. Clonar el repositorio
```bash
git clone <url-del-repositorio>
```

### 2. Instalar dependencias
```bash
pnpm install
```

### 3. Configurar variables de entorno

Crea un archivo `.env` en la raíz del backend:
```env
# Configuración del servidor
NODE_ENV=development
PORT=5000

# Configuración de MongoDB
MONGODB_URI=mongodb://localhost:27017/agenda-telefonica

# Configuración JWT
JWT_SECRET=tu_super_secreto_aqui_cambiar_en_produccion
JWT_EXPIRE=1d

# CORS
CORS_ORIGIN=http://localhost:5173
```

**⚠️ IMPORTANTE:** Cambia `JWT_SECRET` por una cadena aleatoria y segura en producción.

### 4. Iniciar MongoDB
```bash
# Linux/Mac
sudo systemctl start mongod

# O simplemente
mongod
```

### 5. Iniciar el servidor

**Modo desarrollo (con nodemon):**
```bash
pnpm dev
```

**Modo producción:**
```bash
pnpm start
```

El servidor estará disponible en `http://localhost:5000`

## 📁 Estructura del Proyecto
```
agenda-backend/
├── api/
│   └── index.js                 # Entry point para la función serverless de Vercel
├── src/
│   ├── config/
│   │   └── database.js          # Configuración de MongoDB
│   ├── controllers/
│   │   ├── authController.js    # Controlador de autenticación
│   │   └── contactosController.js # Controlador de contactos
│   ├── middlewares/
│   │   ├── auth.js              # Middleware de autenticación JWT
│   │   └── validators.js        # Validaciones con express-validator
│   ├── models/
│   │   ├── User.js              # Modelo de usuario
│   │   ├── Contacto.js          # Modelo de contacto
│   │   └── index.js             # Exportación de modelos
│   ├── routes/
│   │   ├── authRoutes.js        # Rutas de autenticación
│   │   └── contactosRoutes.js   # Rutas de contactos
│   ├── utils/
│   │   └── jwt.js               # Utilidades para JWT
│   └── index.js                 # App de Express (export default + listen condicional)
├── .env                          # Variables de entorno (no subir a git)
├── .gitignore                    # Archivos ignorados por git
├── eslint.config.js              # Configuración de ESLint (flat config)
├── package.json                  # Dependencias y scripts
├── vercel.json                   # Configuración de despliegue en Vercel
└── README.md                     # Documentación
```

## 🔌 API Endpoints

### Autenticación

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/registro` | Registrar nuevo usuario | No |
| POST | `/api/auth/login` | Iniciar sesión | No |
| GET | `/api/auth/me` | Obtener usuario actual | Sí |
| PUT | `/api/auth/perfil` | Actualizar perfil (cambiar el email exige `passwordActual`) | Sí |
| PUT | `/api/auth/password` | Cambiar contraseña (cierra las demás sesiones) | Sí |
| POST | `/api/auth/logout` | Cerrar sesión en todos los dispositivos | Sí |

### Contactos

| Método | Endpoint | Descripción | Auth |
|--------|----------|-------------|------|
| GET | `/api/contactos` | Obtener todos los contactos | Sí |
| GET | `/api/contactos/stats` | Obtener estadísticas | Sí |
| GET | `/api/contactos/:id` | Obtener un contacto | Sí |
| POST | `/api/contactos` | Crear nuevo contacto | Sí |
| PUT | `/api/contactos/:id` | Actualizar contacto | Sí |
| DELETE | `/api/contactos/:id` | Eliminar contacto | Sí |
| PATCH | `/api/contactos/:id/favorito` | Alternar favorito | Sí |
| DELETE | `/api/contactos` | Eliminar todos los contactos | Sí |

## 📝 Ejemplos de Uso

### Registro de Usuario
```bash
curl -X POST http://localhost:5000/api/auth/registro \
  -H "Content-Type: application/json" \
  -d '{
    "nombre": "Carlos García",
    "email": "carlos@example.com",
    "password": "una-clave-larga"
  }'
```

**Respuesta:**
```json
{
  "success": true,
  "message": "Usuario registrado exitosamente",
  "data": {
    "usuario": {
      "id": "67890abcdef",
      "nombre": "Carlos García",
      "email": "carlos@example.com",
      "avatar": "https://ui-avatars.com/api/?background=3a86ff&color=fff&name=Carlos+García"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "carlos@example.com",
    "password": "una-clave-larga"
  }'
```

### Crear Contacto (requiere token)
```bash
curl -X POST http://localhost:5000/api/contactos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer TU_TOKEN_AQUI" \
  -d '{
    "nombre": "Juan Pérez",
    "telefono": "612345678",
    "email": "juan@example.com",
    "notas": "Amigo del trabajo",
    "favorito": false
  }'
```

### Obtener Contactos (requiere token)
```bash
curl -X GET http://localhost:5000/api/contactos \
  -H "Authorization: Bearer TU_TOKEN_AQUI"
```

### Buscar Contactos
```bash
# Buscar por nombre o teléfono
curl -X GET "http://localhost:5000/api/contactos?buscar=juan" \
  -H "Authorization: Bearer TU_TOKEN_AQUI"

# Filtrar solo favoritos
curl -X GET "http://localhost:5000/api/contactos?favoritos=true" \
  -H "Authorization: Bearer TU_TOKEN_AQUI"

# Ordenar por fecha de creación (descendente)
curl -X GET "http://localhost:5000/api/contactos?ordenar=-createdAt" \
  -H "Authorization: Bearer TU_TOKEN_AQUI"
```

## 🔒 Autenticación

La API utiliza JWT (JSON Web Tokens) para la autenticación. Para acceder a rutas protegidas:

1. Registra un usuario o inicia sesión
2. Recibe el token en la respuesta
3. Incluye el token en el header `Authorization` de cada petición:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Duración del token:** 7 días (configurable en `.env`)

## 🗄️ Modelos de Datos

### Usuario
```javascript
{
  nombre: String (required, 2-50 caracteres),
  email: String (required, único, formato email),
  password: String (required, mínimo 6 caracteres, encriptado),
  avatar: String (URL generada automáticamente),
  activo: Boolean (default: true),
  createdAt: Date (automático),
  updatedAt: Date (automático)
}
```

### Contacto
```javascript
{
  nombre: String (required, 2-100 caracteres),
  telefono: String (required, solo números, 6-15 dígitos),
  email: String (opcional, formato email),
  notas: String (opcional, máximo 500 caracteres),
  favorito: Boolean (default: false),
  usuario: ObjectId (referencia a User, required),
  createdAt: Date (automático),
  updatedAt: Date (automático)
}
```

## 🧪 Testing

### Health Check
```bash
curl http://localhost:5000/health
```

**Respuesta:**
```json
{
  "status": "OK",
  "timestamp": "2024-11-17T10:30:00.000Z",
  "uptime": 1234.56
}
```

## ⚙️ Configuración Avanzada

### Variables de Entorno

| Variable | Descripción | Valor por Defecto |
|----------|-------------|-------------------|
| `NODE_ENV` | Entorno de ejecución | `development` |
| `PORT` | Puerto del servidor | `5000` |
| `MONGODB_URI` | URI de conexión a MongoDB | `mongodb://localhost:27017/agenda-mevn` |
| `JWT_SECRET` | Secreto para firmar tokens | `changeme` |
| `JWT_EXPIRE` | Tiempo de expiración del token | `1d` |
| `CORS_ORIGIN` | Orígenes permitidos para CORS (separados por coma) | `http://localhost:5173` |

### Conectar a MongoDB Atlas (Cloud)

Para usar MongoDB en la nube:

1. Crea una cuenta en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Crea un cluster gratuito
3. Obtén la connection string
4. Actualiza `.env`:
```env
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/agenda-mevn?retryWrites=true&w=majority
```

## ☁️ Despliegue en Producción (Vercel)

La API está desplegada en Vercel como función serverless: **https://agenda-service-omega.vercel.app**

### Arquitectura serverless

- `src/index.js` exporta la app de Express (`export default app`) y solo llama a `app.listen()` cuando NO se ejecuta en Vercel (comprobando `process.env.VERCEL`).
- `api/index.js` reexporta esa app como entry point de la función serverless.
- `vercel.json` redirige todas las rutas (`/(.*)`) hacia `/api`, donde Vercel monta la app de Express.
- `src/config/database.js` cachea la conexión a MongoDB (comprobando `mongoose.connection.readyState`) para reutilizarla entre invocaciones de la función.

### Variables de entorno en Vercel

Configura estas variables en el dashboard de Vercel (Project Settings → Environment Variables) en lugar de un `.env`:

| Variable | Valor |
|----------|-------|
| `MONGODB_URI` | Connection string de MongoDB Atlas |
| `JWT_SECRET` | Secreto para firmar tokens (cadena aleatoria y segura) |
| `JWT_EXPIRE` | `1d` |
| `CORS_ORIGIN` | URL del frontend en producción (`https://agenda-personal-app.vercel.app`) |
| `NODE_ENV` | `production` |

### MongoDB Atlas: Network Access

Como las funciones serverless de Vercel se ejecutan desde IPs dinámicas, en Atlas → **Network Access** hay que permitir el acceso desde cualquier IP (`0.0.0.0/0`).

### Resolución DNS de `mongodb+srv://`

En algunos entornos (router/ISP), el DNS no resuelve correctamente las consultas SRV que requiere `mongodb+srv://` (error `querySrv ECONNREFUSED`), aunque `nslookup` funcione. Para evitarlo, `src/config/database.js` fuerza el uso de DNS públicos (`8.8.8.8` y `1.1.1.1`) con `dns.setServers()`.

## 🛡️ Seguridad

- ✅ Contraseñas encriptadas con bcrypt (10 rounds)
- ✅ Tokens JWT firmados y con expiración
- ✅ Validación de datos en todas las rutas
- ✅ CORS configurado para permitir solo orígenes específicos
- ✅ Headers de seguridad con Helmet (recomendado añadir)
- ✅ Límite de intentos en login (por IP y por cuenta), registro, perfil y contraseña (contadores en MongoDB)
- ✅ Contraseñas nuevas de 10 caracteres como mínimo y 72 bytes como máximo
- ✅ Máximo de 1000 contactos por usuario
- ✅ Cabeceras de seguridad con helmet

## 🐛 Solución de Problemas

### MongoDB no conecta
```bash
# Verificar que MongoDB está corriendo
sudo systemctl status mongod

# Iniciar MongoDB
sudo systemctl start mongod

# Ver logs de MongoDB
sudo journalctl -u mongod
```

### Error: JWT_SECRET no definido

Asegúrate de tener el archivo `.env` en la raíz del backend con todas las variables necesarias.

## 📦 Dependencias Principales

- **express:** Framework web para Node.js
- **mongoose:** ODM para MongoDB
- **bcryptjs:** Encriptación de contraseñas
- **jsonwebtoken:** Generación y verificación de JWT
- **express-validator:** Validación de datos
- **cors:** Middleware CORS
- **dotenv:** Carga de variables de entorno

## ✅ Calidad de código

Este proyecto usa ESLint (flat config) y Prettier:

```bash
# Revisar errores de lint
pnpm lint

# Corregir automáticamente lo que sea posible
pnpm lint:fix

# Formatear el código con Prettier
pnpm format
```

## 👨‍💻 Desarrollo

### Añadir nueva ruta

1. Crear controlador en `src/controllers/`
2. Crear validaciones en `src/middlewares/validators.js`
3. Crear rutas en `src/routes/`
4. Registrar rutas en `src/server.js`

### Añadir nuevo modelo

1. Crear modelo en `src/models/`
2. Exportar en `src/models/index.js`
3. Usar en controladores

## 📄 Licencia

MIT

## 👤 Autor

**Carlos** - Full Stack Developer

- GitHub: [@tu-usuario](https://github.com/cmurestudillos)

## 🤝 Contribuir

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📞 Soporte

Si tienes problemas o preguntas, abre un [issue](https://github.com/cmurestudillos/agenda-backend/issues) en GitHub.

---

⭐ Si te gusta este proyecto, dale una estrella en GitHub!