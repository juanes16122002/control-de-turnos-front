import React from 'react';
import { ShieldCheck, TriangleAlert } from 'lucide-react';
import BrandLogo from './BrandLogo';
import PRIVACIDAD, { privacidadPendiente } from '../config/privacidad';
import { formatearFechaISO } from '../helpers/asistencia';

const Seccion = ({ titulo, children }) => (
  <section className="space-y-2">
    <h2 className="text-base font-semibold text-white">{titulo}</h2>
    <div className="text-sm text-neutral-300 space-y-2 leading-relaxed">{children}</div>
  </section>
);

// Aviso de privacidad para los técnicos que marcan asistencia (página pública)
const PoliticaPrivacidad = () => (
  <div className="min-h-screen w-full bg-canvas px-4 py-10">
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <BrandLogo size="lg" />
        <h1 className="font-display text-2xl font-normal tracking-wide text-white flex items-center gap-2">
          <ShieldCheck size={22} /> Aviso de privacidad
        </h1>
        <p className="text-xs text-neutral-500">
          Control de asistencia y turnos · Actualizado el {formatearFechaISO(PRIVACIDAD.actualizado)}
        </p>
      </div>

      {privacidadPendiente && (
        <div className="flex items-start gap-2 text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-xl px-4 py-3" role="note">
          <TriangleAlert size={18} className="shrink-0 mt-0.5" />
          <span>Borrador: faltan datos de la empresa (los que aparecen entre corchetes).</span>
        </div>
      )}

      <div className="card p-5 sm:p-6 space-y-6">
        <Seccion titulo="1. Quién es responsable de tus datos">
          <p>
            {PRIVACIDAD.responsable}
            {PRIVACIDAD.rut?.trim() && <>, RUT {PRIVACIDAD.rut.trim()}</>}
            {PRIVACIDAD.domicilio?.trim() && <>, con domicilio en {PRIVACIDAD.domicilio.trim()}</>}, es responsable
            de los datos personales que se registran en este sistema de control de asistencia y turnos.
          </p>
        </Seccion>

        <Seccion titulo="2. Qué datos registramos">
          <ul className="list-disc pl-5 space-y-1">
            <li><b>Identificación:</b> tu nombre y un PIN personal de 4 dígitos. El PIN se guarda cifrado: nadie, ni el administrador, puede verlo.</li>
            <li><b>Asistencia:</b> la fecha y hora de cada entrada y salida que marcas, y el evento al que corresponde.</li>
            <li><b>Ubicación:</b> si el local tiene activada la verificación de ubicación, las coordenadas de tu celular <b>solo en el momento de marcar</b>, su precisión y la distancia al local.</li>
            <li><b>Turnos y pagos:</b> los turnos trabajados, las horas, tu tarifa y el monto calculado.</li>
            <li><b>Correcciones:</b> si el administrador corrige o anula una marca, queda registrado quién, cuándo, por qué y los valores anteriores.</li>
          </ul>
          <p>No registramos datos biométricos (huella o rostro) ni seguimos tu ubicación fuera del momento de marcar.</p>
        </Seccion>

        <Seccion titulo="3. Para qué los usamos">
          <ul className="list-disc pl-5 space-y-1">
            <li>Llevar el registro de tu asistencia y de las horas trabajadas.</li>
            <li>Calcular y pagar los turnos.</li>
            <li>Verificar que la marca se hace en el local, para evitar marcas a distancia.</li>
          </ul>
          <p>No usamos tus datos para otros fines, no los vendemos ni los usamos para publicidad.</p>
        </Seccion>

        <Seccion titulo="4. Quién puede verlos">
          <p>
            Solo las personas de la administración, cada una con su propia cuenta; los cambios a tus registros quedan a nombre de quien los hizo. Los datos se alojan en proveedores tecnológicos que
            los guardan por cuenta del responsable: Vercel (aplicación web), Render (servidor), Supabase (base de
            datos) y GitHub (copias de seguridad diarias, cifradas, que se conservan 30 días). Estos servicios
            están <b>fuera de Chile</b>, principalmente en Estados Unidos.
          </p>
        </Seccion>

        <Seccion titulo="5. Cuánto tiempo los guardamos">
          <p>{PRIVACIDAD.conservacion}.</p>
        </Seccion>

        <Seccion titulo="6. Tus derechos">
          <p>
            Puedes pedir en cualquier momento <b>acceso</b> a tus datos, su <b>corrección</b> si están equivocados,
            su <b>eliminación</b> cuando ya no sean necesarios, u <b>oponerte</b> a un uso determinado, conforme a la
            Ley N° 19.628 sobre protección de la vida privada. Escríbenos a{' '}
            {PRIVACIDAD.contacto.includes('@')
              ? <a href={`mailto:${PRIVACIDAD.contacto}`} className="text-white underline underline-offset-2">{PRIVACIDAD.contacto}</a>
              : PRIVACIDAD.contacto}.
          </p>
          <p>
            Las marcas de asistencia no se borran: si hay un error, se corrigen o anulan dejando constancia,
            para que tú y la empresa tengan un registro fiel de lo ocurrido.
          </p>
        </Seccion>

        <Seccion titulo="7. Seguridad">
          <p>
            La conexión va cifrada (HTTPS), el PIN se guarda cifrado y se bloquea tras varios intentos fallidos, y
            el acceso de administración está protegido con contraseña.
          </p>
        </Seccion>
      </div>

      <p className="text-center text-xs text-neutral-500">
        <a href="/asistencia" className="hover:text-white underline underline-offset-2">Volver al registro de asistencia</a>
      </p>
    </div>
  </div>
);

export default PoliticaPrivacidad;
