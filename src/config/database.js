import dns from 'node:dns';
import mongoose from 'mongoose';

// Algunos DNS de router/ISP no resuelven correctamente las consultas SRV
// que requiere "mongodb+srv://" (error "querySrv ECONNREFUSED") aunque
// `nslookup` sí funcione. Se usan DNS públicos para esta resolución.
dns.setServers(['8.8.8.8', '1.1.1.1']);

const connectDB = async () => {
  // Reutiliza la conexión existente entre invocaciones (serverless) en
  // lugar de abrir una nueva en cada petición.
  if (mongoose.connection.readyState !== 0) return;

  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    console.log(`MongoDB conectado: ${conn.connection.host}`);
    console.log(`Base de datos: ${conn.connection.name}`);
  } catch (error) {
    console.error(`Error conectando a MongoDB: ${error.message}`);

    // En local (nodemon) salimos para que el fallo sea visible de inmediato.
    // En Vercel, `process.exit` mataría la función serverless de forma
    // abrupta sin responder; propagamos el error en su lugar.
    if (!process.env.VERCEL) {
      process.exit(1);
    }

    throw error;
  }
};

// Eventos de conexión
mongoose.connection.on('disconnected', () => {
  console.log('MongoDB desconectado');
});

mongoose.connection.on('error', err => {
  console.error(`Error en MongoDB: ${err}`);
});

export default connectDB;
