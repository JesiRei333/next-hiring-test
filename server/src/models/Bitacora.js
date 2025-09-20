import { DataTypes } from 'sequelize';
import { sequelize } from '../db.js';

export const Bitacora = sequelize.define('bitacora', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  actor_id: { type: DataTypes.INTEGER, allowNull: false },
  accion: { type: DataTypes.STRING, allowNull: false }, 
  entidad: { type: DataTypes.STRING, allowNull: false }, 
  entidad_id: { type: DataTypes.INTEGER, allowNull: false },
  descripcion: DataTypes.TEXT
}, { timestamps: true, underscored: true });
