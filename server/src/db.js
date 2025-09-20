import dotenv from 'dotenv';
import { Sequelize } from 'sequelize';
dotenv.config();

export const sequelize = new Sequelize(
  process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASS,
  { host: process.env.DB_HOST, port: process.env.DB_PORT, dialect: 'postgres', logging: false }
);

export async function initDb(models) {
  for (const m of models) if (typeof m.associate === 'function') m.associate();
  await sequelize.authenticate();
  await sequelize.sync(); // para el examen; en prod usa migraciones
}
