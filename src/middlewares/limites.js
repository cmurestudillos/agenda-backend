import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { IntentoAcceso } from '../models/index.js';

const MINUTO = 60 * 1000;
const DIA = 24 * 60 * MINUTO;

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

/**
 * Límite que solo cuenta los fallos: el controlador llama a descontarIntentos si
 * todo va bien. No se usa skipSuccessfulRequests porque descuenta después de
 * responder, y Vercel puede suspender la función antes de que termine.
 * @param {string} prefix - Prefijo de los contadores
 * @param {object} opciones - Opciones del límite, con keyGenerator
 * @returns {import("express").RequestHandler} Middleware
 */
const crearLimiteDeFallos = (prefix, opciones) => {
  const almacen = new AlmacenMongo(prefix);
  return crearLimite(prefix, {
    ...opciones,
    keyGenerator: req => {
      const clave = opciones.keyGenerator(req);
      (req.descuentos ??= []).push(() => almacen.decrement(clave));
      return clave;
    },
  });
};

/**
 * Descuenta los intentos de una petición correcta. Hay que esperarla antes de responder
 * @param {object} req - Petición
 */
export const descontarIntentos = async req => {
  // Un fallo aquí no debe estropear una operación que ya ha ido bien
  await Promise.allSettled((req.descuentos ?? []).map(descontar => descontar()));
};

const claveIp = req => ipKeyGenerator(req.ip);
const claveEmail = req => req.body.email.toLowerCase();
const claveIpConocida = req => `ip-conocida:${claveEmail(req)}:${claveIp(req)}`;

/**
 * Descuenta los intentos de un login correcto y recuerda la IP para esa cuenta
 * @param {object} req - Petición
 */
export const registrarLoginCorrecto = async req => {
  await Promise.allSettled([
    descontarIntentos(req),
    IntentoAcceso.updateOne(
      { _id: claveIpConocida(req) },
      { $set: { intentos: 0, expira: new Date(Date.now() + 30 * DIA) } },
      { upsert: true }
    ),
  ]);
};

export const limitarLogin = crearLimiteDeFallos('login:', {
  windowMs: 15 * MINUTO,
  limit: 10,
  keyGenerator: claveIp,
});

// Frena los ataques repartidos entre muchas IP. Se aplica después de validarLogin,
// con el email ya normalizado. No afecta a las IP desde las que ya se ha entrado en
// la cuenta, para que un tercero no pueda dejar fuera a su dueño.
export const limitarLoginCuenta = crearLimiteDeFallos('login-cuenta:', {
  windowMs: 15 * MINUTO,
  limit: 20,
  keyGenerator: claveEmail,
  skip: async req => !!(await IntentoAcceso.exists({ _id: claveIpConocida(req), expira: { $gt: new Date() } })),
});

export const limitarRegistro = crearLimite('registro:', { windowMs: 60 * MINUTO, limit: 10 });

// Se aplica después de protegerRuta: cuenta por usuario, no por IP
export const limitarPerfil = crearLimiteDeFallos('perfil:', {
  windowMs: 15 * MINUTO,
  limit: 10,
  keyGenerator: req => req.usuario.id,
});

export const limitarCrearContacto = crearLimite('contactos:', {
  windowMs: 15 * MINUTO,
  limit: 200,
  keyGenerator: req => req.usuario.id,
});
