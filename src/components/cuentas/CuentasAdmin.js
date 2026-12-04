import React, { useCallback, useEffect, useState } from 'react';
import {
  UserCog, Plus, Pencil, KeyRound, UserX, UserCheck, CircleAlert, Eye, EyeOff,
} from 'lucide-react';
import api, { cerrarSesionLocal } from '../../api';
import Modal from '../asistencia/Modal';
import { mensajeError } from '../../helpers/asistencia';
import { adminActual } from '../../helpers/sesion';

const MIN_CONTRASENA = 10;

const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' }) : null);
const fechaHora = (iso) => (iso
  ? new Date(iso).toLocaleString('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : null);

const ordenar = (lista) => [...lista].sort((a, b) => (b.activo - a.activo) || a.nombre.localeCompare(b.nombre, 'es'));

// Campo de contraseña con botón para mostrarla
const CampoContrasena = ({ id, label, value, onChange, autoComplete = 'new-password', autoFocus }) => {
  const [ver, setVer] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type={ver ? 'text' : 'password'}
          className="input pr-10"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={72}
          autoFocus={autoFocus}
        />
        <button type="button" onClick={() => setVer((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 btn-ghost btn-xs" aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
          {ver ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  );
};

const AvisoError = ({ children, onCerrar }) => (
  <div className="flex items-center justify-between gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3" role="alert">
    <span className="flex items-center gap-2"><CircleAlert size={16} className="shrink-0" /> {children}</span>
    {onCerrar && <button type="button" className="btn-ghost btn-xs" onClick={onCerrar}>Cerrar</button>}
  </div>
);

// Cambio de la propia contraseña: al terminar, el servidor cierra todas las sesiones de la cuenta
const MiCuenta = ({ yo }) => {
  const [form, setForm] = useState({ actual: '', nueva: '', repetir: '' });
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    if (form.nueva.length < MIN_CONTRASENA) return setError(`La contraseña nueva debe tener al menos ${MIN_CONTRASENA} caracteres`);
    if (form.nueva !== form.repetir) return setError('Las contraseñas nuevas no coinciden');
    try {
      setGuardando(true);
      await api.post('/mi-cuenta/contrasena', { actual: form.actual, nueva: form.nueva });
      cerrarSesionLocal('contrasena');
    } catch (err) {
      setError(mensajeError(err, 'No se pudo cambiar la contraseña'));
      setGuardando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="card p-4 sm:p-5 space-y-3">
      <div>
        <p className="label mb-0">Mi cuenta</p>
        <p className="text-sm text-white mt-1">{yo?.nombre} <span className="text-neutral-500">· {yo?.usuario}</span></p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <CampoContrasena id="mi-actual" label="Contraseña actual" value={form.actual} onChange={(v) => setForm({ ...form, actual: v })} autoComplete="current-password" />
        <CampoContrasena id="mi-nueva" label="Contraseña nueva" value={form.nueva} onChange={(v) => setForm({ ...form, nueva: v })} />
        <CampoContrasena id="mi-repetir" label="Repite la nueva" value={form.repetir} onChange={(v) => setForm({ ...form, repetir: v })} />
      </div>
      {error && <AvisoError>{error}</AvisoError>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-neutral-500">Al menos {MIN_CONTRASENA} caracteres. Al cambiarla se cierra tu sesión en todos los dispositivos.</p>
        <button type="submit" className="btn-secondary" disabled={guardando || !form.actual || !form.nueva || !form.repetir}>
          <KeyRound size={16} /> {guardando ? 'Cambiando…' : 'Cambiar contraseña'}
        </button>
      </div>
    </form>
  );
};

const ModalNombre = ({ cuenta, onClose, onGuardada }) => {
  const [nombre, setNombre] = useState(cuenta.nombre);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    try {
      setGuardando(true);
      const res = await api.put(`/administradores/${cuenta.id}`, { nombre: nombre.trim() });
      onGuardada(res.data, 'Nombre actualizado');
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar'));
      setGuardando(false);
    }
  };
  return (
    <Modal titulo={`Nombre · ${cuenta.usuario}`} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <div>
          <label className="label" htmlFor="cuenta-nombre">Nombre visible</label>
          <input id="cuenta-nombre" className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} autoFocus />
          <p className="text-xs text-neutral-500 mt-1.5">Es el nombre que aparece en el historial de cambios desde ahora. Los cambios anteriores conservan el nombre que tenía.</p>
        </div>
        {error && <AvisoError>{error}</AvisoError>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={guardando || nombre.trim().length < 2}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
      </form>
    </Modal>
  );
};

const ModalContrasena = ({ cuenta, onClose, onGuardada }) => {
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    try {
      setGuardando(true);
      const res = await api.post(`/administradores/${cuenta.id}/contrasena`, { contrasena });
      onGuardada(res.data, `Contraseña de ${cuenta.nombre} restablecida. Entrégasela en persona y pídele que la cambie en «Mi cuenta».`);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo restablecer la contraseña'));
      setGuardando(false);
    }
  };
  return (
    <Modal titulo={`Restablecer contraseña · ${cuenta.nombre}`} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        <CampoContrasena id="reset-contrasena" label="Contraseña nueva" value={contrasena} onChange={setContrasena} autoFocus />
        <p className="text-xs text-neutral-500">Al menos {MIN_CONTRASENA} caracteres. Se cerrarán las sesiones abiertas de esta cuenta.</p>
        {error && <AvisoError>{error}</AvisoError>}
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn-primary" disabled={guardando || contrasena.length < MIN_CONTRASENA}>{guardando ? 'Guardando…' : 'Restablecer'}</button>
        </div>
      </form>
    </Modal>
  );
};

// Cuentas de administrador: cada persona entra con la suya y el historial de cambios registra quién hizo cada cosa
const CuentasAdmin = () => {
  const yo = adminActual();
  const [cuentas, setCuentas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [nueva, setNueva] = useState({ nombre: '', usuario: '', contrasena: '' });
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [modal, setModal] = useState(null); // { tipo: 'nombre' | 'contrasena', cuenta }

  const mostrarAviso = (msg) => {
    setAviso(msg);
    setTimeout(() => setAviso(''), 6000);
  };

  const cargar = useCallback(async () => {
    try {
      setCargando(true);
      const res = await api.get('/administradores');
      setCuentas(res.data);
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron cargar las cuentas'));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const reemplazar = (cuenta) => setCuentas((prev) => ordenar(prev.map((c) => (c.id === cuenta.id ? cuenta : c))));

  const crear = async (e) => {
    e.preventDefault();
    setError('');
    if (nueva.contrasena.length < MIN_CONTRASENA) return setError(`La contraseña debe tener al menos ${MIN_CONTRASENA} caracteres`);
    try {
      setCreando(true);
      const res = await api.post('/administradores', {
        nombre: nueva.nombre.trim(), usuario: nueva.usuario.trim(), contrasena: nueva.contrasena,
      });
      setCuentas((prev) => ordenar([...prev, res.data]));
      setNueva({ nombre: '', usuario: '', contrasena: '' });
      mostrarAviso(`Cuenta «${res.data.usuario}» creada. Entrégale la contraseña en persona y pídele que la cambie en «Mi cuenta».`);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo crear la cuenta'));
    } finally {
      setCreando(false);
    }
  };

  const desactivar = async (c) => {
    if (!window.confirm(`¿Desactivar la cuenta de ${c.nombre}? No podrá entrar al panel y se cerrarán sus sesiones. Su nombre se mantiene en el historial y puedes reactivarla después.`)) return;
    try {
      setError('');
      reemplazar((await api.post(`/administradores/${c.id}/desactivar`)).data);
      mostrarAviso(`Cuenta de ${c.nombre} desactivada.`);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo desactivar la cuenta'));
    }
  };

  const reactivar = async (c) => {
    try {
      setError('');
      reemplazar((await api.post(`/administradores/${c.id}/reactivar`)).data);
      mostrarAviso(`Cuenta de ${c.nombre} reactivada.`);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo reactivar la cuenta'));
    }
  };

  const alGuardar = (cuenta, msg) => {
    reemplazar(cuenta);
    setModal(null);
    mostrarAviso(msg);
  };

  const puedeCrear = nueva.nombre.trim().length >= 2 && /^[A-Za-z0-9._-]{3,40}$/.test(nueva.usuario.trim()) && nueva.contrasena;

  return (
    <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 animate-fade-in max-w-5xl">
      <div className="flex items-center gap-3">
        <div className="icon-tile">
          <UserCog className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="page-title">Cuentas</h1>
          <p className="text-sm text-neutral-400">Cada persona que administra entra con su propia cuenta: el historial de cambios registra quién hizo cada corrección.</p>
        </div>
      </div>

      <MiCuenta yo={yo} />

      <form onSubmit={crear} className="card p-4 sm:p-5 space-y-3">
        <p className="label mb-0">Agregar cuenta</p>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_12rem_12rem_auto] gap-3 sm:items-end">
          <div>
            <label className="label" htmlFor="cuenta-nueva-nombre">Nombre y apellido</label>
            <input id="cuenta-nueva-nombre" className="input" value={nueva.nombre} onChange={(e) => setNueva({ ...nueva, nombre: e.target.value })} placeholder="Ej: María Pérez" maxLength={80} />
          </div>
          <div>
            <label className="label" htmlFor="cuenta-nueva-usuario">Usuario</label>
            <input id="cuenta-nueva-usuario" className="input" value={nueva.usuario} onChange={(e) => setNueva({ ...nueva, usuario: e.target.value })} placeholder="Ej: maria.perez" maxLength={40} autoComplete="off" autoCapitalize="none" spellCheck={false} />
          </div>
          <CampoContrasena id="cuenta-nueva-contrasena" label="Contraseña inicial" value={nueva.contrasena} onChange={(v) => setNueva({ ...nueva, contrasena: v })} />
          <button type="submit" className="btn-primary" disabled={!puedeCrear || creando}>
            <Plus size={16} /> {creando ? 'Creando…' : 'Crear'}
          </button>
        </div>
        <p className="text-xs text-neutral-500">
          Usuario: letras sin tilde, números, punto, guion o guion bajo. Contraseña: al menos {MIN_CONTRASENA} caracteres.
          Todas las cuentas tienen los mismos permisos.
        </p>
      </form>

      {error && <AvisoError onCerrar={() => setError('')}>{error}</AvisoError>}
      {aviso && (
        <div className="text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 animate-slide-down" role="status">{aviso}</div>
      )}

      {cargando ? (
        <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="skeleton h-20 rounded-xl" />)}</div>
      ) : (
        <ul className="space-y-2">
          {cuentas.map((c) => {
            const soyYo = c.id === yo?.id;
            return (
              <li key={c.id} className={`card p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${c.activo ? '' : 'opacity-60'}`}>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium flex flex-wrap items-center gap-2">
                    {c.nombre}
                    <span className="text-neutral-500 font-normal text-sm">{c.usuario}</span>
                    {soyYo && <span className="badge-brand">Tú</span>}
                    {!c.activo && <span className="badge bg-neutral-800 text-neutral-400 border border-neutral-700">Desactivada</span>}
                  </p>
                  <p className="text-xs text-neutral-500 mt-1">
                    {c.ultimo_acceso ? `Último acceso: ${fechaHora(c.ultimo_acceso)}` : 'Nunca ha entrado'}
                    {c.creado_por_nombre && ` · Creada por ${c.creado_por_nombre} el ${fecha(c.creado_en)}`}
                    {!c.activo && c.desactivado_en && ` · Desactivada el ${fecha(c.desactivado_en)}${c.desactivado_por_nombre ? ` por ${c.desactivado_por_nombre}` : ''}`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="btn-ghost btn-sm" onClick={() => setModal({ tipo: 'nombre', cuenta: c })}>
                    <Pencil size={14} /> Nombre
                  </button>
                  {!soyYo && c.activo && (
                    <>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => setModal({ tipo: 'contrasena', cuenta: c })}>
                        <KeyRound size={14} /> Contraseña
                      </button>
                      <button type="button" className="btn-ghost btn-sm hover:text-red-400" onClick={() => desactivar(c)}>
                        <UserX size={14} /> Desactivar
                      </button>
                    </>
                  )}
                  {!c.activo && (
                    <button type="button" className="btn-ghost btn-sm" onClick={() => reactivar(c)}>
                      <UserCheck size={14} /> Reactivar
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {modal?.tipo === 'nombre' && <ModalNombre cuenta={modal.cuenta} onClose={() => setModal(null)} onGuardada={alGuardar} />}
      {modal?.tipo === 'contrasena' && <ModalContrasena cuenta={modal.cuenta} onClose={() => setModal(null)} onGuardada={alGuardar} />}
    </div>
  );
};

export default CuentasAdmin;
