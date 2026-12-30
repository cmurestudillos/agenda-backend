import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { descontarIntentos, registrarLoginCorrecto } from '../middlewares/limites.js';
import { User } from '../models/index.js';
import { generarToken } from '../utils/jwt.js';

const hashFicticio = bcrypt.hash(randomUUID(), 10);

/**
 * @param req
 * @param res
 * @description    Registrar nuevo usuario
 * @route   POST /api/auth/registro
 * @access  Público
 */
export const registrarUsuario = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;

    // Verificar si el usuario ya existe
    const usuarioExiste = await User.findOne({ email });

    if (usuarioExiste) {
      return res.status(400).json({
        error: 'El email ya está registrado',
      });
    }

    // Crear usuario
    const usuario = await User.create({
      nombre,
      email,
      password,
    });

    // Generar token
    const token = generarToken(usuario);

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      data: {
        usuario: {
          id: usuario._id,
          nombre: usuario.nombre,
          email: usuario.email,
          avatar: usuario.avatar,
          createdAt: usuario.createdAt,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({
      error: 'Error al registrar usuario',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Login de usuario
 * @route   POST /api/auth/login
 * @access  Público
 */
export const loginUsuario = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Buscar usuario y incluir password
    const usuario = await User.findOne({ email }).select('+password');

    // Verificar password
    // Si el email no existe se compara igualmente, para que la respuesta tarde lo mismo
    const passwordCorrecto = usuario
      ? await usuario.compararPassword(password)
      : await bcrypt.compare(password, await hashFicticio);

    if (!usuario || !passwordCorrecto) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
      });
    }

    // Verificar si el usuario está activo
    if (!usuario.activo) {
      return res.status(401).json({
        error: 'Usuario inactivo. Contacta al administrador',
      });
    }

    // Generar token
    const token = generarToken(usuario);

    await registrarLoginCorrecto(req);

    res.json({
      success: true,
      message: 'Login exitoso',
      data: {
        usuario: {
          id: usuario._id,
          nombre: usuario.nombre,
          email: usuario.email,
          avatar: usuario.avatar,
        },
        token,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      error: 'Error al iniciar sesión',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Obtener usuario autenticado
 * @route   GET /api/auth/me
 * @access  Privado
 */
export const obtenerUsuarioActual = async (req, res) => {
  try {
    const usuario = await User.findById(req.usuario.id);

    res.json({
      success: true,
      data: {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        avatar: usuario.avatar,
        createdAt: usuario.createdAt,
      },
    });
  } catch (error) {
    console.error('Error al obtener usuario:', error);
    res.status(500).json({
      error: 'Error al obtener datos del usuario',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Actualizar perfil de usuario
 * @route   PUT /api/auth/perfil
 * @access  Privado
 */
export const actualizarPerfil = async (req, res) => {
  try {
    const { nombre, email, passwordActual } = req.body;

    const usuario = await User.findById(req.usuario.id).select('+password');

    if (!usuario) {
      return res.status(404).json({
        error: 'Usuario no encontrado',
      });
    }

    // Verificar si el email ya existe (si se está cambiando)
    if (email && email !== usuario.email) {
      // 400 y no 401: el frontend cierra la sesión al recibir un 401
      if (!passwordActual || !(await usuario.compararPassword(passwordActual))) {
        return res.status(400).json({
          error: 'Para cambiar el email debes introducir tu contraseña actual',
        });
      }

      const emailExiste = await User.findOne({ email: { $eq: email } });
      if (emailExiste) {
        return res.status(400).json({
          error: 'El email ya está en uso',
        });
      }
    }

    usuario.nombre = nombre || usuario.nombre;
    usuario.email = email || usuario.email;

    await usuario.save();
    await descontarIntentos(req);

    res.json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: {
        id: usuario._id,
        nombre: usuario.nombre,
        email: usuario.email,
        avatar: usuario.avatar,
      },
    });
  } catch (error) {
    console.error('Error al actualizar perfil:', error);
    res.status(500).json({
      error: 'Error al actualizar perfil',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Cerrar sesión e invalidar los tokens emitidos al usuario
 * @route   POST /api/auth/logout
 * @access  Privado
 */
export const cerrarSesion = async (req, res) => {
  try {
    await User.updateOne({ _id: req.usuario.id }, { $inc: { tokenVersion: 1 } });

    res.json({
      success: true,
      message: 'Sesión cerrada',
    });
  } catch (error) {
    console.error('Error al cerrar sesión:', error);
    res.status(500).json({
      error: 'Error al cerrar sesión',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Cambiar la contraseña e invalidar los tokens anteriores
 * @route   PUT /api/auth/password
 * @access  Privado
 */
export const cambiarPassword = async (req, res) => {
  try {
    const { passwordActual, passwordNueva } = req.body;

    const usuario = await User.findById(req.usuario.id).select('+password');

    if (!usuario) {
      return res.status(404).json({
        error: 'Usuario no encontrado',
      });
    }

    // 400 y no 401: el frontend cierra la sesión al recibir un 401
    if (!(await usuario.compararPassword(passwordActual))) {
      return res.status(400).json({
        error: 'La contraseña actual no es correcta',
      });
    }

    usuario.password = passwordNueva;
    usuario.tokenVersion = (usuario.tokenVersion ?? 0) + 1;
    await usuario.save();
    await descontarIntentos(req);

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente',
      data: { token: generarToken(usuario) },
    });
  } catch (error) {
    console.error('Error al cambiar la contraseña:', error);
    res.status(500).json({
      error: 'Error al cambiar la contraseña',
    });
  }
};
