import mongoose from 'mongoose';

const contactoSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [100, 'El nombre no puede tener más de 100 caracteres'],
    },
    telefono: {
      type: String,
      required: [true, 'El teléfono es obligatorio'],
      trim: true,
      match: [/^[0-9]+$/, 'El teléfono solo puede contener números'],
      minlength: [6, 'El teléfono debe tener al menos 6 dígitos'],
      maxlength: [15, 'El teléfono no puede tener más de 15 dígitos'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Por favor ingresa un email válido'],
    },
    notas: {
      type: String,
      maxlength: [500, 'Las notas no pueden tener más de 500 caracteres'],
    },
    favorito: {
      type: Boolean,
      default: false,
    },
    usuario: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Índice compuesto para búsquedas eficientes por usuario
contactoSchema.index({ usuario: 1, nombre: 1 });
contactoSchema.index({ usuario: 1, favorito: -1, createdAt: -1 });

const Contacto = mongoose.model('Contacto', contactoSchema);

export default Contacto;
