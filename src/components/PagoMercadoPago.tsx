import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { obtenerEstadoPago, retomarPago, verificarPago } from '../services/pagoService';
import type { EstadoPago } from '../services/pagoService';

const etiquetas: Record<string, string> = {
  sin_pagar: 'Esperando el pago. El pedido todavía no está confirmado.',
  aprobado: 'Pago aprobado',
  pendiente: 'Mercado Pago está procesando el pago. El pedido todavía no está confirmado.',
  rechazado: 'Pago rechazado. El pedido no está confirmado.',
  revision: 'El pago requiere revisión del local. No vuelvas a pagarlo.',
  efectivo: 'Pago en efectivo al recibir el pedido',
  anterior: 'Pedido anterior: medio de pago no registrado',
};

export default function PagoMercadoPago({ pedidoId, onEstadoPedido }: {
  pedidoId: number;
  onEstadoPedido?: (estado: string) => void;
}) {
  const { search } = useLocation();
  const parametros = new URLSearchParams(search);
  const retorno = parametros.get('payment_id') ?? parametros.get('collection_id');
  const paymentId = retorno && /^\d{1,30}$/.test(retorno) ? retorno : null;
  const [pago, setPago] = useState<EstadoPago | null>(null);
  const [error, setError] = useState('');
  const [demorado, setDemorado] = useState(false);
  const [abriendo, setAbriendo] = useState(false);
  const callback = useRef(onEstadoPedido);
  useEffect(() => { callback.current = onEstadoPedido; }, [onEstadoPedido]);

  useEffect(() => {
    let activo = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let intentos = 0;
    let retornoConsultado = false;
    async function consultar() {
      let seguir = true;
      try {

        if (paymentId && !retornoConsultado) {
          try {
            await verificarPago(pedidoId, paymentId);
            retornoConsultado = true;
          } catch {
            // Si la verificación del retorno falla, se sigue con la consulta del estado.
          }
        }
        const data = await obtenerEstadoPago(pedidoId);
        if (!activo) return;
        setPago(data);
        setError('');
        callback.current?.(data.estadoPedido);
        seguir = data.estadoPedido === 'Esperando pago';
      } catch (err) {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No se pudo comprobar el pago.');
      }
      intentos += 1;
      if (activo && seguir && intentos < 30) timer = setTimeout(() => { void consultar(); }, 10_000);
      else if (activo && seguir) setDemorado(true);
    }
    void consultar();
    return () => { activo = false; if (timer) clearTimeout(timer); };
  }, [pedidoId, paymentId]);

  // Si se vuelve de Mercado Pago y el cobro todavía no figura, no se ofrece pagar otra vez.
  const puedePagar = !!pago?.puedePagar && !(paymentId && pago.estado === 'sin_pagar');

  async function pagar() {
    if (abriendo) return;
    try {
      setAbriendo(true);
      setError('');
      const { url } = await retomarPago(pedidoId);
      window.location.assign(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir Mercado Pago.');
      setAbriendo(false);
    }
  }

  return (
    <section className="panel" aria-label="Pago del pedido">
      <h2 className="titulo-seccion">Pago</h2>
      <p role="status">{pago?.estado === 'efectivo' ? (pago.retiro ? 'Pago en efectivo al retirar en el local' : etiquetas.efectivo) : pago ? etiquetas[pago.estado] ?? 'Estado de pago desconocido' : error ? 'No se pudo consultar el pago' : 'Comprobando el pago…'}</p>
      {pago?.estadoPedido === 'Cancelado' && <p>Pedido cancelado: no se preparará. Si hubo un cobro, el local debe revisarlo.</p>}
      {pago?.importe != null && <p>Importe: {pago.importe.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })}</p>}
      {error && <p role="alert">{error}</p>}
      {puedePagar && (
        <button type="button" className="btn btn--primario" onClick={() => void pagar()} disabled={abriendo}>
          {abriendo ? 'Abriendo Mercado Pago…' : 'Pagar con Mercado Pago'}
        </button>
      )}
      {demorado && !puedePagar && <p>La confirmación está demorada. Podés volver a Mis pedidos más tarde; no vuelvas a pagar.</p>}
    </section>
  );
}