import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db.js';
import usersRouter from './routes/users.js';
import { User } from './models/User.js';
import { Bitacora } from './models/Bitacora.js';

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use('/users', usersRouter);

const PORT = process.env.PORT || 4000;

initDb([User, Bitacora]).then(() => {
  app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
}).catch(e => {
  console.error('No se pudo iniciar DB:', e.message);
  process.exit(1);
});
