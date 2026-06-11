import { User } from '../models/index.js';
import { generarToken } from '../utils/jwt.js';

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
    const token = generarToken(usuario._id);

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
      detalles: error.message,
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

    if (!usuario) {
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

    // Verificar password
    const passwordCorrecto = await usuario.compararPassword(password);

    if (!passwordCorrecto) {
      return res.status(401).json({
        error: 'Credenciales inválidas',
      });
    }

    // Generar token
    const token = generarToken(usuario._id);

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
      detalles: error.message,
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
    const { nombre, email } = req.body;

    const usuario = await User.findById(req.usuario.id);

    if (!usuario) {
      return res.status(404).json({
        error: 'Usuario no encontrado',
      });
    }

    // Verificar si el email ya existe (si se está cambiando)
    if (email && email !== usuario.email) {
      const emailExiste = await User.findOne({ email });
      if (emailExiste) {
        return res.status(400).json({
          error: 'El email ya está en uso',
        });
      }
    }

    usuario.nombre = nombre || usuario.nombre;
    usuario.email = email || usuario.email;

    await usuario.save();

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
