// server/src/models/User.js
import { DataTypes } from 'sequelize';
import { sequelize } from '../db.js';

export const User = sequelize.define('users', {
  id_user: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre: DataTypes.TEXT,
  email: { type: DataTypes.TEXT, unique: true },
  curp:  { type: DataTypes.TEXT, unique: true },
  activo: { type: DataTypes.BOOLEAN, defaultValue: true },
  fk_id_cat_tipo_baja: { type: DataTypes.INTEGER, allowNull: true },
  motivo_baja: DataTypes.TEXT,
  f_baja: DataTypes.DATE,
  f_reactivacion: DataTypes.DATE
}, { timestamps: true, underscored: true });

export const UserRepo = {
  // 👇 agrega este método si no lo tenías
  findAll: () => User.findAll({ order: [['id_user','ASC']] }),

  findInactivos: () => User.findAll({
    where: { activo: false, fk_id_cat_tipo_baja: 1 },
    order: [['id_user','ASC']]
  }),

  reactivate: async (t, id_user) => {
    const u = await User.findOne({ where: { id_user }, transaction: t, lock: t.LOCK.UPDATE });
    if (!u) return { ok:false, msg:'Usuario no existe' };
    if (u.activo) return { ok:true, user:u, msg:'Ya estaba activo' };
    if (u.fk_id_cat_tipo_baja !== 1) return { ok:false, msg:'No es baja por inactividad' };
    u.activo = true; u.fk_id_cat_tipo_baja = null; u.motivo_baja = null; u.f_reactivacion = new Date();
    await u.save({ transaction: t });
    return { ok:true, user:u };
  }
};
