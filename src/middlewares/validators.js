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
 * Validaciones para registro
 */
export const validarRegistro = [
  body('nombre')
    .trim()
    .notEmpty()
    .withMessage('El nombre es obligatorio')
    .isLength({ min: 2, max: 50 })
    .withMessage('El nombre debe tener entre 2 y 50 caracteres'),

  body('email')
    .trim()
    .notEmpty()
    .withMessage('El email es obligatorio')
    .isEmail()
    .withMessage('Debe ser un email válido')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('La contraseña es obligatoria')
    .isLength({ min: 6 })
    .withMessage('La contraseña debe tener al menos 6 caracteres'),

  manejarErrores,
];

/**
 * Validaciones para login
 */
export const validarLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('El email es obligatorio')
    .isEmail()
    .withMessage('Debe ser un email válido')
    .normalizeEmail(),

  body('password').notEmpty().withMessage('La contraseña es obligatoria'),

  manejarErrores,
];

/**
 * Validaciones para contacto
 */
export const validarContacto = [
  body('nombre')
    .trim()
    .notEmpty()
    .withMessage('El nombre es obligatorio')
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres'),

  body('telefono')
    .trim()
    .notEmpty()
    .withMessage('El teléfono es obligatorio')
    .matches(/^[0-9]+$/)
    .withMessage('El teléfono solo puede contener números')
    .isLength({ min: 6, max: 15 })
    .withMessage('El teléfono debe tener entre 6 y 15 dígitos'),

  body('email').optional().trim().isEmail().withMessage('Debe ser un email válido').normalizeEmail(),

  body('notas').optional().trim().isLength({ max: 500 }).withMessage('Las notas no pueden tener más de 500 caracteres'),

  body('favorito').optional().isBoolean().withMessage('Favorito debe ser verdadero o falso'),

  manejarErrores,
];
