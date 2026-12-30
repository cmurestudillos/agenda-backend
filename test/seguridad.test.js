import assert from 'node:assert/strict';
import { after, before, beforeEach, mock, test } from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

// Variables propias para no usar nunca las del .env (dotenv no las sobrescribe)
process.env.VERCEL = '1';
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/no-usar';
process.env.JWT_SECRET = 'secreto-de-pruebas';
process.env.JWT_EXPIRE = '1h';
process.env.CORS_ORIGIN = 'http://localhost:5173';

// Sin conexión, crear colecciones e índices dejaría el proceso esperando
mongoose.set({ autoIndex: false, autoCreate: false });
// La primera conexión falla: el proceso debe seguir vivo y reintentar
let fallosConexion = 2;
mock.method(mongoose, 'connect', async () => {
  if (fallosConexion-- > 0) throw new Error('sin conexión');
  return { connection: {} };
});
mock.method(console, 'error', () => {});

const { default: app } = await import('../src/index.js');
const { User, Contacto, IntentoAcceso } = await import('../src/models/index.js');
const { generarToken } = await import('../src/utils/jwt.js');

const PASSWORD = 'correcta';
let servidor;
let base;
let usuario;
let contadores;
let consultasEmail;

const pedir = async (metodo, ruta, { body, token, origin, ip } = {}) => {
  const res = await fetch(base + ruta, {
    method: metodo,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(origin && { Origin: origin }),
      ...(ip && { 'X-Forwarded-For': ip }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, json: await res.json() };
};

before(async () => {
  const hash = await bcrypt.hash(PASSWORD, 4);
  usuario = User.hydrate({
    _id: new mongoose.Types.ObjectId(),
    nombre: 'Ana',
    email: 'ana@example.com',
    password: hash,
    activo: true,
    tokenVersion: 0,
  });

  const consulta = valor => ({ select: async () => valor, then: (ok, ko) => Promise.resolve(valor).then(ok, ko) });
  mock.method(User, 'findById', () => consulta(usuario));
  mock.method(User, 'findOne', filtro => {
    consultasEmail.push(filtro.email);
    return consulta(filtro.email === usuario.email ? usuario : null);
  });
  mock.method(User, 'updateOne', async () => {
    usuario.tokenVersion += 1;
  });
  mock.method(User.prototype, 'save', async function () {
    await this.validate();
    return this;
  });
  mock.method(IntentoAcceso, 'findOneAndUpdate', async ({ _id }) => {
    contadores[_id] = (contadores[_id] ?? 0) + 1;
    return { intentos: contadores[_id], expira: new Date(Date.now() + 60_000) };
  });
  mock.method(IntentoAcceso, 'updateOne', async ({ _id }, { $inc, $set }) => {
    // Con retardo, para detectar si se responde antes de terminar
    await new Promise(resolve => setTimeout(resolve, 20));
    contadores[_id] = $set ? $set.intentos : contadores[_id] + $inc.intentos;
  });
  mock.method(IntentoAcceso, 'exists', async ({ _id }) => (_id in contadores ? { _id } : null));

  servidor = app.listen(0, '127.0.0.1');
  await new Promise(resolve => servidor.once('listening', resolve));
  base = `http://127.0.0.1:${servidor.address().port}`;
});

beforeEach(() => {
  contadores = {};
  consultasEmail = [];
  usuario.email = 'ana@example.com';
  usuario.activo = true;
  usuario.tokenVersion = 0;
});

after(() => {
  servidor.close();
  servidor.closeAllConnections();
});

test('sin base de datos responde 503 y la siguiente petición reintenta', async () => {
  assert.equal((await pedir('GET', '/api/auth/me')).status, 503);
  assert.equal((await pedir('GET', '/api/auth/me')).status, 401);
});

test('la validación del email no se bloquea con entradas maliciosas', () => {
  for (const Modelo of [User, Contacto]) {
    const inicio = performance.now();
    new Modelo({ email: `${'a'.repeat(60)}+b@example.com` }).validateSync();
    new Modelo({ email: `${'a.'.repeat(5000)}@` }).validateSync();
    assert.ok(performance.now() - inicio < 1000);
    assert.equal(new Modelo({ email: 'ana@example.info' }).validateSync().errors.email, undefined);
    assert.ok(new Modelo({ email: 'no-es-un-email' }).validateSync().errors.email);
  }
});

test('el perfil rechaza operadores de MongoDB en el email', async () => {
  const token = generarToken(usuario);
  for (const email of [{ $regex: '^a' }, { $ne: null }, ['otra@example.com']]) {
    const res = await pedir('PUT', '/api/auth/perfil', { token, body: { email, passwordActual: PASSWORD } });
    assert.equal(res.status, 400);
    assert.equal(res.json.error, 'Errores de validación');
  }
  assert.deepEqual(consultasEmail, []);
});

test('cambiar el email exige la contraseña actual', async () => {
  const token = generarToken(usuario);
  const email = 'nueva@example.com';
  assert.equal((await pedir('PUT', '/api/auth/perfil', { token, body: { email } })).status, 400);
  assert.equal(
    (await pedir('PUT', '/api/auth/perfil', { token, body: { email, passwordActual: 'mala' } })).status,
    400
  );
  assert.equal((await pedir('PUT', '/api/auth/perfil', { token, body: { nombre: 'Ana B' } })).status, 200);

  const res = await pedir('PUT', '/api/auth/perfil', { token, body: { email, passwordActual: PASSWORD } });
  assert.equal(res.status, 200);
  assert.equal(res.json.data.email, email);
});

test('el login se bloquea tras 10 fallos y no cuenta los aciertos', async () => {
  const entrar = password => pedir('POST', '/api/auth/login', { body: { email: 'ana@example.com', password } });
  assert.equal((await entrar(PASSWORD)).status, 200);
  for (let i = 0; i < 10; i++) assert.equal((await entrar('mala')).status, 401);
  assert.equal((await entrar('mala')).status, 429);
});

test('el login no revela si la cuenta existe o está inactiva sin la contraseña', async () => {
  usuario.activo = false;
  const entrar = (email, password) => pedir('POST', '/api/auth/login', { body: { email, password } });
  const inactiva = await entrar('ana@example.com', 'mala');
  const inexistente = await entrar('nadie@example.com', 'mala');
  assert.equal(inactiva.status, 401);
  assert.deepEqual(inactiva.json, inexistente.json);
  assert.match((await entrar('ana@example.com', PASSWORD)).json.error, /inactivo/);
});

test('cerrar sesión invalida los tokens emitidos', async () => {
  const token = generarToken(usuario);
  assert.equal((await pedir('GET', '/api/auth/me', { token })).status, 200);
  assert.equal((await pedir('POST', '/api/auth/logout', { token })).status, 200);
  assert.equal((await pedir('GET', '/api/auth/me', { token })).status, 401);
  assert.equal((await pedir('GET', '/api/auth/me', { token: generarToken(usuario) })).status, 200);
});

test('la búsqueda trata el texto como literal y limita su longitud', async t => {
  let filtro;
  t.mock.method(Contacto, 'find', q => {
    filtro = q;
    return { sort: async () => [] };
  });
  const token = generarToken(usuario);
  const buscar = q => pedir('GET', `/api/contactos?buscar=${encodeURIComponent(q)}`, { token });

  assert.equal((await buscar('(a+)+$')).status, 200);
  assert.equal(filtro.$or[0].nombre.$regex, '\\(a\\+\\)\\+\\$');
  assert.equal((await buscar('a'.repeat(101))).status, 400);
});

test('los errores 500 no exponen detalles y hay cabeceras de seguridad', async t => {
  t.mock.method(Contacto, 'find', () => {
    throw new Error('detalle interno');
  });
  const res = await pedir('GET', '/api/contactos', { token: generarToken(usuario) });
  assert.equal(res.status, 500);
  assert.deepEqual(res.json, { error: 'Error al obtener contactos' });
  assert.ok(res.headers.get('content-security-policy'));

  const cors = await pedir('GET', '/', { origin: 'https://malicioso.example' });
  assert.deepEqual(cors.json, { error: 'Error interno del servidor' });
});

test('los campos de texto rechazan arrays', async () => {
  const token = generarToken(usuario);
  const contacto = { nombre: 'Luis', telefono: '612345678' };
  const casos = [
    ['/api/auth/login', { email: ['ana@example.com', 'b@example.com'], password: PASSWORD }],
    ['/api/auth/registro', { nombre: 'Luis', email: ['b@example.com'], password: 'contraseña-larga' }],
    ['/api/contactos', { ...contacto, nombre: ['Luis'] }],
    ['/api/contactos', { ...contacto, telefono: ['612345678'] }],
    ['/api/contactos', { ...contacto, email: ['b@example.com'] }],
    ['/api/contactos', { ...contacto, notas: ['nota'] }],
    ['/api/contactos', { ...contacto, favorito: [true] }],
  ];
  for (const [ruta, body] of casos) {
    const res = await pedir('POST', ruta, { token, body });
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.json.error, 'Errores de validación');
  }
  assert.deepEqual(consultasEmail, []);
});

test('el registro exige entre 10 caracteres y 72 bytes de contraseña', async t => {
  t.mock.method(User, 'create', async datos => new User(datos));
  const registrar = password =>
    pedir('POST', '/api/auth/registro', { body: { nombre: 'Luis', email: 'luis@example.com', password } });
  assert.equal((await registrar('a'.repeat(9))).status, 400);
  assert.equal((await registrar('a'.repeat(73))).status, 400);
  assert.equal((await registrar('ñ'.repeat(37))).status, 400);
  assert.equal((await registrar('a'.repeat(72))).status, 201);
});

test('el login limita los fallos por cuenta aunque cambie la IP', async () => {
  const entrar = (i, email) =>
    pedir('POST', '/api/auth/login', { ip: `203.0.113.${i}`, body: { email, password: 'mala' } });
  for (let i = 1; i <= 20; i++) assert.equal((await entrar(i, 'ana@example.com')).status, 401);
  assert.equal((await entrar(21, 'ANA@example.com')).status, 429);
  assert.equal((await entrar(22, 'otra@example.com')).status, 401);
});

test('los aciertos se descuentan antes de responder', async () => {
  const token = generarToken(usuario);
  const login = { email: 'ana@example.com', password: PASSWORD };
  const valores = prefijo =>
    Object.keys(contadores)
      .filter(c => c.startsWith(prefijo))
      .map(c => contadores[c]);

  assert.equal((await pedir('POST', '/api/auth/login', { body: login })).status, 200);
  assert.deepEqual(valores('login:'), [0]);
  assert.deepEqual(valores('login-cuenta:'), [0]);
  assert.equal((await pedir('PUT', '/api/auth/perfil', { token, body: { nombre: 'Ana' } })).status, 200);
  assert.deepEqual(valores('perfil:'), [0]);
});

test('el límite por cuenta no deja fuera al dueño en una IP conocida', async () => {
  const entrar = (ip, password) =>
    pedir('POST', '/api/auth/login', { ip, body: { email: 'ana@example.com', password } });
  assert.equal((await entrar('198.51.100.1', PASSWORD)).status, 200);
  for (let i = 1; i <= 20; i++) assert.equal((await entrar(`203.0.113.${i}`, 'mala')).status, 401);

  assert.equal((await entrar('203.0.113.21', PASSWORD)).status, 429);
  assert.equal((await entrar('198.51.100.1', PASSWORD)).status, 200);
  // La IP conocida sigue teniendo su propio límite
  for (let i = 1; i <= 10; i++) assert.equal((await entrar('198.51.100.1', 'mala')).status, 401);
  assert.equal((await entrar('198.51.100.1', PASSWORD)).status, 429);
});

test('cambiar la contraseña exige la actual e invalida los tokens anteriores', async t => {
  const hashOriginal = usuario.password;
  t.after(() => {
    usuario.password = hashOriginal;
  });
  const token = generarToken(usuario);
  const cambiar = body => pedir('PUT', '/api/auth/password', { token, body });

  assert.equal((await cambiar({ passwordActual: 'mala', passwordNueva: 'nueva-segura' })).status, 400);
  assert.equal((await cambiar({ passwordActual: PASSWORD, passwordNueva: 'corta' })).status, 400);
  assert.equal(usuario.password, hashOriginal);

  const res = await cambiar({ passwordActual: PASSWORD, passwordNueva: 'nueva-segura' });
  assert.equal(res.status, 200);
  assert.equal(usuario.password, 'nueva-segura'); // el hash lo aplica pre('save'), aquí simulado
  assert.equal((await pedir('GET', '/api/auth/me', { token })).status, 401);
  assert.equal((await pedir('GET', '/api/auth/me', { token: res.json.data.token })).status, 200);
});

test('crear contactos tiene un máximo por usuario y un límite de peticiones', async t => {
  let total = 999;
  t.mock.method(Contacto, 'findOne', async () => null);
  t.mock.method(Contacto, 'countDocuments', async () => total);
  t.mock.method(Contacto, 'create', async datos => datos);
  const token = generarToken(usuario);
  const crear = () => pedir('POST', '/api/contactos', { token, body: { nombre: 'Luis', telefono: '612345678' } });

  assert.equal((await crear()).status, 201);
  total = 1000;
  const res = await crear();
  assert.equal(res.status, 400);
  assert.match(res.json.error, /máximo de 1000/);

  contadores[`contactos:${usuario.id}`] = 200;
  assert.equal((await crear()).status, 429);
});

test('un contacto se puede crear y editar sin email', async t => {
  const guardado = new Contacto({
    nombre: 'Luis',
    telefono: '612345678',
    email: 'luis@example.com',
    usuario: usuario._id,
  });
  t.mock.method(guardado, 'save', () => guardado.validate());
  t.mock.method(Contacto, 'findOne', async ({ _id }) => (_id ? guardado : null));
  t.mock.method(Contacto, 'countDocuments', async () => 0);
  t.mock.method(Contacto, 'create', async datos => {
    const contacto = new Contacto(datos);
    await contacto.validate();
    return contacto;
  });
  const token = generarToken(usuario);
  const body = { nombre: 'Luis', telefono: '612345678', email: '', notas: '', favorito: false };

  assert.equal((await pedir('POST', '/api/contactos', { token, body })).status, 201);
  assert.equal((await pedir('PUT', `/api/contactos/${guardado.id}`, { token, body })).status, 200);
  assert.equal(guardado.email, '');
  const invalido = { ...body, email: 'no-es-un-email' };
  assert.equal((await pedir('POST', '/api/contactos', { token, body: invalido })).status, 400);
});
