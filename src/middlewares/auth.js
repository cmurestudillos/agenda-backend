import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

/**
 * Middleware para proteger rutas
 * @param req
 * @param res
 * @param next
 */
export const protegerRuta = async (req, res, next) => {
  try {
    // Obtener token del header
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Verificar si existe token
    if (!token) {
      return res.status(401).json({
        error: 'No autorizado - Token no proporcionado',
      });
    }

    // Verificar token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Buscar usuario y agregarlo al request
    const usuario = await User.findById(decoded.id).select('-password');

    if (!usuario) {
      return res.status(401).json({
        error: 'No autorizado - Usuario no encontrado',
      });
    }

    if (!usuario.activo) {
      return res.status(401).json({
        error: 'Usuario inactivo',
      });
    }

    // Los tokens anteriores al último cierre de sesión ya no sirven
    if ((decoded.version ?? 0) !== (usuario.tokenVersion ?? 0)) {
      return res.status(401).json({
        error: 'Sesión cerrada',
      });
    }

    // Agregar usuario al request
    req.usuario = usuario;
    next();
  } catch (error) {
    console.error('Error en autenticación:', error.message);

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Token inválido',
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expirado',
      });
    }

    res.status(500).json({
      error: 'Error en la autenticación',
    });
  }
};
