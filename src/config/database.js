import dns from 'node:dns';
import mongoose from 'mongoose';

// Algunos DNS de router/ISP no resuelven correctamente las consultas SRV
// que requiere "mongodb+srv://" (error "querySrv ECONNREFUSED") aunque
// `nslookup` sí funcione. Se usan DNS públicos para esta resolución.
dns.setServers(['8.8.8.8', '1.1.1.1']);

let conexion;

const conectar = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

    console.log(`MongoDB conectado: ${conn.connection.host}`);
    console.log(`Base de datos: ${conn.connection.name}`);
  } catch (error) {
    console.error(`Error conectando a MongoDB: ${error.message}`);

    // Permite que la siguiente petición vuelva a intentarlo
    conexion = undefined;
    throw error;
  }
};

// Reutiliza la conexión existente entre invocaciones (serverless) en
// lugar de abrir una nueva en cada petición.
const connectDB = () => (conexion ??= conectar());

// Eventos de conexión
mongoose.connection.on('disconnected', () => {
  console.log('MongoDB desconectado');
});

mongoose.connection.on('error', err => {
  console.error(`Error en MongoDB: ${err}`);
});

export default connectDB;
