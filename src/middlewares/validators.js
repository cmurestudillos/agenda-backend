import { body, validationResult } from 'express-validator';

/**
 * Middleware para manejar errores de validación
 * @param req
 * @param res
 * @param next
 */
export const manejarErrores = (req, res, next) => {
  const errores = validationResult(req);

  if (!errores.isEmpty()) {
    return res.status(400).json({
      error: 'Errores de validación',
      errores: errores.array().map(err => ({
        campo: err.path,
        mensaje: err.msg,
      })),
    });
  }

  next();
};

/**
 * Reglas de una contraseña nueva
 * @param {string} campo - Campo del body
 * @returns {object} Cadena de validación
 */
const passwordNueva = campo =>
  body(campo)
    .isString()
    .withMessage('La contraseña debe ser un texto')
    .bail()
    .isLength({ min: 10 })
    .withMessage('La contraseña debe tener al menos 10 caracteres')
    // bcrypt ignora todo lo que pase de 72 bytes
    .custom(valor => Buffer.byteLength(valor) <= 72)
    .withMessage('La contraseña no puede ocupar más de 72 bytes');

/**
 * Validaciones para registro
 */
export const validarRegistro = [
  body('nombre')
    .isString()
    .withMessage('El nombre es obligatorio')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('El nombre es obligatorio')
    .isLength({ min: 2, max: 50 })
    .withMessage('El nombre debe tener entre 2 y 50 caracteres'),

  body('email')
    .isString()
    .withMessage('El email es obligatorio')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('El email es obligatorio')
    .isEmail()
    .withMessage('Debe ser un email válido')
    .normalizeEmail(),

  passwordNueva('password'),

  manejarErrores,
];

/**
 * Validaciones para login
 */
export const validarLogin = [
  body('email')
    .isString()
    .withMessage('El email es obligatorio')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('El email es obligatorio')
    .isEmail()
    .withMessage('Debe ser un email válido')
    .normalizeEmail(),

  body('password')
    .isString()
    .withMessage('La contraseña debe ser un texto')
    .notEmpty()
    .withMessage('La contraseña es obligatoria'),

  manejarErrores,
];

/**
 * Validaciones para actualizar el perfil
 */
export const validarPerfil = [
  body('nombre')
    .optional()
    .isString()
    .withMessage('El nombre debe ser un texto')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('El nombre debe tener entre 2 y 50 caracteres'),

  body('email')
    .optional()
    .isString()
    .withMessage('Debe ser un email válido')
    .bail()
    .trim()
    .isEmail()
    .withMessage('Debe ser un email válido')
    .normalizeEmail(),

  body('passwordActual').optional().isString().withMessage('La contraseña debe ser un texto'),

  manejarErrores,
];

/**
 * Validaciones para cambiar la contraseña
 */
export const validarCambioPassword = [
  body('passwordActual')
    .isString()
    .withMessage('La contraseña debe ser un texto')
    .notEmpty()
    .withMessage('La contraseña actual es obligatoria'),

  passwordNueva('passwordNueva'),

  manejarErrores,
];

/**
 * Validaciones para contacto
 */
export const validarContacto = [
  body('nombre')
    .isString()
    .withMessage('El nombre es obligatorio')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('El nombre es obligatorio')
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),

  body('telefono')
    .isString()
    .withMessage('El teléfono es obligatorio')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('El teléfono es obligatorio')
    .matches(/^[0-9]+$/)
    .withMessage('El teléfono solo puede contener números')
    .isLength({ min: 6, max: 15 })
    .withMessage('El teléfono debe tener entre 6 y 15 dígitos'),

  body('email')
    .optional()
    .isString()
    .withMessage('Debe ser un email válido')
    .bail()
    .trim()
    // Vacío significa sin email: el formulario lo envía así
    .if(valor => valor !== '')
    .isEmail()
    .withMessage('Debe ser un email válido')
    .normalizeEmail(),

  body('notas')
    .optional()
    .isString()
    .withMessage('Las notas deben ser un texto')
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Las notas no pueden tener más de 500 caracteres'),

  body('favorito')
    .optional()
    .not()
    .isArray()
    .withMessage('Favorito debe ser verdadero o falso')
    .bail()
    .isBoolean()
    .withMessage('Favorito debe ser verdadero o falso'),

  manejarErrores,
];
