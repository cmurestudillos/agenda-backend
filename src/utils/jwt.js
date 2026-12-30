import jwt from 'jsonwebtoken';

/**
 * Generar token JWT
 * @param {object} usuario - Usuario autenticado
 * @returns {string} Token JWT
 */
export const generarToken = usuario => {
  return jwt.sign({ id: usuario._id, version: usuario.tokenVersion ?? 0 }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  });
};

/**
 * Verificar token JWT
 * @param {string} token - Token a verificar
 * @returns {object} Payload del token
 */
export const verificarToken = token => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new Error('Token inválido o expirado', { cause: error });
  }
};
