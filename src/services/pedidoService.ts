import type { FiltrosPedido, Pagina } from '../interfaces/listado.ts';
import { obtenerPagina } from './listadoService';
import type { NuevoPedido, Pedido } from '../interfaces/pedido';
import { fetchAutenticado, getAuthHeaders, errorRespuesta } from './httpCliente.ts';
import { API_URL } from '../config';
interface ApiResponse<T> {
  message?: string;
  data: T;
}
export async function getPedidos(filtros: FiltrosPedido = {}, signal?: AbortSignal): Promise<Pagina<Pedido>> {
  return obtenerPagina<Pedido>('pedidos', filtros, signal);
}
export async function getPedidoById(id: number): Promise<Pedido> {
  const response = await fetchAutenticado(`${API_URL}/pedidos/${id}`, {
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) {
    throw await errorRespuesta(response, `Error al obtener el pedido ${id}: ${response.status}`);
  }
  const body: ApiResponse<Pedido> = await response.json();
  return body.data;
}
export async function crearPedido(nuevo: NuevoPedido): Promise<Pedido> {
  const response = await fetchAutenticado(`${API_URL}/pedidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(nuevo),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw Object.assign(new Error(body?.message || 'No se pudo registrar el pedido'), { status: response.status, cambios: body?.cambios });
  }
  const body: ApiResponse<Pedido> = await response.json();
  return body.data;
}
export async function actualizarEstadoPedido(id: number, estado: string): Promise<Pedido> {
  const response = await fetchAutenticado(`${API_URL}/pedidos/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ estado }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || `Error al actualizar el estado del pedido ${id}: ${response.status}`);
  }
  const body: ApiResponse<Pedido> = await response.json();
  return body.data;
}
export async function cancelarMiPedido(id: number): Promise<Pedido> {
  const response = await fetchAutenticado(`${API_URL}/pedidos/${id}/cancelar`, {
    method: 'POST',
    headers: { ...getAuthHeaders() },
  });
  if (!response.ok) throw await errorRespuesta(response, 'No se pudo cancelar el pedido');
  const body: ApiResponse<Pedido> = await response.json();
  return body.data;
}
export async function asignarEnvio(id: number, repartidorId: number, costo: number): Promise<Pedido> {
  const response = await fetchAutenticado(`${API_URL}/pedidos/${id}/asignar-envio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ repartidorId, costo }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || `Error al asignar el envío al pedido ${id}`);
  }
  const body: ApiResponse<Pedido> = await response.json();
  return body.data;
}

export async function obtenerTarifaEnvio(): Promise<number> {
  const response = await fetchAutenticado(`${API_URL}/pedidos/tarifa-envio`, { headers: getAuthHeaders() });
  if (!response.ok) throw await errorRespuesta(response, 'No se pudo cargar el costo del envío');
  const body: ApiResponse<{ costo: number }> = await response.json();
  return body.data.costo;
}

export async function cambiarEnvio(envioId: number, repartidorId?: number): Promise<void> {
  const respuesta = await fetchAutenticado(`${API_URL}/envios/${envioId}`, {
    method: repartidorId === undefined ? 'DELETE' : 'PUT',
    headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
    body: repartidorId === undefined ? undefined : JSON.stringify({ repartidorId }),
  });
  if (!respuesta.ok) throw await errorRespuesta(respuesta, 'No se pudo modificar el envío');
}
