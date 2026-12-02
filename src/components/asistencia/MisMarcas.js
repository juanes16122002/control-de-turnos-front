import React from 'react';
import {
  ArrowLeft, ChevronLeft, ChevronRight, FileDown, CircleAlert, Pencil, Ban, LoaderCircle, MapPin,
} from 'lucide-react';
import { formatearHoraCorta, formatearDuracion, formatearDistancia } from '../../helpers/asistencia';

// Mes local actual (YYYY-MM), en horario de Chile como el servidor
export const mesActualChile = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }).slice(0, 7);

export const moverMes = (mes, delta) => {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const nombreMes = (mes) => {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString('es-CL', { month: 'long', year: 'numeric' });
};

const fechaCorta = (fecha) =>
  new Date(`${fecha}T12:00:00`).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });

// Hora corta; con día si cae en otra fecha que la de la entrada (turno nocturno)
const hora = (iso, fecha) => {
  if (!iso) return '—';
  const dia = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Santiago' });
  return dia !== fecha ? `${formatearHoraCorta(iso)} (${dia.slice(8, 10)}/${dia.slice(5, 7)})` : formatearHoraCorta(iso);
};

const Nota = ({ icon: Icon, className, children }) => (
  <p className={`flex items-start gap-1.5 text-xs mt-1.5 ${className}`}>
    <Icon size={12} className="shrink-0 mt-0.5" /> <span>{children}</span>
  </p>
);

// "Mis marcas" del kiosco: el técnico ve sus propios registros del mes (derecho de acceso),
// incluidos los cambios de la administración, y puede descargarlos en PDF.
const MisMarcas = ({
  nombre, datos, mes, cargando, error, descargando, onMes, onDescargar, onVolver,
}) => {
  const esMesActual = mes >= mesActualChile();
  const marcas = datos?.marcas || [];

  return (
    <div className="card w-full max-w-lg p-5 sm:p-6 animate-slide-up">
      <button onClick={onVolver} className="btn-ghost btn-sm -ml-2 mb-3">
        <ArrowLeft size={16} /> Volver
      </button>
      <p className="text-center text-neutral-400 text-sm">{datos?.empleado?.nombre || nombre}</p>
      <p className="text-center font-display text-2xl font-normal tracking-wide text-white mb-4">Mis marcas</p>

      <div className="flex items-center justify-between gap-2 mb-4">
        <button type="button" className="btn-ghost btn-sm" onClick={() => onMes(moverMes(mes, -1))} disabled={cargando} aria-label="Mes anterior">
          <ChevronLeft size={18} />
        </button>
        <p className="text-white font-medium first-letter:uppercase" aria-live="polite">{nombreMes(mes)}</p>
        <button type="button" className="btn-ghost btn-sm" onClick={() => onMes(moverMes(mes, 1))} disabled={cargando || esMesActual} aria-label="Mes siguiente">
          <ChevronRight size={18} />
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4" role="alert">
          <CircleAlert size={18} className="shrink-0 mt-0.5" /> <span>{error}</span>
        </div>
      )}

      {cargando ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="skeleton h-16 rounded-xl" />)}</div>
      ) : marcas.length === 0 ? (
        <p className="text-center text-neutral-500 py-8">No tienes marcas en este mes.</p>
      ) : (
        <ul className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
          {marcas.map((r) => (
            <li key={r.id} className={`rounded-xl border border-neutral-800 bg-neutral-900/40 px-4 py-3 ${r.anulada ? 'opacity-60' : ''}`}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm text-white font-medium first-letter:uppercase">{fechaCorta(r.fecha)}</p>
                <p className="text-sm text-neutral-300 tabular-nums">
                  {hora(r.entrada, r.fecha)} – {r.salida ? hora(r.salida, r.fecha) : 'sin salida'}
                  {r.horas != null && <span className="text-neutral-500"> · {formatearDuracion(r.horas)}</span>}
                </p>
              </div>
              {r.evento_nombre && (
                <p className="text-xs text-neutral-400 mt-0.5">{r.evento_nombre}{r.empresa_nombre ? ` · ${r.empresa_nombre}` : ''}</p>
              )}
              {r.corregida_entrada && (
                <Nota icon={Pencil} className="text-amber-300/90">
                  {r.entrada_original
                    ? <>Entrada corregida por la administración. Marcaste a las {hora(r.entrada_original, r.fecha)}.</>
                    : 'Entrada registrada por la administración.'}
                </Nota>
              )}
              {r.corregida_salida && (
                <Nota icon={Pencil} className="text-amber-300/90">
                  {r.salida_original
                    ? <>Salida corregida por la administración. Marcaste a las {hora(r.salida_original, r.fecha)}.</>
                    : 'Salida registrada por la administración.'}
                </Nota>
              )}
              {r.anulada && (
                <Nota icon={Ban} className="text-red-300/90">Anulada: {r.motivo_anulacion || 'sin motivo'}</Nota>
              )}
              {r.distancia_entrada_m != null && (
                <Nota icon={MapPin} className="text-neutral-500">Entrada a {formatearDistancia(r.distancia_entrada_m)} del local</Nota>
              )}
              <p className="text-[11px] text-neutral-500 mt-1.5 font-mono">
                N.º {r.id} · Entrada {r.codigo_entrada}{r.codigo_salida ? ` · Salida ${r.codigo_salida}` : ''}
              </p>
            </li>
          ))}
        </ul>
      )}

      {!cargando && marcas.length > 0 && (
        <p className="text-sm text-neutral-300 mt-4 text-center">
          Total del mes: <b className="text-white">{formatearDuracion(datos.total_horas)}</b>
          <span className="block text-xs text-neutral-500">Solo marcas con salida y no anuladas</span>
        </p>
      )}

      <button type="button" onClick={onDescargar} disabled={cargando || descargando} className="btn-secondary w-full py-3 mt-4">
        {descargando ? <LoaderCircle size={18} className="animate-spin" /> : <FileDown size={18} />}
        {descargando ? 'Preparando PDF…' : 'Descargar PDF del mes'}
      </button>
      <p className="text-xs text-neutral-500 text-center mt-3">
        El código de cada marca depende de su hora exacta: si la hora cambia, el código también.
        Si algo no está bien, avisa a la administración.
      </p>
    </div>
  );
};

export default MisMarcas;
