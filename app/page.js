'use client';
import { useEffect, useMemo, useState } from 'react';

export default function Page() {
  const [loading, setLoading] = useState(true);
  const [lista, setLista] = useState([]);
  const [error, setError] = useState(null);

  const [mostrandoNuevo, setMostrandoNuevo] = useState(false);
  const [form, setForm] = useState({ nombre: '', email: '', curp: '' });

  const [toggleLoadingId, setToggleLoadingId] = useState(null);
  const [filtroEstado, setFiltroEstado] = useState('todos'); // todos|activos|inactivos
  const [busqueda, setBusqueda] = useState('');
  const [helpLine, setHelpLine] = useState('Pasa el mouse por los botones para ver su descripción.');
  const [showHelp, setShowHelp] = useState(false);

  const [toast, setToast] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const API = process.env.NEXT_PUBLIC_API || 'http://localhost:4000';

  const cargar = async () => {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`${API}/users`);
      if (!res.ok) throw new Error('No se pudo cargar la lista');
      const json = await res.json();
      setLista(json.data || []);
    } catch (e) {
      setError(e.message || 'Error al cargar');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { cargar(); }, []); // init

  // Atajos de teclado: N (nuevo), R (refresh), S (seed)
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'n') { e.preventDefault(); abrirModalNuevo(); }
      if (e.key.toLowerCase() === 'r') { e.preventDefault(); cargar(); }
      if (e.key.toLowerCase() === 's') { e.preventDefault(); seed(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Seed data
  const seed = async () => {
    try {
      await fetch(`${API}/users/seed`, { method: 'POST' });
      await cargar();
      showToast('Se cargaron datos de ejemplo ✅');
    } catch (e) {
      showToast('No se pudieron cargar datos de ejemplo', 'error');
    }
  };

  // Reactivar / desactivar con bitácora (toggle)
  const toggleUsuario = async (u) => {
    setToggleLoadingId(u.id_user);
    try {
      if (u.activo) {
        const motivo = window.prompt('Motivo de baja:', 'Inactividad');
        if (!motivo) return;
        const res = await fetch(`${API}/users/toggle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_user: u.id_user, activar: false, motivo_baja: motivo, tipo_baja: 1 })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.msg || 'No se pudo desactivar');
        showToast('Usuario desactivado y registrado en bitácora ✅');
      } else {
        const res = await fetch(`${API}/users/toggle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_user: u.id_user, activar: true })
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.msg || 'No se pudo activar');
        showToast('Usuario activado y registrado en bitácora ✅');
      }
      await cargar();
    } catch (e) {
      showToast(e.message || 'Error al cambiar estado', 'error');
    } finally {
      setToggleLoadingId(null);
    }
  };

  const abrirModalNuevo = () => {
    setForm({ nombre: '', email: '', curp: '' });
    setMostrandoNuevo(true);
  };

  const crearUsuario = async (ev) => {
    ev?.preventDefault?.();
    try {
      const res = await fetch(`${API}/users/crear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.msg || 'No se pudo crear');
      setMostrandoNuevo(false);
      await cargar();
      showToast('Usuario creado y bitácora registrada ✅');
    } catch (e) {
      showToast(e.message || 'Error al crear usuario', 'error');
    }
  };

  const filtered = useMemo(() => {
    let arr = [...lista];
    if (filtroEstado === 'activos') arr = arr.filter(x => x.activo);
    if (filtroEstado === 'inactivos') arr = arr.filter(x => !x.activo);
    if (busqueda.trim()) {
      const q = busqueda.trim().toLowerCase();
      arr = arr.filter(x =>
        String(x.id_user).includes(q) ||
        (x.nombre || '').toLowerCase().includes(q) ||
        (x.email || '').toLowerCase().includes(q) ||
        (x.curp || '').toLowerCase().includes(q)
      );
    }
    return arr;
  }, [lista, filtroEstado, busqueda]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  useEffect(() => { if (page > totalPages) setPage(1); }, [filtered.length, totalPages, page]);
  const pageData = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  const showToast = (msg, type = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2600);
  };

  // Helpers para línea de ayuda contextual
  const help = (txt) => ({
    onMouseEnter: () => setHelpLine(txt),
    onMouseLeave: () => setHelpLine('Pasa el mouse por los botones para ver su descripción.')
  });

  return (
    <main className="page">
      <section className="hero">
        <div className="hero__text">
          <h1>Bienvenid@, candidat@ ✨</h1>
          <p>Este mini-módulo evalúa habilidades de **front + UX** y consumo de API:
            alta de usuario, activar/desactivar con bitácora y manejo de estados.</p>
          <div className="hero__chips">
            <span className="chip">N = Nuevo</span>
            <span className="chip">R = Refrescar</span>
            <span className="chip">S = Seed</span>
          </div>
        </div>
        <div className="hero__cta">
          <button
            className="btn btn-primary"
            aria-label="Crear un nuevo usuario"
            {...help('Abre el formulario para dar de alta un usuario.')}
            onClick={abrirModalNuevo}
          >
            ➕ Nuevo usuario
          </button>
          <button
            className="btn btn-secondary"
            aria-label="Cargar datos de ejemplo"
            {...help('Inserta usuarios de prueba para evaluar el flujo.')}
            onClick={seed}
          >
            🌱 Cargar ejemplos
          </button>
          <button
            className="btn btn-secondary"
            aria-label="Refrescar la tabla"
            {...help('Vuelve a consultar la API y actualiza la tabla.')}
            onClick={cargar}
          >
            🔄 Refrescar
          </button>
          <button
            className="btn btn-ghost"
            aria-label="Mostrar ayuda"
            {...help('Abre una guía rápida de uso y criterios de evaluación.')}
            onClick={() => setShowHelp(v => !v)}
          >
            ❓ Ayuda
          </button>
        </div>
      </section>

      <div className="statusbar" role="status" aria-live="polite">
        {helpLine}
      </div>

      <section className="filters card">
        <div className="filters__row">
          <div className="segmented" role="tablist" aria-label="Filtrar por estado">
            <button
              className={`segbtn ${filtroEstado === 'todos' ? 'is-active' : ''}`}
              {...help('Muestra todos los usuarios.')}
              onClick={() => setFiltroEstado('todos')}
              role="tab"
              aria-selected={filtroEstado === 'todos'}
            >Todos</button>
            <button
              className={`segbtn ${filtroEstado === 'activos' ? 'is-active' : ''}`}
              {...help('Muestra solo usuarios activos.')}
              onClick={() => setFiltroEstado('activos')}
              role="tab"
              aria-selected={filtroEstado === 'activos'}
            >Activos</button>
            <button
              className={`segbtn ${filtroEstado === 'inactivos' ? 'is-active' : ''}`}
              {...help('Muestra solo usuarios inactivos.')}
              onClick={() => setFiltroEstado('inactivos')}
              role="tab"
              aria-selected={filtroEstado === 'inactivos'}
            >Inactivos</button>
          </div>

          <label className="search">
            <span className="sr-only">Buscar</span>
            <input
              type="search"
              placeholder="Buscar por ID, nombre, email o CURP…"
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setPage(1); }}
              {...help('Filtra resultados por ID, nombre, email o CURP.')}
              aria-label="Buscar por ID, nombre, email o CURP"
            />
            <kbd>/</kbd>
          </label>
        </div>
      </section>

      {error && <div className="alert error">⚠️ {error}</div>}

      <section className="card tablecard">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th className="table-th">ID</th>
                <th className="table-th">Nombre</th>
                <th className="table-th">Email</th>
                <th className="table-th">CURP</th>
                <th className="table-th">Estado</th>
                <th className="table-th">Motivo baja</th>
                <th className="table-th">Acción</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 6 }).map((_, i) => (
                <tr key={`sk-${i}`} className="skeleton-row">
                  <td className="table-td"><div className="sk sk-sm" /></td>
                  <td className="table-td"><div className="sk sk-md" /></td>
                  <td className="table-td"><div className="sk sk-lg" /></td>
                  <td className="table-td"><div className="sk sk-md" /></td>
                  <td className="table-td"><div className="sk sk-sm" /></td>
                  <td className="table-td"><div className="sk sk-md" /></td>
                  <td className="table-td"><div className="sk sk-btn" /></td>
                </tr>
              ))}

              {!loading && pageData.length > 0 && pageData.map((u) => (
                <tr key={u.id_user} className="row-hover">
                  <td className="table-td td-strong">{u.id_user}</td>
                  <td className="table-td">{u.nombre}</td>
                  <td className="table-td">{u.email}</td>
                  <td className="table-td">{u.curp}</td>
                  <td className="table-td">
                    {u.activo
                      ? <span className="badge badge-green">ACTIVO</span>
                      : <span className="badge badge-red">INACTIVO</span>}
                  </td>
                  <td className="table-td">
                    {u.motivo_baja ? <span className="badge badge-amber" title={u.motivo_baja}>{u.motivo_baja}</span> : '—'}
                  </td>
                  <td className="table-td">
                    <button
                      disabled={toggleLoadingId === u.id_user}
                      onClick={() => toggleUsuario(u)}
                      className={`btn ${u.activo ? 'btn-danger' : 'btn-primary'}`}
                      aria-label={u.activo ? 'Desactivar usuario' : 'Activar usuario'}
                      {...help(u.activo
                        ? 'Desactiva al usuario y solicita motivo de baja (se registra en bitácora).'
                        : 'Activa al usuario y registra el evento en bitácora.')}
                    >
                      {toggleLoadingId === u.id_user
                        ? (u.activo ? 'Desactivando…' : 'Activando…')
                        : (u.activo ? 'Desactivar' : 'Activar')}
                    </button>
                  </td>
                </tr>
              ))}

              {!loading && pageData.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    <div className="empty__wrap">
                      <div className="empty__ill" aria-hidden>👤</div>
                      <p>No hay usuarios con esos criterios.</p>
                      <button className="btn btn-secondary" onClick={() => { setBusqueda(''); setFiltroEstado('todos'); }}>
                        Limpiar filtros
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > 0 && (
          <div className="pagination">
            <span>Mostrando <b>{pageData.length}</b> de <b>{filtered.length}</b></span>
            <div className="pagination__buttons">
              <button className="btn btn-secondary" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Anterior</button>
              <span className="pagepill">{page} / {totalPages}</span>
              <button className="btn btn-secondary" disabled={page >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p + 1))}>Siguiente</button>
            </div>
          </div>
        )}
      </section>

      {showHelp && (
        <aside className="help card" aria-label="Ayuda rápida">
          <h3>Guía rápida 🧭</h3>
          <ul>
            <li><b>➕ Nuevo usuario</b>: abre el modal de alta. <i>Atajo:</i> <kbd>N</kbd></li>
            <li><b>🌱 Cargar ejemplos</b>: genera mocks para probar flujos. <i>Atajo:</i> <kbd>S</kbd></li>
            <li><b>🔄 Refrescar</b>: consulta nuevamente la API. <i>Atajo:</i> <kbd>R</kbd></li>
            <li><b>Filtros</b>: segmenta por estado y busca por ID, nombre, correo o CURP.</li>
            <li><b>Acción</b>: activa/desactiva con registro en bitácora; al desactivar solicita motivo.</li>
          </ul>
        </aside>
      )}

      {mostrandoNuevo && (
        <div className="modal-backdrop" onClick={() => setMostrandoNuevo(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Nuevo usuario</h3>
              <button className="modal-close" onClick={() => setMostrandoNuevo(false)} aria-label="Cerrar">✕</button>
            </div>
            <form onSubmit={crearUsuario} className="modal-body">
              <label className="field">
                <span>Nombre</span>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(e) => setForm(v => ({ ...v, nombre: e.target.value }))}
                  required
                  placeholder="Ej. Ana Pérez"
                />
              </label>

              <label className="field">
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm(v => ({ ...v, email: e.target.value }))}
                  required
                  placeholder="ana.perez@gmail.com"
                />
              </label>

              <label className="field">
                <span>CURP</span>
                <input
                  type="text"
                  value={form.curp}
                  onChange={(e) => setForm(v => ({ ...v, curp: e.target.value.toUpperCase() }))}
                  required
                  placeholder="CURP"
                />
              </label>

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setMostrandoNuevo(false)}>Cancelar</button>
                <button type="submit" className="btn btn-primary">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'toast--error' : 'toast--ok'}`} role="status" aria-live="polite">
          {toast.msg}
        </div>
      )}

      <style jsx global>{`
        :root{
          --guinda:#7A0019;
          --guinda-700:#5c0013;
          --guinda-50:#fdf4f7;
          --text:#111827;
          --muted:#6b7280;
          --ring:#1f2937;
          --border:#e5e7eb;
          --bg:#ffffff;
          --bg-soft:#f9fafb;
          --amber:#f59e0b;
          --amber-100:#fef3c7;
          --red-50:#fef2f2;
          --red-200:#fecaca;
          --red-700:#b91c1c;
          --green-700:#166534;
          --green-100:#dcfce7;
          --shadow-lg:0 24px 60px rgba(0,0,0,.10);
          --shadow-md:0 12px 32px rgba(0,0,0,.08);
          --radius:16px;
        }

        *{ box-sizing:border-box; }
        kbd{ font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; border:1px solid var(--border); padding:2px 6px; border-radius:6px; font-size:12px; background:#fff; }
        .sr-only{ position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }

        .page{ max-width:1160px; margin:0 auto; padding:24px; color:var(--text); background:var(--bg); line-height:1.5; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Noto Sans, "Helvetica Neue", Arial; }

        /* Hero */
        .hero{
          border:1px solid var(--border);
          border-radius:calc(var(--radius) + 4px);
          padding:20px;
          margin-bottom:16px;
          background:
            radial-gradient(1200px 200px at 10% -10%, rgba(122,0,25,.12), transparent 60%),
            linear-gradient(180deg, #fff, #fff);
          box-shadow: var(--shadow-lg);
          display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:16px;
        }
        .hero__text h1{
          margin:0 0 6px; font-size:28px; font-weight:900; letter-spacing:-.01em; color:var(--guinda);
        }
        .hero__text p{ margin:0 0 10px; color:#374151; max-width:62ch; }
        .hero__chips{ display:flex; gap:8px; flex-wrap:wrap; }
        .chip{ display:inline-flex; align-items:center; gap:.4rem; padding:.25rem .6rem; border-radius:999px; font-weight:700; font-size:12px; background:var(--guinda-50); color:var(--guinda); border:1px solid #f6d8df; }

        .hero__cta{ display:flex; flex-wrap:wrap; gap:8px; }

        /* Statusbar */
        .statusbar{
          margin:10px 0 16px;
          padding:10px 12px;
          background:var(--bg-soft);
          border:1px solid var(--border);
          border-radius:12px;
          color:#374151;
        }

        /* Botones */
        .btn{ appearance:none; border:1px solid transparent; border-radius:12px; padding:10px 14px; font-weight:800; cursor:pointer; transition: transform .06s ease, box-shadow .15s ease, background .15s ease, color .15s ease; outline:none; }
        .btn:disabled{ opacity:.55; cursor:not-allowed; }
        .btn:focus-visible{ box-shadow:0 0 0 3px rgba(31,41,55,.35); }
        .btn-primary{ background:var(--guinda); color:#fff; box-shadow:0 6px 16px rgba(122,0,25,.18); }
        .btn-primary:hover{ background:var(--guinda-700); transform: translateY(-1px); }
        .btn-secondary{ background:var(--bg-soft); border-color:var(--border); color:var(--ring); }
        .btn-secondary:hover{ background:#eef2f7; transform: translateY(-1px); }
        .btn-danger{ background:#fee2e2; color:#991b1b; border:1px solid #fecaca; }
        .btn-danger:hover{ background:#fecaca; transform: translateY(-1px); }
        .btn-ghost{ background:transparent; border:1px dashed var(--border); color:#374151; }
        .btn-ghost:hover{ background:#f8fafc; transform: translateY(-1px); }

        /* Tarjetas & contenedores */
        .card{ border:1px solid var(--border); border-radius:var(--radius); background:#fff; box-shadow:var(--shadow-md); padding:12px; }

        /* Filtros */
        .filters{ margin:10px 0 16px; }
        .filters__row{ display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
        .segmented{ display:flex; background:var(--bg-soft); border:1px solid var(--border); padding:4px; border-radius:12px; gap:4px; }
        .segbtn{ background:transparent; border:1px solid transparent; padding:8px 12px; border-radius:10px; font-weight:700; cursor:pointer; }
        .segbtn.is-active{ background:#fff; border-color:var(--border); box-shadow:0 2px 10px rgba(0,0,0,.04); }

        .search{ position:relative; min-width:260px; display:flex; align-items:center; gap:8px; }
        .search input{ width:100%; border:1px solid var(--border); border-radius:12px; padding:10px 36px 10px 12px; outline:none; }
        .search input:focus{ box-shadow:0 0 0 3px rgba(31,41,55,.15); }
        .search kbd{ position:absolute; right:8px; }

        /* Tabla */
        .tablecard{ overflow:hidden; }
        .table-wrap{ overflow-x:auto; }
        .table{ width:100%; border-collapse:collapse; font-size:14px; }
        .table thead tr{ background:#fafafa; }
        .table-th{ text-align:left; padding:12px 14px; font-weight:800; color:#374151; border-bottom:1px solid var(--border); white-space:nowrap; }
        .table-td{ padding:12px 14px; color:#374151; border-bottom:1px solid var(--border); vertical-align:middle; }
        .td-strong{ font-weight:700; color:#111827; }
        .row-hover:hover{ background: color-mix(in srgb, var(--guinda-50) 40%, #fff); }

        .badge{ display:inline-flex; align-items:center; gap:.4rem; font-size:12px; font-weight:800; padding:4px 8px; border-radius:999px; border:1px solid transparent; white-space:nowrap; }
        .badge-amber{ background:var(--amber-100); border-color:#fde68a; color:#92400e; }
        .badge-green{ background:var(--green-100); border-color:#bbf7d0; color:var(--green-700); }
        .badge-red{ background:#fee2e2; border-color:#fecaca; color:#991b1b; }

        .empty{ text-align:center; color:#6b7280; padding:28px 0; font-weight:600; }
        .empty__wrap{ display:grid; gap:10px; justify-items:center; }
        .empty__ill{ font-size:36px; opacity:.6; }

        /* Skeletons */
        @keyframes pulse { 50% { opacity: .5 } }
        .skeleton-row .sk{ height:12px; border-radius:6px; background:#e5e7eb; animation:pulse 1.2s ease-in-out infinite; }
        .sk-sm{ width:32px; } .sk-md{ width:160px; } .sk-lg{ width:220px; } .sk-btn{ width:96px; height:32px; }

        /* Paginación */
        .pagination{ padding:10px 6px 4px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; }
        .pagination__buttons{ display:flex; align-items:center; gap:8px; }
        .pagepill{ display:inline-flex; align-items:center; justify-content:center; min-width:52px; height:36px; padding:0 10px; border:1px solid var(--border); border-radius:12px; background:#fff; }

        /* Ayuda lateral */
        .help{ position:fixed; right:20px; bottom:20px; width:320px; z-index:30; }
        .help h3{ margin:2px 0 8px; color:var(--guinda); }
        .help ul{ margin:0; padding-left:18px; }

        /* Modal */
        .modal-backdrop{ position:fixed; inset:0; background:rgba(17,24,39,.45); display:flex; align-items:center; justify-content:center; padding:16px; z-index:50; }
        .modal{ width:100%; max-width:520px; background:#fff; border-radius:16px; border:1px solid var(--border); box-shadow:0 20px 48px rgba(0,0,0,.20); overflow:hidden; }
        .modal-header{ display:flex; align-items:center; justify-content:space-between; padding:12px 14px; border-bottom:1px solid var(--border); }
        .modal-header h3{ margin:0; font-size:18px; font-weight:900; color:var(--guinda); letter-spacing:-.01em; }
        .modal-close{ background:transparent; border:none; font-size:18px; cursor:pointer; padding:6px 8px; }
        .modal-body{ padding:14px; display:grid; gap:12px; }
        .field{ display:grid; gap:6px; }
        .field span{ font-size:12px; font-weight:800; color:#374151; }
        .field input{ border:1px solid var(--border); border-radius:10px; padding:10px 12px; outline:none; }
        .field input:focus{ box-shadow:0 0 0 3px rgba(31,41,55,.2); }
        .modal-actions{ display:flex; gap:8px; justify-content:flex-end; margin-top:4px; }

        /* Alerts & Toasts */
        .alert{ border-radius:12px; padding:10px 12px; font-size:14px; border:1px solid var(--border); background:#fff; }
        .alert.error{ border-color:var(--red-200); background:var(--red-50); color:var(--red-700); }

        .toast{
          position:fixed; right:20px; top:20px; z-index:60;
          padding:10px 14px; border-radius:12px; font-weight:800; border:1px solid var(--border);
          background:#fff; box-shadow:var(--shadow-md);
          animation: slidein .18s ease-out;
        }
        .toast--ok{ border-color:#d1fae5; background:#ecfdf5; color:#065f46; }
        .toast--error{ border-color:#fecaca; background:#fff1f2; color:#9f1239; }
        @keyframes slidein { from{ transform:translateY(-10px); opacity:0 } to { transform:translateY(0); opacity:1 } }

        @media (max-width: 720px){
          .hero{ padding:16px; }
          .hero__cta .btn{ flex:1; }
          .filters__row{ align-items:stretch; }
          .search{ width:100%; }
        }
      `}</style>
    </main>
  );
}
