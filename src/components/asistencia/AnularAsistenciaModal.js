import React, { useState } from 'react';
import { Ban, CircleAlert } from 'lucide-react';
import api from '../../api';
import Modal from './Modal';
import { formatearFechaISO, formatearHoraCorta, mensajeError } from '../../helpers/asistencia';

const MOTIVO_MIN = 3;

// Anula una asistencia (reemplaza al borrado): queda guardada, con el motivo, en el historial
const AnularAsistenciaModal = ({ asistencia, onClose, onAnulada }) => {
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (motivo.trim().length < MOTIVO_MIN) return setError('Escribe el motivo de la anulación');
    try {
      setGuardando(true);
      setError('');
      const res = await api.post(`/asistencias/${asistencia.id}/anular`, { motivo: motivo.trim() });
      onAnulada(res.data);
    } catch (err) {
      setError(mensajeError(err, 'No se pudo anular la asistencia'));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal titulo={`Anular asistencia · ${asistencia.empleado_nombre}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-sm text-neutral-300">
          {formatearFechaISO(asistencia.fecha)} · entrada {formatearHoraCorta(asistencia.entrada)}
          {asistencia.salida && <> · salida {formatearHoraCorta(asistencia.salida)}</>}
        </p>
        <p className="text-xs text-neutral-500">
          La asistencia no se borra: queda guardada como <b>anulada</b>, con tu motivo, y deja de contar en horas,
          reportes y exportaciones. Puedes verla filtrando por estado «Anuladas».
        </p>
        <div>
          <label className="label" htmlFor="anular-motivo">Motivo de la anulación</label>
          <textarea
            id="anular-motivo"
            className="input min-h-[72px]"
            maxLength={500}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ej: marca duplicada por error, el técnico no trabajó ese día"
            autoFocus
          />
        </div>
        {error && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
            <CircleAlert size={16} /> {error}
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
          <button type="submit" disabled={guardando} className="btn bg-red-600 hover:bg-red-500 text-white">
            <Ban size={16} /> {guardando ? 'Anulando…' : 'Anular'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AnularAsistenciaModal;
