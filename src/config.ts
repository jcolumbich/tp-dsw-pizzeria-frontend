
const configurada = import.meta.env.VITE_API_URL?.trim();

if (!configurada && import.meta.env.PROD) {
  throw new Error('Falta VITE_API_URL para conectar el frontend con el backend.');
}

export const API_URL = (configurada || '/api').replace(/\/+$/, '');