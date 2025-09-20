// routes/users.js
import { Router } from 'express';
import { sequelize } from '../db.js';
import { User, UserRepo } from '../models/User.js';
import { Bitacora } from '../models/Bitacora.js';
import { Op } from 'sequelize';
import { enviarCorreoReactivacion } from '../util/mailer.js';

const r = Router();
const MOCK_ACTOR_ID = 9999; // admin mock

// --- seed rápido (ya lo tenías)
r.post('/seed', async (_req, res) => {
  try {
    await User.bulkCreate([
      { nombre:'Ana',  email:'ana@mail.com',  curp:'CURPANA',  activo:false, fk_id_cat_tipo_baja:1, motivo_baja:'Inactividad', f_baja:new Date() },
      { nombre:'Luis', email:'luis@mail.com', curp:'CURPLUIS', activo:true },
      { nombre:'Majo', email:'majo@mail.com', curp:'CURPMAJO', activo:false, fk_id_cat_tipo_baja:2, motivo_baja:'Baja definitiva' }
    ], { ignoreDuplicates: true });
    res.json({ success:true });
  } catch (e) {
    res.status(500).json({ success:false, error:e.message });
  }
});

// --- lista solo inactivos por inactividad (igual que antes)
r.get('/inactivos', async (_req, res) => {
  const data = await UserRepo.findInactivos();
  res.json({ data });
});

// --- NUEVO: listar TODOS (para poder ver activos e inactivos)
r.get('/', async (_req, res) => {
  const data = await UserRepo.findAll();
  res.json({ data });
});

// --- NUEVO: crear usuario
r.post('/crear', async (req, res) => {
  const { nombre = '', email = '', curp = '' } = req.body || {};
  if (!nombre?.trim() || !email?.trim() || !curp?.trim()) {
    return res.status(400).json({ success:false, msg:'Nombre, email y curp son obligatorios.' });
  }

  const t = await sequelize.transaction();
  try {
    const dup = await User.findOne({
      where: { [Op.or]: [{ email }, { curp }] },
      transaction: t, lock: t.LOCK.UPDATE
    });
    if (dup) {
      await t.rollback();
      return res.status(409).json({ success:false, msg:'Email o CURP ya existen.' });
    }

    const nuevo = await User.create({
      nombre: nombre.trim(),
      email: email.trim().toLowerCase(),
      curp: curp.trim().toUpperCase(),
      activo: true,
      fk_id_cat_tipo_baja: null,
      motivo_baja: null,
      f_baja: null,
      f_reactivacion: null
    }, { transaction: t });

    await Bitacora.create({
      actor_id: MOCK_ACTOR_ID,
      accion: 'CREAR_USUARIO',
      entidad: 'users',
      entidad_id: nuevo.id_user,
      descripcion: `Alta de usuario: ${nuevo.nombre} (${nuevo.email})`
    }, { transaction: t });

    await t.commit();
    res.json({ success:true, user: nuevo });
  } catch (e) {
    await t.rollback();
    res.status(500).json({ success:false, msg:'Error al crear usuario' });
  }
});

// --- NUEVO: toggle activar/desactivar
r.post('/toggle', async (req, res) => {
  const { id_user, activar, motivo_baja, tipo_baja = 1 } = req.body || {};
  if (!id_user || typeof activar !== 'boolean') {
    return res.status(400).json({ success:false, msg:'id_user y activar son requeridos.' });
  }

  const t = await sequelize.transaction();
  try {
    const u = await User.findOne({ where: { id_user }, transaction: t, lock: t.LOCK.UPDATE });
    if (!u) { await t.rollback(); return res.status(404).json({ success:false, msg:'Usuario no existe' }); }

    if (activar) {
      if (u.activo) { await t.rollback(); return res.json({ success:true, msg:'Ya estaba activo', user:u }); }
      u.activo = true;
      u.fk_id_cat_tipo_baja = null;
      u.motivo_baja = null;
      u.f_baja = null;
      u.f_reactivacion = new Date();
      await u.save({ transaction: t });

      await Bitacora.create({
        actor_id: MOCK_ACTOR_ID,
        accion: 'ACTIVAR_USUARIO',
        entidad: 'users',
        entidad_id: u.id_user,
        descripcion: 'Activación manual (toggle)'
      }, { transaction: t });
    } else {
      if (!motivo_baja?.trim()) {
        await t.rollback();
        return res.status(400).json({ success:false, msg:'motivo_baja es requerido para desactivar.' });
      }
      if (!u.activo) { await t.rollback(); return res.json({ success:true, msg:'Ya estaba inactivo', user:u }); }

      u.activo = false;
      u.fk_id_cat_tipo_baja = tipo_baja ?? 1; // por defecto 1=inactividad
      u.motivo_baja = motivo_baja.trim();
      u.f_baja = new Date();
      await u.save({ transaction: t });

      await Bitacora.create({
        actor_id: MOCK_ACTOR_ID,
        accion: 'DESACTIVAR_USUARIO',
        entidad: 'users',
        entidad_id: u.id_user,
        descripcion: `Baja: ${u.motivo_baja} (tipo=${u.fk_id_cat_tipo_baja})`
      }, { transaction: t });
    }

    await t.commit();
    res.json({ success:true, user:u });
  } catch (e) {
    await t.rollback();
    res.status(500).json({ success:false, msg:'Error al cambiar estado' });
  }
});

// --- tu ruta existente de reactivar por inactividad (la mantenemos)
r.post('/reactivar', async (req, res) => {
  const { id_user } = req.body || {};
  const actorId = MOCK_ACTOR_ID;
  if (!id_user) return res.status(400).json({ success:false, msg:'id_user requerido' });

  const t = await sequelize.transaction();
  try {
    const result = await UserRepo.reactivate(t, id_user);
    if (!result.ok) { await t.rollback(); return res.status(400).json({ success:false, msg:result.msg }); }

    await Bitacora.create({
      actor_id: actorId, accion:'REACTIVAR_USUARIO',
      entidad:'users', entidad_id:id_user, descripcion:'Reactivación por inactividad'
    }, { transaction: t });

    await t.commit();

    if (process.env.MAIL_ACTIVE === 'true') {
      await enviarCorreoReactivacion({ to: result.user.email, nombre: result.user.nombre });
    } else {
      console.log('[MAIL MOCK] omitido, MAIL_ACTIVE=false');
    }
    res.json({ success:true, user: result.user });
  } catch (e) {
    await t.rollback();
    res.status(500).json({ success:false, msg:'Error inesperado' });
  }
});

export default r;
