# Agenda — Backend

API REST con Express 5, Mongoose 9 y JWT. El frontend es un repositorio aparte: `../agenda-frontend`.

## Comandos

- `pnpm dev`: servidor en http://localhost:5000
- `pnpm test`: tests con `node --test`. Simulan MongoDB, no necesitan base de datos.
- `pnpm lint`

## Despliegue

- Vercel no está vinculado a Git: fusionar en `master` no despliega. Se publica con `vercel --prod` desde esta carpeta.
- Si cambia el contrato de la API, se despliega el backend antes que el frontend.
- Las variables de producción están en el panel de Vercel, no en `.env`.
- El `.env` local apunta a MongoDB Atlas: lo que se crea o se borra en local es real.

## Trampas

- **Todas las rutas `/api` devuelven 503 y `/health` responde 200:** no hay conexión con MongoDB. Si el log dice `querySrv ENOTFOUND`, lo primero es comprobar si Atlas ha pausado el clúster por inactividad.
- **Trabajo después de responder:** Vercel puede suspender la función en cuanto se envía la respuesta. Lo que deba completarse se espera antes de `res.json()`; por eso no se usa `skipSuccessfulRequests` de `express-rate-limit`.
- **401 solo para sesión no válida:** el frontend cierra la sesión al recibirlo. Para una contraseña actual incorrecta se responde 400.
- **Validadores:** los campos de texto empiezan por `.isString().bail()`. Sin él, `express-validator` acepta arrays y Mongoose los convierte en `$in`.
- **Email de contacto:** una cadena vacía significa «sin email».

## Seguridad

- Los límites de intentos (`src/middlewares/limites.js`) guardan los contadores en MongoDB porque la memoria no se comparte entre funciones.
- El límite por cuenta no se aplica a las IP desde las que el usuario ha entrado en los últimos 30 días, para que un tercero no pueda bloquearlo.
- `tokenVersion` invalida los tokens emitidos al cerrar sesión y al cambiar la contraseña.

## Postman

Los archivos de `postman/` son solo locales: no se versionan ni se suben.
