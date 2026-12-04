// Cuenta con la que se inició sesión, leída del token de acceso (solo para mostrarla:
// el servidor verifica el token en cada petición).
export function adminActual() {
  const token = localStorage.getItem('authToken');
  if (!token) return null;
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64).split('').map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')
    );
    const p = JSON.parse(json);
    return p.sub ? { id: Number(p.sub), usuario: p.usuario, nombre: p.nombre || p.usuario } : null;
  } catch (e) {
    return null;
  }
}
