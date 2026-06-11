import express from 'express';
import {
  registrarUsuario,
  loginUsuario,
  obtenerUsuarioActual,
  actualizarPerfil,
} from '../controllers/authController.js';
import { protegerRuta } from '../middlewares/auth.js';
import { validarRegistro, validarLogin } from '../middlewares/validators.js';

const router = express.Router();

// Rutas públicas
router.post('/registro', validarRegistro, registrarUsuario);
router.post('/login', validarLogin, loginUsuario);

// Rutas protegidas
router.get('/me', protegerRuta, obtenerUsuarioActual);
router.put('/perfil', protegerRuta, actualizarPerfil);

export default router;
