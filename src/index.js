import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import connectDB from './config/database.js';
import authRoutes from './routes/authRoutes.js';
import contactosRoutes from './routes/contactosRoutes.js';

// Cargar variables de entorno
dotenv.config();

// Crear aplicación Express
const app = express();

// Conectar a la base de datos
connectDB().catch(() => {
  // En local (nodemon) salimos para que el fallo sea visible de inmediato.
  // En Vercel el proceso sigue vivo y cada petición reintenta la conexión.
  if (!process.env.VERCEL) {
    process.exit(1);
  }
});

// Middlewares
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    // Permitir requests sin origin (mobile apps, curl, etc)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin) || process.env.NODE_ENV === 'development') {
      callback(null, true);
    } else {
      callback(new Error('No permitido por CORS'));
    }
  },
  methods: ['GET', 'POST', 'DELETE', 'PUT', 'PATCH'],
  credentials: true,
  optionsSuccessStatus: 200,
};

// En Vercel la IP del cliente llega en X-Forwarded-For, tras un único proxy
if (process.env.VERCEL) {
  app.set('trust proxy', 1);
}

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ruta de prueba
app.get('/', (req, res) => {
  res.json({
    message: '🚀 API Agenda MEVN funcionando correctamente',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      contactos: '/api/contactos',
    },
  });
});

// Ruta de health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Sin base de datos la API responde 503
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
  } catch {
    return res.status(503).json({ error: 'Servicio no disponible. Inténtalo de nuevo más tarde' });
  }
  next();
});

// Rutas
app.use('/api/auth', authRoutes);
app.use('/api/contactos', contactosRoutes);

// Manejo de rutas no encontradas
app.use((req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    path: req.path,
  });
});

// Manejo de errores global
app.use((err, req, res, _next) => {
  console.error('Error:', err.stack);
  const status = err.status || 500;
  res.status(status).json({
    error: status < 500 ? err.message : 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// Iniciar servidor (solo en local; en Vercel el app se exporta como
// función serverless y no debe llamar a listen())
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en puerto ${PORT}`);
    console.log(`🌍 Entorno: ${process.env.NODE_ENV}`);
    console.log(`📡 URL: http://localhost:${PORT}`);
  });
}

export default app;
