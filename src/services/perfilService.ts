import type { Cliente } from '../interfaces/cliente';
import { API_URL } from '../config';
import { errorRespuesta, fetchAutenticado, getAuthHeaders } from './httpCliente';

export async function obtenerPerfil(): Promise<Cliente> {
  const response = await fetchAutenticado(`${API_URL}/auth/perfil`, { headers: getAuthHeaders() });
  if (!response.ok) throw await errorRespuesta(response, 'No se pudieron cargar tus datos');
  const body: { data: Cliente } = await response.json();
  return body.data;
}

export async function actualizarDomicilio(domicilio: string): Promise<Cliente> {
  const response = await fetchAutenticado(`${API_URL}/auth/perfil`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ domicilio }),
  });
  if (!response.ok) throw await errorRespuesta(response, 'No se pudo guardar el domicilio');
  const body: { data: Cliente } = await response.json();
  return body.data;
}
