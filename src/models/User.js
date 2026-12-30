import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [50, 'El nombre no puede tener más de 50 caracteres'],
    },
    email: {
      type: String,
      required: [true, 'El email es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Por favor ingresa un email válido'],
    },
    password: {
      type: String,
      required: [true, 'La contraseña es obligatoria'],
      minlength: [10, 'La contraseña debe tener al menos 10 caracteres'],
      select: false, // No devolver password por defecto en queries
    },
    avatar: {
      type: String,
      default: 'https://ui-avatars.com/api/?background=3a86ff&color=fff&name=',
    },
    activo: {
      type: Boolean,
      default: true,
    },
    // Se incrementa al cerrar sesión para invalidar los tokens ya emitidos
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true, // Añade createdAt y updatedAt automáticamente
    versionKey: false,
  }
);

// Middleware para encriptar password antes de guardar
userSchema.pre('save', async function () {
  // Solo hashear si el password fue modificado
  if (!this.isModified('password')) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);

  // Generar avatar con el nombre del usuario
  if (!this.avatar || this.avatar.includes('ui-avatars.com/api/?background')) {
    this.avatar = `https://ui-avatars.com/api/?background=3a86ff&color=fff&name=${encodeURIComponent(this.nombre)}`;
  }
});

// Método para comparar passwords
userSchema.methods.compararPassword = async function (passwordIngresado) {
  return await bcrypt.compare(passwordIngresado, this.password);
};

// Método para obtener datos públicos del usuario
userSchema.methods.toJSON = function () {
  const user = this.toObject();
  delete user.password;
  return user;
};

const User = mongoose.model('User', userSchema);

export default User;
