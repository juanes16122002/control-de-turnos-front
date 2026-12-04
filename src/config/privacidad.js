// Datos del aviso de privacidad (página /privacidad y aviso del kiosco).
//
// IMPORTANTE: los valores entre [corchetes] son datos de la empresa que el software no conoce.
// Complétalos (idealmente revisados por un abogado) antes de publicar. Mientras alguno de los
// obligatorios siga pendiente, la página /privacidad muestra un aviso de "borrador".
const PRIVACIDAD = {
  // OBLIGATORIO. Quién es responsable de los datos (la empresa o persona que contrata a los técnicos)
  responsable: 'Basel Venue SpA',
  // OPCIONAL. Déjalos en '' para no mostrarlos.
  rut: '77.886.923-3',
  domicilio: 'Av. Independencia N°565, Local CE01, Mall Barrio Independencia, comuna de Independencia, Santiago',
  // OBLIGATORIO. Dónde escribir para pedir acceso, corrección o eliminación de datos
  contacto: '[correo o teléfono de contacto para temas de privacidad]',
  // OBLIGATORIO. Cuánto tiempo se guardan las asistencias (incluida la ubicación) y los turnos
  conservacion: 'Mientras prestes servicios y luego el plazo que exige la ley tributaria para respaldar los pagos',
  // Fecha de la última actualización del aviso (AAAA-MM-DD)
  actualizado: '2026-12-04',
};

const pendiente = (v) => typeof v !== 'string' || !v.trim() || v.trim().startsWith('[');

export const privacidadPendiente = ['responsable', 'contacto', 'conservacion'].some((k) => pendiente(PRIVACIDAD[k]))
  || ['rut', 'domicilio'].some((k) => PRIVACIDAD[k]?.trim().startsWith('['));

export default PRIVACIDAD;
