# Changelog

## 2026-12-30

### Seguridad

- Límites de intentos en login (por IP y por cuenta), registro, perfil, contraseña y alta de contactos.
- Nuevo `PUT /api/auth/password`, que cierra las demás sesiones. Antes no se podía cambiar una contraseña filtrada.
- Cambiar el email exige la contraseña actual.
- Las contraseñas nuevas deben tener al menos 10 caracteres y ocupar 72 bytes como máximo, porque bcrypt ignora el resto.
- Los campos de texto rechazan arrays y operadores de MongoDB, y la búsqueda se trata como texto literal.
- Máximo de 1000 contactos por usuario.
- Cabeceras de seguridad con `helmet`.

### Corregido

- Si MongoDB no responde, la API devuelve 503 y reintenta en la siguiente petición, en lugar de detener el proceso.
- Se pueden guardar contactos sin email.

### Añadido

- 17 tests con `node --test`.

### Pendiente

- El registro revela si un email existe. Evitarlo requiere verificación por correo.
