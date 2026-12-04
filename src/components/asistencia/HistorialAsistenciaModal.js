import React, { useEffect, useState } from 'react';
import { CircleAlert, History } from 'lucide-react';
import api from '../../api';
import Modal from './Modal';
import { formatearFechaCorta, formatearHoraCorta, mensajeError } from '../../helpers/asistencia';

const ACCIONES = {
  creada: { label: 'Registro manual', clase: 'badge-brand' },
  corregida: { label: 'Corrección', clase: 'badge-amber' },
  cerrada: { label: 'Salida manual', clase: 'badge-amber' },
  anulada: { label: 'Anulada', clase: 'badge bg-red-500/10 text-red-300 border border-red-500/30' },
  convertida: { label: 'Convertida en turno', clase: 'badge-emerald' },
};

const fechaHora = (iso) => (iso ? `${formatearFechaCorta(iso)} ${formatearHoraCorta(iso)}` : '—');

// Campos que se muestran al comparar antes / después
const CAMPOS = [
  { key: 'entrada', label: 'Entrada', formato: fechaHora },
  { key: 'salida', label: 'Salida', formato: fechaHora },
  { key: 'evento_nombre', label: 'Evento', formato: (v) => v || 'Sin evento' },
  { key: 'observacion', label: 'Observación', formato: (v) => v || '—' },
  { key: 'turno_id', label: 'Turno', formato: (v) => (v ? `#${v}` : '—') },
];

const mismoValor = (a, b) => {
  if (a == null && b == null) return true;
  if (a == null || b == null) return false;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (typeof a === 'string' && typeof b === 'string' && !Number.isNaN(ta) && !Number.isNaN(tb) && /T/.test(a)) {
    return ta === tb;
  }
  return String(a) === String(b);
};

const Cambios = ({ antes, despues }) => {
  // Registro nuevo: se muestran sus valores; si no, solo lo que cambió
  const filas = antes
    ? CAMPOS.filter((c) => !mismoValor(antes[c.key], despues?.[c.key]))
    : CAMPOS.filter((c) => despues?.[c.key] != null);
  if (filas.length === 0) return null;
  return (
    <dl className="mt-2 space-y-1 text-xs">
      {filas.map((c) => (
        <div key={c.key} className="flex flex-wrap gap-x-2">
          <dt className="text-neutral-500 w-20 shrink-0">{c.label}</dt>
          <dd className="text-neutral-200">
            {antes && (
              <>
                <span className="line-through text-neutral-500">{c.formato(antes[c.key])}</span>
                <span className="text-neutral-500"> → </span>
              </>
            )}
            {c.formato(despues?.[c.key])}
          </dd>
        </div>
      ))}
    </dl>
  );
};

// Historial de cambios de una asistencia: quién, cuándo, por qué y qué valores cambió
const HistorialAsistenciaModal = ({ asistencia, onClose }) => {
  const [entradas, setEntradas] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/asistencias/${asistencia.id}/historial`)
      .then((r) => setEntradas(r.data))
      .catch((err) => setError(mensajeError(err, 'No se pudo cargar el historial')));
  }, [asistencia.id]);

  const origenKiosco = asistencia.origen_entrada === 'kiosco' || entradas?.some((h) => h.antes?.origen_entrada === 'kiosco');

  return (
    <Modal titulo={`Historial · ${asistencia.empleado_nombre}`} onClose={onClose} ancho="max-w-lg">
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
          <CircleAlert size={16} /> {error}
        </div>
      )}
      {!entradas && !error && <div className="skeleton h-20 rounded-xl" />}
      {entradas && (
        <ol className="space-y-3">
          {origenKiosco && (
            <li className="card p-3">
              <span className="badge-brand">Marca en el kiosco</span>
              <p className="text-xs text-neutral-400 mt-2">
                El técnico marcó con su PIN. Los valores originales aparecen tachados en la primera corrección.
              </p>
            </li>
          )}
          {entradas.length === 0 && (
            <li className="text-sm text-neutral-500 flex items-center gap-2">
              <History size={14} /> Sin cambios del administrador.
            </li>
          )}
          {entradas.map((h) => {
            const accion = ACCIONES[h.accion] || { label: h.accion, clase: 'badge' };
            return (
              <li key={h.id} className="card p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={accion.clase}>{accion.label}</span>
                  <span className="text-xs text-neutral-500">
                    {fechaHora(h.created_at)}{h.usuario && <> · {h.usuario}</>}
                  </span>
                </div>
                {h.motivo && <p className="text-sm text-neutral-200 mt-2">«{h.motivo}»</p>}
                <Cambios antes={h.antes} despues={h.despues} />
              </li>
            );
          })}
        </ol>
      )}
      {asistencia.codigo_entrada && (
        <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900/40 px-3 py-2.5">
          <p className="text-xs text-neutral-400">Códigos de comprobante vigentes · N.º {asistencia.id}</p>
          <p className="font-mono text-sm text-white mt-1">
            Entrada {asistencia.codigo_entrada}
            {asistencia.codigo_salida && <> · Salida {asistencia.codigo_salida}</>}
          </p>
          <p className="text-[11px] text-neutral-500 mt-1">
            El técnico ve el código de cada marca en el kiosco. Si una hora se corrigió, su código cambió: el que
            el técnico recibió al marcar ya no coincide con este.
          </p>
        </div>
      )}
      <p className="text-xs text-neutral-500 mt-4">
        Los cambios hechos antes de activar el historial no aparecen aquí.
      </p>
    </Modal>
  );
};

export default HistorialAsistenciaModal;
