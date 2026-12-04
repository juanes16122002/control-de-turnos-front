import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Fingerprint, UserRound, ArrowLeft, ArrowRight, Delete, LogIn, LogOut, CircleCheck, CircleAlert, RefreshCw, MapPin, LoaderCircle,
  CalendarDays, ShieldCheck, ListChecks, Receipt,
} from 'lucide-react';
import kioscoApi from '../../kioscoApi';
import BrandLogo from '../BrandLogo';
import MisMarcas, { mesActualChile } from './MisMarcas';
import {
  formatearDuracion, formatearHoraCorta, mensajeError, obtenerUbicacion, formatearDistancia,
} from '../../helpers/asistencia';

// El PIN siempre tiene exactamente 4 dígitos
const PIN_LARGO = 4;
const SEGUNDOS_RESULTADO = 6;
const SEGUNDOS_INACTIVIDAD = 30;
// En "Mis marcas" se lee más: más margen antes de volver al inicio (kiosco compartido)
const SEGUNDOS_INACTIVIDAD_MIS_MARCAS = 90;
const REFRESCO_CONFIG_MS = 5 * 60 * 1000;
const NOMBRE_MIN = 2;
// Una ubicación más antigua que esto se vuelve a pedir antes de marcar
const MAX_EDAD_UBICACION_MS = 60 * 1000;
const GEO_INICIAL = { estado: 'inactivo', pos: null, mensaje: '' };

const Reloj = () => {
  const [ahora, setAhora] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="text-center">
      <p className="font-display text-5xl sm:text-6xl md:text-7xl font-light text-white tabular-nums tracking-[0.06em]">
        {ahora.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
      </p>
      <p className="text-neutral-400 mt-1 first-letter:uppercase">
        {ahora.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
    </div>
  );
};

// Aviso breve de privacidad: qué se registra al marcar, con enlace al aviso completo
const AvisoPrivacidad = ({ geocercaActiva }) => (
  <p className="flex items-start justify-center gap-1.5 text-xs text-neutral-500 text-center max-w-md mx-auto">
    <ShieldCheck size={13} className="shrink-0 mt-0.5" />
    <span>
      Al marcar se registra tu nombre y la hora de entrada o salida
      {geocercaActiva && <>, y la ubicación de tu celular <b className="font-medium text-neutral-400">solo en ese momento</b>, para verificar que estás en el local</>}.{' '}
      <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
        Aviso de privacidad
      </a>
    </span>
  </p>
);

const TECLAS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'limpiar', '0', 'borrar'];

const KioscoAsistencia = () => {
  const [errorCarga, setErrorCarga] = useState('');
  // Nombre que escribe el técnico (no hay lista pública de técnicos)
  const [nombre, setNombre] = useState('');

  // { nombre: lo escrito } y, cuando el servidor lo identifica, nombreReal
  const [seleccionado, setSeleccionado] = useState(null);
  const [pin, setPin] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [resultado, setResultado] = useState(null);
  // Eventos entre los que el técnico debe elegir para la marca `tipo` (null = no aplica)
  const [eventosElegir, setEventosElegir] = useState(null);
  const [tipoElegir, setTipoElegir] = useState('entrada');
  const [cuentaAtras, setCuentaAtras] = useState(SEGUNDOS_RESULTADO);
  const [geocercaActiva, setGeocercaActiva] = useState(false);
  const [geo, setGeo] = useState(GEO_INICIAL);
  // "Mis marcas": null = pantalla cerrada; si no, { mes, datos, cargando, error, descargando }
  const [misMarcas, setMisMarcas] = useState(null);
  // El servidor tarda en responder (p. ej. despertando en el plan gratuito)
  const [servidorLento, setServidorLento] = useState(false);

  const ultimaActividad = useRef(Date.now());
  const registrarActividad = () => { ultimaActividad.current = Date.now(); };

  const cargarConfig = useCallback(async () => {
    try {
      setErrorCarga('');
      const res = await kioscoApi.get('/kiosco/config');
      setGeocercaActiva(!!res.data.geocerca_activa);
    } catch (err) {
      setErrorCarga('No se pudo conectar con el servidor. Reintentando…');
    }
  }, []);

  useEffect(() => {
    cargarConfig();
    const t = setInterval(cargarConfig, REFRESCO_CONFIG_MS);
    return () => clearInterval(t);
  }, [cargarConfig]);

  // Reintento rápido si falló la conexión
  useEffect(() => {
    if (!errorCarga) return undefined;
    const t = setTimeout(cargarConfig, 10000);
    return () => clearTimeout(t);
  }, [errorCarga, cargarConfig]);

  const reiniciar = useCallback(() => {
    setSeleccionado(null);
    setPin('');
    setError('');
    setResultado(null);
    setEventosElegir(null);
    setMisMarcas(null);
    setNombre('');
    setGeo(GEO_INICIAL);
  }, []);

  const solicitarUbicacion = useCallback(async () => {
    setGeo((g) => ({ ...g, estado: 'buscando', mensaje: '' }));
    try {
      const pos = await obtenerUbicacion();
      setGeo({ estado: 'lista', pos, mensaje: '' });
      return pos;
    } catch (err) {
      setGeo({ estado: 'error', pos: null, mensaje: err.message });
      throw err;
    }
  }, []);

  // Pide la ubicación apenas se elige a la persona: estará lista al terminar de escribir el PIN
  useEffect(() => {
    if (seleccionado && geocercaActiva && !resultado) solicitarUbicacion().catch(() => {});
  }, [seleccionado, geocercaActiva, resultado, solicitarUbicacion]);

  // Volver al inicio si alguien deja el PIN a medio escribir
  useEffect(() => {
    if (!seleccionado || resultado) return undefined;
    const limite = (misMarcas ? SEGUNDOS_INACTIVIDAD_MIS_MARCAS : SEGUNDOS_INACTIVIDAD) * 1000;
    const t = setInterval(() => {
      if (Date.now() - ultimaActividad.current > limite) reiniciar();
    }, 1000);
    return () => clearInterval(t);
  }, [seleccionado, resultado, misMarcas, reiniciar]);

  // Cuenta regresiva de la pantalla de resultado
  useEffect(() => {
    if (!resultado) return undefined;
    setCuentaAtras(SEGUNDOS_RESULTADO);
    const t = setInterval(() => {
      setCuentaAtras((s) => {
        if (s <= 1) { clearInterval(t); reiniciar(); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [resultado, reiniciar]);

  const pulsarTecla = useCallback((tecla) => {
    registrarActividad();
    setError('');
    if (tecla === 'borrar') setPin((p) => p.slice(0, -1));
    else if (tecla === 'limpiar') setPin('');
    else setPin((p) => (p.length < PIN_LARGO ? p + tecla : p));
  }, []);

  // eventoId: el evento elegido cuando el servidor pidió elegir
  const marcar = useCallback(async (tipo, eventoId) => {
    if (!seleccionado || pin.length !== PIN_LARGO || enviando) return;
    registrarActividad();
    try {
      setEnviando(true);
      setError('');
      let ubicacion;
      if (geocercaActiva) {
        let pos = geo.pos;
        if (!pos || Date.now() - pos.obtenida_en > MAX_EDAD_UBICACION_MS) {
          try {
            pos = await solicitarUbicacion();
          } catch (e) {
            setError(e.message);
            return;
          }
        }
        ubicacion = { lat: pos.lat, lng: pos.lng, precision_m: pos.precision_m };
      }
      const aviso = setTimeout(() => setServidorLento(true), 4000);
      const res = await kioscoApi.post('/kiosco/marcar', {
        nombre: seleccionado.nombre, pin, tipo, ubicacion, evento_id: eventoId,
      }).finally(() => { clearTimeout(aviso); setServidorLento(false); });
      if (res.data.requiere_evento) {
        setSeleccionado((s) => ({ ...s, nombreReal: res.data.empleado?.nombre }));
        setTipoElegir(tipo);
        setEventosElegir(res.data.eventos);
        return;
      }
      setEventosElegir(null);
      setResultado(res.data);
    } catch (err) {
      setEventosElegir(null);
      setError(mensajeError(err, err.code === 'ECONNABORTED' || !err.response
        ? 'Sin conexión con el servidor. Intenta de nuevo.'
        : 'No se pudo registrar la marca.'));
      setPin('');
    } finally {
      setEnviando(false);
    }
  }, [seleccionado, pin, enviando, geocercaActiva, geo.pos, solicitarUbicacion]);

  // Mis marcas del mes `mes`, con el nombre y PIN ya escritos
  const verMisMarcas = useCallback(async (mes = mesActualChile()) => {
    if (!seleccionado || pin.length !== PIN_LARGO) return;
    registrarActividad();
    setError('');
    setMisMarcas((m) => ({ datos: m?.datos, mes, cargando: true, error: '' }));
    try {
      const res = await kioscoApi.post('/kiosco/mis-marcas', { nombre: seleccionado.nombre, pin, mes });
      registrarActividad();
      setMisMarcas({ mes, datos: res.data, cargando: false, error: '' });
    } catch (err) {
      const msg = mensajeError(err, !err.response ? 'Sin conexión con el servidor. Intenta de nuevo.' : 'No se pudieron cargar tus marcas.');
      // Nombre o PIN incorrectos (o bloqueo): de vuelta al PIN, como al marcar
      if ([401, 429].includes(err.response?.status)) {
        setMisMarcas(null);
        setError(msg);
        setPin('');
      } else {
        setMisMarcas((m) => ({ ...m, cargando: false, error: msg }));
      }
    }
  }, [seleccionado, pin]);

  const descargarMisMarcas = useCallback(async () => {
    if (!misMarcas) return;
    registrarActividad();
    setMisMarcas((m) => ({ ...m, descargando: true, error: '' }));
    try {
      const res = await kioscoApi.post('/kiosco/mis-marcas/pdf',
        { nombre: seleccionado.nombre, pin, mes: misMarcas.mes }, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mis_marcas_${misMarcas.mes}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setMisMarcas((m) => ({ ...m, descargando: false }));
    } catch (err) {
      // Con responseType blob, el error del servidor también llega como Blob
      let msg = 'No se pudo descargar el PDF.';
      try { msg = JSON.parse(await err.response.data.text()).error || msg; } catch (e) { /* sin detalle */ }
      setMisMarcas((m) => ({ ...m, descargando: false, error: msg }));
    }
  }, [misMarcas, seleccionado, pin]);

  // Teclado físico: dígitos, Backspace, Escape
  useEffect(() => {
    if (!seleccionado || resultado) return undefined;
    const onKey = (e) => {
      if (misMarcas) {
        if (e.key === 'Escape') { registrarActividad(); setMisMarcas(null); }
        return;
      }
      if (eventosElegir) {
        if (e.key === 'Escape') { registrarActividad(); setEventosElegir(null); }
        return;
      }
      if (/^\d$/.test(e.key)) pulsarTecla(e.key);
      else if (e.key === 'Backspace') pulsarTecla('borrar');
      else if (e.key === 'Escape') reiniciar();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [seleccionado, resultado, eventosElegir, misMarcas, pulsarTecla, reiniciar]);

  const continuar = (e) => {
    e.preventDefault();
    const limpio = nombre.trim().replace(/\s+/g, ' ');
    if (limpio.length < NOMBRE_MIN) return;
    registrarActividad();
    setSeleccionado({ nombre: limpio });
  };

  // ---------------- Render ----------------

  const contenedor = (children) => (
    <div className="min-h-screen w-full flex flex-col items-center px-4 py-10 relative overflow-hidden bg-canvas">
      <div className="absolute inset-0 bg-glow pointer-events-none" />
      <div className="relative w-full max-w-3xl flex flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-4">
          <BrandLogo size="lg" />
          <h1 className="eyebrow flex items-center gap-2">
            <Fingerprint size={12} /> Registro de asistencia
          </h1>
        </div>
        <Reloj />
        {children}
      </div>
    </div>
  );

  // Paso 3: resultado
  if (resultado) {
    const esEntrada = resultado.tipo === 'entrada';
    const a = resultado.asistencia;
    return contenedor(
      <div className="card w-full max-w-md p-8 text-center animate-scale-in" role="status" aria-live="polite">
        <CircleCheck className={`w-20 h-20 mx-auto mb-4 ${esEntrada ? 'text-emerald-400' : 'text-amber-400'}`} />
        <p className="font-display text-2xl font-normal tracking-wide text-white">
          {esEntrada ? '¡Bienvenido/a' : '¡Hasta pronto'}, {resultado.empleado.nombre.split(' ')[0]}!
        </p>
        <p className="text-neutral-300 mt-3 text-lg">
          {esEntrada ? 'Entrada' : 'Salida'} registrada a las{' '}
          <span className="font-semibold text-white">
            {formatearHoraCorta(esEntrada ? a.entrada : a.salida)}
          </span>
        </p>
        {a.evento_nombre && (
          <p className="text-neutral-400 mt-2">
            Evento: <span className="font-semibold text-white">{a.evento_nombre}</span>
          </p>
        )}
        {!esEntrada && (
          <p className="text-neutral-400 mt-2">
            Tiempo trabajado: <span className="font-semibold text-white">{formatearDuracion(a.horas)}</span>
            <span className="block text-xs mt-1">Entrada a las {formatearHoraCorta(a.entrada)}</span>
          </p>
        )}
        {(esEntrada ? a.codigo_entrada : a.codigo_salida) && (
          <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900/50 px-4 py-2.5">
            <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-400">
              <Receipt size={13} /> Comprobante N.º {a.id}
            </p>
            <p className="font-mono text-lg text-white tracking-widest">{esEntrada ? a.codigo_entrada : a.codigo_salida}</p>
            <p className="text-[11px] text-neutral-500">Puedes verlo después en «Mis marcas»</p>
          </div>
        )}
        {(() => {
          const u = esEntrada ? a.ubicacion_entrada : a.ubicacion_salida;
          return u?.distancia_m != null && (
            <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500 mt-4">
              <MapPin size={13} /> Ubicación verificada · a {formatearDistancia(u.distancia_m)} del local
            </p>
          );
        })()}
        <button onClick={reiniciar} className="btn-secondary mt-6 w-full py-3">
          Listo ({cuentaAtras})
        </button>
      </div>
    );
  }

  // Mis marcas: el técnico revisa sus registros del mes
  if (seleccionado && misMarcas) {
    return contenedor(
      <MisMarcas
        nombre={seleccionado.nombre}
        datos={misMarcas.datos}
        mes={misMarcas.mes}
        cargando={misMarcas.cargando}
        error={misMarcas.error}
        descargando={misMarcas.descargando}
        onMes={(mes) => verMisMarcas(mes)}
        onDescargar={descargarMisMarcas}
        onVolver={() => { registrarActividad(); setMisMarcas(null); }}
      />
    );
  }

  // Paso 2b: el técnico tiene varios eventos ese día y elige a cuál corresponde la marca
  if (seleccionado && eventosElegir) {
    const esEntrada = tipoElegir === 'entrada';
    return contenedor(
      <div className="card w-full max-w-md p-6 animate-slide-up">
        <button
          onClick={() => { registrarActividad(); setEventosElegir(null); }}
          disabled={enviando}
          className="btn-ghost btn-sm -ml-2 mb-3"
        >
          <ArrowLeft size={16} /> Volver
        </button>
        <p className="text-center text-neutral-400 text-sm">{seleccionado.nombreReal || seleccionado.nombre}</p>
        <p className="text-center font-display text-2xl font-normal tracking-wide text-white mb-1">
          {esEntrada ? '¿A qué evento entras?' : '¿De qué evento sales?'}
        </p>
        <p className="text-center text-sm text-neutral-400 mb-5">
          {esEntrada
            ? `Hoy estás asignado/a a ${eventosElegir.length} eventos. La salida se registrará en el mismo.`
            : `Tu entrada no tiene evento y ese día estás asignado/a a ${eventosElegir.length}. Elige en cuál trabajaste.`}
        </p>

        {error && (
          <div className="flex items-start gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4 animate-slide-down" role="alert">
            <CircleAlert size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-3">
          {eventosElegir.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => marcar(tipoElegir, ev.id)}
              disabled={enviando || ev.completado}
              aria-disabled={ev.completado}
              className="card-hover px-4 py-4 text-left active:scale-[0.98] transition-transform disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100"
            >
              <span className="flex items-center gap-2 text-white font-medium text-base">
                {ev.completado
                  ? <CircleCheck size={18} className="shrink-0 text-neutral-500" />
                  : <CalendarDays size={18} className="shrink-0 text-emerald-400" />}
                {ev.nombre}
              </span>
              {ev.empresa_nombre && (
                <span className="block text-sm text-neutral-400 mt-1 ml-[26px]">{ev.empresa_nombre}</span>
              )}
              {ev.completado && (
                <span className="block text-xs text-neutral-500 mt-1 ml-[26px]">Ya marcaste entrada y salida</span>
              )}
            </button>
          ))}
        </div>
        {enviando && (
          <p className="text-center text-xs text-neutral-500 mt-3" role="status">
            {servidorLento ? 'El servidor se está iniciando, puede tardar hasta un minuto…' : 'Registrando…'}
          </p>
        )}
      </div>
    );
  }

  // Paso 2: PIN
  if (seleccionado) {
    const puedeMarcar = pin.length === PIN_LARGO && !enviando;
    return contenedor(
      <div className="card w-full max-w-md p-6 animate-slide-up">
        <button
          onClick={() => { const n = seleccionado.nombre; reiniciar(); setNombre(n); registrarActividad(); }}
          className="btn-ghost btn-sm -ml-2 mb-3"
        >
          <ArrowLeft size={16} /> Cambiar nombre
        </button>
        <p className="text-center text-neutral-400 text-sm">Hola,</p>
        <p className={`text-center font-display text-2xl font-normal tracking-wide text-white ${geocercaActiva ? 'mb-2' : 'mb-5'}`}>{seleccionado.nombre}</p>

        {geocercaActiva && (
          <div className="flex justify-center mb-5 min-h-[1.5rem]" aria-live="polite">
            {geo.estado === 'buscando' && (
              <span className="flex items-center gap-1.5 text-xs text-neutral-400">
                <LoaderCircle size={13} className="animate-spin" /> Verificando tu ubicación…
              </span>
            )}
            {geo.estado === 'lista' && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-300/90">
                <MapPin size={13} /> Ubicación lista (±{geo.pos.precision_m} m)
              </span>
            )}
            {geo.estado === 'error' && (
              <span className="flex flex-col items-center gap-1.5 text-xs text-amber-300 text-center max-w-xs">
                <span className="flex items-start gap-1.5"><MapPin size={13} className="shrink-0 mt-0.5" /> {geo.mensaje}</span>
                <button type="button" className="btn-ghost btn-xs" onClick={() => { registrarActividad(); solicitarUbicacion().catch(() => {}); }}>
                  <RefreshCw size={12} /> Reintentar
                </button>
              </span>
            )}
          </div>
        )}

        {geocercaActiva && (
          <div className="mb-4 -mt-2">
            <AvisoPrivacidad geocercaActiva />
          </div>
        )}

        <p className="label text-center">Ingresa tu PIN</p>
        <div className="flex justify-center gap-3 mb-4" aria-label={`PIN: ${pin.length} dígitos ingresados`}>
          {Array.from({ length: PIN_LARGO }).map((_, i) => (
            <span
              key={i}
              className={`w-4 h-4 rounded-full border transition-all ${
                i < pin.length ? 'bg-white border-white scale-110' : 'border-neutral-600'
              }`}
            />
          ))}
        </div>

        {error && (
          <div className="flex items-start gap-2 text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4 animate-slide-down" role="alert">
            <CircleAlert size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mb-5">
          {TECLAS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => pulsarTecla(t)}
              disabled={enviando}
              aria-label={t === 'borrar' ? 'Borrar último dígito' : t === 'limpiar' ? 'Limpiar PIN' : t}
              className={`h-16 rounded-2xl text-2xl font-semibold transition-all active:scale-95 disabled:opacity-40 ${
                t.length > 1
                  ? 'bg-neutral-800/40 text-neutral-400 text-sm hover:bg-neutral-800'
                  : 'bg-neutral-800 text-white hover:bg-neutral-700 border border-neutral-700/50'
              }`}
            >
              {t === 'borrar' ? <Delete className="mx-auto" /> : t === 'limpiar' ? 'Limpiar' : t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => marcar('entrada')} disabled={!puedeMarcar} className="btn-success py-4 text-base">
            <LogIn size={20} /> Entrada
          </button>
          <button
            onClick={() => marcar('salida')}
            disabled={!puedeMarcar}
            className="btn py-4 text-base bg-amber-600 hover:bg-amber-500 text-white active:scale-[0.98] focus:ring-amber-500"
          >
            <LogOut size={20} /> Salida
          </button>
        </div>
        <button type="button" onClick={() => verMisMarcas()} disabled={!puedeMarcar} className="btn-ghost w-full py-3 mt-3 text-sm">
          <ListChecks size={18} /> Ver mis marcas
        </button>
        {enviando && (
          <p className="text-center text-xs text-neutral-500 mt-3" role="status">
            {servidorLento ? 'El servidor se está iniciando, puede tardar hasta un minuto…' : 'Registrando…'}
          </p>
        )}
      </div>
    );
  }

  // Paso 1: el técnico escribe su nombre (no se muestra la lista de técnicos)
  return contenedor(
    <div className="w-full animate-fade-in">
      {errorCarga && (
        <div className="flex items-center justify-center gap-2 text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3 mb-4 max-w-md mx-auto">
          <RefreshCw size={16} className="animate-spin" /> {errorCarga}
        </div>
      )}
      <form onSubmit={continuar} className="card w-full max-w-md mx-auto p-6">
        <label htmlFor="kiosco-nombre" className="label">Escribe tu nombre y apellido</label>
        <div className="relative mb-4">
          <UserRound className="w-5 h-5 text-neutral-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="kiosco-nombre"
            type="text"
            value={nombre}
            onChange={(e) => { registrarActividad(); setNombre(e.target.value); }}
            placeholder="Ej.: Juan Pérez"
            className="input pl-11 py-3 text-base"
            // Kiosco compartido: que el navegador no recuerde ni sugiera nombres
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            maxLength={120}
            autoFocus
          />
        </div>
        <button type="submit" disabled={nombre.trim().length < NOMBRE_MIN} className="btn-primary w-full py-3 text-base">
          Continuar <ArrowRight size={18} />
        </button>
        <p className="text-xs text-neutral-500 text-center mt-3">
          Escríbelo como lo registró el administrador. No importan las mayúsculas ni las tildes.
        </p>
      </form>
      <div className="mt-6">
        <AvisoPrivacidad geocercaActiva={geocercaActiva} />
      </div>
    </div>
  );
};

export default KioscoAsistencia;
