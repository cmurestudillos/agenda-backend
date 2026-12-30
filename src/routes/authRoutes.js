import express from 'express';
import {
  cambiarPassword,
  registrarUsuario,
  loginUsuario,
  obtenerUsuarioActual,
  actualizarPerfil,
  cerrarSesion,
} from '../controllers/authController.js';
import { protegerRuta } from '../middlewares/auth.js';
import { limitarLogin, limitarLoginCuenta, limitarRegistro, limitarPerfil } from '../middlewares/limites.js';
import { validarRegistro, validarLogin, validarPerfil, validarCambioPassword } from '../middlewares/validators.js';

const router = express.Router();

// Rutas públicas
router.post('/registro', limitarRegistro, validarRegistro, registrarUsuario);
router.post('/login', limitarLogin, validarLogin, limitarLoginCuenta, loginUsuario);

// Rutas protegidas
router.get('/me', protegerRuta, obtenerUsuarioActual);
router.post('/logout', protegerRuta, cerrarSesion);
router.put('/perfil', protegerRuta, limitarPerfil, validarPerfil, actualizarPerfil);
router.put('/password', protegerRuta, limitarPerfil, validarCambioPassword, cambiarPassword);

export default router;
