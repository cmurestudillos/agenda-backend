import { rateLimit } from 'express-rate-limit';
import { IntentoAcceso } from '../models/index.js';

const MINUTO = 60 * 1000;

/**
 * Almacén de express-rate-limit sobre MongoDB
 */
export class AlmacenMongo {
  /**
   * @param {string} prefix - Prefijo que separa los contadores de cada límite
   */
  constructor(prefix) {
    this.prefix = prefix;
  }

  /**
   * @param {object} opciones - Opciones del límite
   */
  init(opciones) {
    this.windowMs = opciones.windowMs;
  }

  /**
   * Suma un intento de forma atómica y reinicia el contador si ha expirado
   * @param {string} clave - Identificador del cliente
   */
  async increment(clave) {
    const ahora = new Date();
    const vigente = { $gt: ['$expira', ahora] };
    const contador = await IntentoAcceso.findOneAndUpdate(
      { _id: this.prefix + clave },
      [
        {
          $set: {
            intentos: { $cond: [vigente, { $add: ['$intentos', 1] }, 1] },
            expira: { $cond: [vigente, '$expira', new Date(ahora.getTime() + this.windowMs)] },
          },
        },
      ],
      { upsert: true, returnDocument: 'after', updatePipeline: true }
    );
    return { totalHits: contador.intentos, resetTime: contador.expira };
  }

  /**
   * @param {string} clave - Identificador del cliente
   */
  async decrement(clave) {
    await IntentoAcceso.updateOne({ _id: this.prefix + clave, intentos: { $gt: 0 } }, { $inc: { intentos: -1 } });
  }

  /**
   * @param {string} clave - Identificador del cliente
   */
  async resetKey(clave) {
    await IntentoAcceso.deleteOne({ _id: this.prefix + clave });
  }
}

const crearLimite = (prefix, opciones) =>
  rateLimit({
    store: new AlmacenMongo(prefix),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Demasiados intentos. Inténtalo de nuevo más tarde' },
    ...opciones,
  });

// Solo cuentan los intentos fallidos
export const limitarLogin = crearLimite('login:', {
  windowMs: 15 * MINUTO,
  limit: 10,
  skipSuccessfulRequests: true,
});

// Frena los ataques repartidos entre muchas IP. Se aplica después de validarLogin,
// con el email ya normalizado. Es temporal porque un tercero puede provocarlo.
export const limitarLoginCuenta = crearLimite('login-cuenta:', {
  windowMs: 15 * MINUTO,
  limit: 20,
  skipSuccessfulRequests: true,
  keyGenerator: req => req.body.email.toLowerCase(),
});

export const limitarRegistro = crearLimite('registro:', { windowMs: 60 * MINUTO, limit: 10 });

// Se aplica después de protegerRuta: cuenta por usuario, no por IP
export const limitarPerfil = crearLimite('perfil:', {
  windowMs: 15 * MINUTO,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: req => req.usuario.id,
});

export const limitarCrearContacto = crearLimite('contactos:', {
  windowMs: 15 * MINUTO,
  limit: 200,
  keyGenerator: req => req.usuario.id,
});
