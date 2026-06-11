import jwt from 'jsonwebtoken';

/**
 * Generar token JWT
 * @param {string} userId - ID del usuario
 * @returns {string} Token JWT
 */
export const generarToken = userId => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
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
