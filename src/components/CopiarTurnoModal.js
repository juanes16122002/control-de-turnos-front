import React, { useState } from 'react';
import { CalendarDays, UserCheck, Users } from 'lucide-react';
import Modal from './asistencia/Modal';
import { formatearHoraCorta, soloActivos, activosPrimero } from '../helpers/asistencia';

const CopiarTurnoModal = ({
  turno,
  empleados,
  empleadoActualId,
  copiando,
  error,
  onClose,
  onCopiar,
}) => {
  const disponibles = activosPrimero(
    soloActivos(empleados).filter((emp) => emp.id !== empleadoActualId)
  );
  const [seleccionados, setSeleccionados] = useState(() =>
    disponibles.length > 0 ? [disponibles[0].id] : []
  );
  const [fecha, setFecha] = useState(turno.fecha || '');

  const todosSeleccionados = disponibles.length > 0 && seleccionados.length === disponibles.length;

  const toggle = (id) => {
    setSeleccionados((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const alternarTodos = () => {
    setSeleccionados(todosSeleccionados ? [] : disponibles.map((emp) => emp.id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (seleccionados.length === 0) return;
    onCopiar({ empleado_ids: seleccionados, fecha: fecha || undefined });
  };

  return (
    <Modal titulo="Copiar turno a otros técnicos" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl bg-neutral-800/40 border border-neutral-700/50 p-3 text-sm space-y-1">
          <p className="text-neutral-200 font-medium">{turno.nombre_evento || 'Sin evento'}</p>
          <p className="text-xs text-neutral-400">
            {turno.fecha}
            {turno.area ? ` · ${turno.area}` : ''}
          </p>
          <p className="text-xs text-neutral-400 font-mono">
            {formatearHoraCorta(turno.hora_entrada)} – {formatearHoraCorta(turno.hora_salida)}
          </p>
        </div>

        {disponibles.length === 0 ? (
          <p className="text-sm text-amber-400">
            No hay otros técnicos activos para copiar este turno.
          </p>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="label mb-0">Técnicos de destino</label>
                <button type="button" onClick={alternarTodos} className="btn-ghost btn-xs">
                  <Users size={13} />
                  {todosSeleccionados ? 'Quitar todos' : 'Seleccionar todos'}
                </button>
              </div>
              <div className="max-h-56 overflow-y-auto rounded-xl border border-neutral-700/50 divide-y divide-neutral-700/40">
                {disponibles.map((emp) => (
                  <label
                    key={emp.id}
                    className="flex items-center gap-3 px-3 py-2.5 text-sm cursor-pointer hover:bg-white/[0.03]"
                  >
                    <input
                      type="checkbox"
                      checked={seleccionados.includes(emp.id)}
                      onChange={() => toggle(emp.id)}
                      className="accent-emerald-500"
                    />
                    <span className="text-neutral-200">{emp.nombre}</span>
                  </label>
                ))}
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                {seleccionados.length} de {disponibles.length} seleccionado{disponibles.length !== 1 ? 's' : ''}
              </p>
            </div>

            <div>
              <label className="label" htmlFor="copiar-turno-fecha">Fecha del turno</label>
              <div className="relative">
                <CalendarDays className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" size={16} />
                <input
                  id="copiar-turno-fecha"
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="input input-icon"
                  required
                />
              </div>
              <p className="text-[11px] text-neutral-500 mt-1">
                Se copia el mismo evento, área y horario a cada técnico; el sueldo se calcula con la tarifa de cada uno.
              </p>
            </div>
          </>
        )}

        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="flex gap-2 justify-end pt-1">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={copiando}>
            Cancelar
          </button>
          <button type="submit" className="btn-success" disabled={copiando || seleccionados.length === 0}>
            <UserCheck size={15} />
            {copiando
              ? 'Copiando...'
              : `Copiar a ${seleccionados.length} técnico${seleccionados.length !== 1 ? 's' : ''}`}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CopiarTurnoModal;
