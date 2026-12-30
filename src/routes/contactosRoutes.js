import express from 'express';
import {
  obtenerContactos,
  obtenerContactoPorId,
  crearContacto,
  actualizarContacto,
  eliminarContacto,
  alternarFavorito,
  eliminarTodosContactos,
  obtenerEstadisticas,
} from '../controllers/contactosController.js';
import { protegerRuta } from '../middlewares/auth.js';
import { limitarCrearContacto } from '../middlewares/limites.js';
import { validarContacto } from '../middlewares/validators.js';

const router = express.Router();

// Todas las rutas requieren autenticación
router.use(protegerRuta);

// Ruta de estadísticas (debe ir antes de /:id)
router.get('/stats', obtenerEstadisticas);

// Rutas principales
router
  .route('/')
  .get(obtenerContactos)
  .post(limitarCrearContacto, validarContacto, crearContacto)
  .delete(eliminarTodosContactos);

router.route('/:id').get(obtenerContactoPorId).put(validarContacto, actualizarContacto).delete(eliminarContacto);

// Ruta para alternar favorito
router.patch('/:id/favorito', alternarFavorito);

export default router;
