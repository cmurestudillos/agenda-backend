import mongoose from 'mongoose';

// Contadores del límite de intentos e IP conocidas de cada cuenta. Se guardan en MongoDB porque en Vercel la
// memoria no se comparte entre instancias.
const intentoAccesoSchema = new mongoose.Schema(
  {
    _id: String,
    intentos: { type: Number, required: true },
    expira: { type: Date, required: true },
  },
  { versionKey: false }
);

// MongoDB elimina cada contador cuando llega su fecha de expiración
intentoAccesoSchema.index({ expira: 1 }, { expireAfterSeconds: 0 });

const IntentoAcceso = mongoose.model('IntentoAcceso', intentoAccesoSchema);

export default IntentoAcceso;
