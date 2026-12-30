import { Contacto } from '../models/index.js';

// Acota el almacenamiento por usuario y el tamaño del listado, que se devuelve entero
const MAX_CONTACTOS = 1000;

/**
 * @param req
 * @param res
 * @description    Obtener todos los contactos del usuario
 * @route   GET /api/contactos
 * @access  Privado
 */
export const obtenerContactos = async (req, res) => {
  try {
    const { buscar, favoritos, ordenar = '-createdAt' } = req.query;

    // Construir query
    const query = { usuario: req.usuario.id };

    // Filtro de búsqueda
    if (buscar) {
      if (typeof buscar !== 'string' || buscar.length > 100) {
        return res.status(400).json({
          error: 'La búsqueda no puede tener más de 100 caracteres',
        });
      }

      // Se escapa para buscar el texto literal, no como expresión regular
      const texto = buscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { nombre: { $regex: texto, $options: 'i' } },
        { telefono: { $regex: texto, $options: 'i' } },
        { email: { $regex: texto, $options: 'i' } },
      ];
    }

    // Filtro de favoritos
    if (favoritos === 'true') {
      query.favorito = true;
    }

    const contactos = await Contacto.find(query).sort(ordenar);

    res.json({
      success: true,
      cantidad: contactos.length,
      data: contactos,
    });
  } catch (error) {
    console.error('Error al obtener contactos:', error);
    res.status(500).json({
      error: 'Error al obtener contactos',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Obtener un contacto por ID
 * @route   GET /api/contactos/:id
 * @access  Privado
 */
export const obtenerContactoPorId = async (req, res) => {
  try {
    const contacto = await Contacto.findOne({
      _id: req.params.id,
      usuario: req.usuario.id,
    });

    if (!contacto) {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    res.json({
      success: true,
      data: contacto,
    });
  } catch (error) {
    console.error('Error al obtener contacto:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    res.status(500).json({
      error: 'Error al obtener contacto',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Crear nuevo contacto
 * @route   POST /api/contactos
 * @access  Privado
 */
export const crearContacto = async (req, res) => {
  try {
    const { nombre, telefono, email, notas, favorito } = req.body;

    // Verificar si ya existe un contacto con el mismo teléfono para este usuario
    const contactoExiste = await Contacto.findOne({
      usuario: req.usuario.id,
      telefono,
    });

    if (contactoExiste) {
      return res.status(400).json({
        error: 'Ya existe un contacto con ese número de teléfono',
      });
    }

    if ((await Contacto.countDocuments({ usuario: req.usuario.id })) >= MAX_CONTACTOS) {
      return res.status(400).json({
        error: `Has alcanzado el máximo de ${MAX_CONTACTOS} contactos`,
      });
    }

    const contacto = await Contacto.create({
      nombre,
      telefono,
      email,
      notas,
      favorito,
      usuario: req.usuario.id,
    });

    res.status(201).json({
      success: true,
      message: 'Contacto creado exitosamente',
      data: contacto,
    });
  } catch (error) {
    console.error('Error al crear contacto:', error);
    res.status(500).json({
      error: 'Error al crear contacto',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Actualizar contacto
 * @route   PUT /api/contactos/:id
 * @access  Privado
 */
export const actualizarContacto = async (req, res) => {
  try {
    const { nombre, telefono, email, notas, favorito } = req.body;

    let contacto = await Contacto.findOne({
      _id: req.params.id,
      usuario: req.usuario.id,
    });

    if (!contacto) {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    // Si se está actualizando el teléfono, verificar que no exista otro contacto con ese número
    if (telefono && telefono !== contacto.telefono) {
      const telefonoExiste = await Contacto.findOne({
        usuario: req.usuario.id,
        telefono,
        _id: { $ne: req.params.id },
      });

      if (telefonoExiste) {
        return res.status(400).json({
          error: 'Ya existe otro contacto con ese número de teléfono',
        });
      }
    }

    // Actualizar campos
    contacto.nombre = nombre || contacto.nombre;
    contacto.telefono = telefono || contacto.telefono;
    contacto.email = email !== undefined ? email : contacto.email;
    contacto.notas = notas !== undefined ? notas : contacto.notas;
    contacto.favorito = favorito !== undefined ? favorito : contacto.favorito;

    await contacto.save();

    res.json({
      success: true,
      message: 'Contacto actualizado exitosamente',
      data: contacto,
    });
  } catch (error) {
    console.error('Error al actualizar contacto:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    res.status(500).json({
      error: 'Error al actualizar contacto',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Eliminar contacto
 * @route   DELETE /api/contactos/:id
 * @access  Privado
 */
export const eliminarContacto = async (req, res) => {
  try {
    const contacto = await Contacto.findOne({
      _id: req.params.id,
      usuario: req.usuario.id,
    });

    if (!contacto) {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    await contacto.deleteOne();

    res.json({
      success: true,
      message: 'Contacto eliminado exitosamente',
      data: { id: req.params.id },
    });
  } catch (error) {
    console.error('Error al eliminar contacto:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    res.status(500).json({
      error: 'Error al eliminar contacto',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Alternar favorito de contacto
 * @route   PATCH /api/contactos/:id/favorito
 * @access  Privado
 */
export const alternarFavorito = async (req, res) => {
  try {
    const contacto = await Contacto.findOne({
      _id: req.params.id,
      usuario: req.usuario.id,
    });

    if (!contacto) {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    contacto.favorito = !contacto.favorito;
    await contacto.save();

    res.json({
      success: true,
      message: `Contacto ${contacto.favorito ? 'agregado a' : 'removido de'} favoritos`,
      data: contacto,
    });
  } catch (error) {
    console.error('Error al alternar favorito:', error);

    if (error.kind === 'ObjectId') {
      return res.status(404).json({
        error: 'Contacto no encontrado',
      });
    }

    res.status(500).json({
      error: 'Error al actualizar favorito',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Eliminar todos los contactos del usuario
 * @route   DELETE /api/contactos
 * @access  Privado
 */
export const eliminarTodosContactos = async (req, res) => {
  try {
    const resultado = await Contacto.deleteMany({ usuario: req.usuario.id });

    res.json({
      success: true,
      message: 'Todos los contactos eliminados exitosamente',
      data: { eliminados: resultado.deletedCount },
    });
  } catch (error) {
    console.error('Error al eliminar contactos:', error);
    res.status(500).json({
      error: 'Error al eliminar contactos',
    });
  }
};

/**
 * @param req
 * @param res
 * @description    Obtener estadísticas de contactos
 * @route   GET /api/contactos/stats
 * @access  Privado
 */
export const obtenerEstadisticas = async (req, res) => {
  try {
    const total = await Contacto.countDocuments({ usuario: req.usuario.id });
    const favoritos = await Contacto.countDocuments({
      usuario: req.usuario.id,
      favorito: true,
    });
    const conEmail = await Contacto.countDocuments({
      usuario: req.usuario.id,
      email: { $exists: true, $ne: '' },
    });

    res.json({
      success: true,
      data: {
        total,
        favoritos,
        conEmail,
        sinEmail: total - conEmail,
      },
    });
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    res.status(500).json({
      error: 'Error al obtener estadísticas',
    });
  }
};
