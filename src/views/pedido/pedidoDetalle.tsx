import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Pedido } from '../../interfaces/pedido';
import SelectorRepartidor from '../../components/SelectorRepartidor';
import {
  actualizarEstadoPedido,
  asignarEnvio,
  cambiarEnvio,
  getPedidoById,
} from '../../services/pedidoService';
import { asignarEnvioSchema } from '../../schemas/pedido.schema';
import {
  calcularTotalPedido,
  formatearPrecio,
  obtenerPropinaPedido,
  formatearPrecioHistorico,
  subtotalDetalle,
} from '../../utils/formato';
import PagoMercadoPago from '../../components/PagoMercadoPago';

export default function PedidoDetalle() {
  const { id } = useParams<{ id: string }>();
  const pedidoId = Number(id);

  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [repartidorId, setRepartidorId] = useState<number | ''>('');
  const [costo, setCosto] = useState('0');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    const cargar = async () => {
      setCargando(true);
      setError(null);
      setPedido(null);

      try {
        if (
          !Number.isSafeInteger(pedidoId) ||
          pedidoId <= 0
        ) {
          throw new Error(
            'El ID del pedido debe ser un entero positivo válido.',
          );
        }

        const datos = await getPedidoById(pedidoId);

        if (activo) {
          setPedido(datos);
          setRepartidorId('');
          setCosto(String(datos.costo_envio ?? datos.envio?.costo ?? 0));
        }
      } catch (err) {
        if (activo) {
          setError(
            err instanceof Error
              ? err.message
              : 'No se pudo cargar el pedido.',
          );
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    void cargar();

    return () => {
      activo = false;
    };
  }, [pedidoId]);

  const cambiarEstado = async (
    estado: 'En preparación' | 'Cancelado' | 'Entregado',
  ) => {
    if (!pedido || guardando) return;

    if (
      estado === 'Cancelado' &&
      !window.confirm(
        '¿Cancelar este pedido? Se repondrá su stock. ' +
        'Si tiene un pago, su devolución se gestiona por separado.',
      )
    ) {
      return;
    }

    if (
      estado === 'Entregado' &&
      !window.confirm(
        '¿Confirmás que este pedido ya fue entregado al cliente?',
      )
    ) {
      return;
    }

    try {
      setGuardando(true);
      setError(null);

      const actualizado = await actualizarEstadoPedido(
        pedido.id,
        estado,
      );

      setPedido(actualizado);
      setRepartidorId('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el pedido.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const guardarEnvio = async (
    e: FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    if (!pedido || guardando) return;

    setError(null);

    const resultado = asignarEnvioSchema.safeParse({
      repartidorId:
        repartidorId === '' ? undefined : repartidorId,
      costo:
        costo.trim() === '' ? undefined : Number(costo),
    });

    if (!resultado.success) {
      setError(
        resultado.error.issues[0]?.message ??
          'Revisá los datos del envío',
      );
      return;
    }

    try {
      setGuardando(true);

      const datos = resultado.data;

      const actualizado = await asignarEnvio(
        pedido.id,
        datos.repartidorId,
        datos.costo,
      );

      setPedido(actualizado);
      setRepartidorId('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo asignar el envío.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const modificarEnvio = async (nuevo?: number) => {
    if (guardando || !pedido?.envio || pedido.estado !== 'En camino') return;
    if (!window.confirm(nuevo === undefined
      ? '¿Desasignar el envío y volver a En preparación?'
      : '¿Cambiar el repartidor conservando el costo y la propina?')) return;
    setGuardando(true);
    setError(null);
    try {
      await cambiarEnvio(pedido.envio.id, nuevo);
      setRepartidorId('');
      try {
        setPedido(await getPedidoById(pedido.id));
      } catch {
        setPedido(null);
        setError('El cambio se guardó. Recargá la página para consultar el pedido.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el envío');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return <p>Cargando pedido...</p>;
  }

  if (!pedido) {
    return (
      <div className="error-message">
        {error ?? 'Pedido no encontrado.'}
      </div>
    );
  }

  return (
    <div className="ingredientes-container">
      <Link to="/pedidos" className="nav-link">
        ← Volver a Pedidos
      </Link>

      <h2>Pedido #{pedido.id}</h2>

      <PagoMercadoPago
        key={`${pedido.id}-${pedido.estado}`}
        pedidoId={pedido.id}
        onEstadoPedido={(estado) => setPedido(actual => actual && actual.estado !== estado ? { ...actual, estado } : actual)}
      />

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      {pedido.estado === 'Cancelado' && (
        <div className="error-message">
          Pedido dado de baja. Se conserva como registro histórico.
        </div>
      )}

      <div className="crear-ingrediente-form">
        <h3>Datos generales</h3>

        <p>
          <strong>Fecha:</strong>{' '}
          {new Date(pedido.dia).toLocaleString('es-AR')}
        </p>

        <p>
          <strong>Cliente:</strong>{' '}
          {pedido.cliente
            ? `${pedido.cliente.nombre} ${pedido.cliente.apellido}`
            : 'Sin cliente'}
        </p>

        <p>
          <strong>Entrega:</strong>{' '}
          {pedido.retiro
            ? 'Retiro en el local'
            : 'Envío a domicilio'}
        </p>

        {!pedido.retiro && (
          <p>
            <strong>Domicilio:</strong>{' '}
            {pedido.domicilio_entrega ?? 'Sin domicilio histórico. Verificá la dirección con el cliente.'}
          </p>
        )}

        <p>
          <strong>Estado:</strong> {pedido.estado}
        </p>

        <p>
          <strong>Pizzas:</strong>{' '}
          {formatearPrecio(pedido.total)}
        </p>

        {!pedido.retiro && (
          <p>
            <strong>Propina:</strong>{' '}
            {formatearPrecio(obtenerPropinaPedido(pedido))}
          </p>
        )}

        <p>
          <strong>
            {!pedido.retiro && pedido.costo_envio == null && !pedido.envio
              ? 'Total sin envío:'
              : 'Total:'}
          </strong>{' '}
          {formatearPrecio(calcularTotalPedido(pedido))}
        </p>

        {pedido.estado === 'Pendiente' && (
          <button
            type="button"
            className="btn-submit"
            disabled={guardando}
            onClick={() =>
              void cambiarEstado('En preparación')
            }
          >
            Pasar a preparación
          </button>
        )}

        {(
          (pedido.retiro &&
            pedido.estado === 'En preparación') ||
          (
            !pedido.retiro &&
            pedido.estado === 'En camino' &&
            pedido.envio &&
            pedido.repartidor
          )
        ) && (
          <button
            type="button"
            className="btn-submit"
            disabled={guardando}
            onClick={() => void cambiarEstado('Entregado')}
          >
            {guardando
              ? 'Guardando...'
              : 'Marcar como entregado'}
          </button>
        )}

        {pedido.estado !== 'Cancelado' &&
          pedido.estado !== 'Entregado' && (
            <button
              type="button"
              className="btn-submit btn-eliminar"
              disabled={guardando}
              onClick={() =>
                void cambiarEstado('Cancelado')
              }
            >
              Cancelar pedido
            </button>
          )}
      </div>

      {!pedido.retiro && (
        <div className="crear-ingrediente-form">
          <h3>Envío</h3>

          {pedido.estado === 'En camino' && pedido.envio && pedido.repartidor && (
            <details>
              <summary>Modificar envío</summary>
              <SelectorRepartidor valor={repartidorId} onChange={setRepartidorId}
                soloActivos deshabilitado={guardando} />
              <button type="button" className="btn btn--primario"
                disabled={guardando || !repartidorId || repartidorId === pedido.repartidor.id}
                onClick={() => { if (repartidorId) void modificarEnvio(repartidorId); }}>
                Cambiar repartidor
              </button>
              <button type="button" disabled={guardando} onClick={() => void modificarEnvio()}>
                Desasignar envío
              </button>
            </details>
          )}
          {pedido.envio && pedido.repartidor ? (
            <p>
              {pedido.repartidor.nombre}{' '}
              {pedido.repartidor.apellido}
              {' — Costo: '}
              {formatearPrecio(pedido.envio.costo)}
            </p>
          ) : pedido.estado === 'En preparación' ? (
            <form
              className="form"
              onSubmit={(e) => void guardarEnvio(e)}
              noValidate
            >
              <SelectorRepartidor valor={repartidorId} onChange={setRepartidorId} soloActivos deshabilitado={guardando} />

              <div className="form-group-small">
                <label htmlFor="costo-pedido">
                  Costo del envío
                </label>

                <input
                  id="costo-pedido"
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={costo}
                  readOnly={pedido.costo_envio != null}
                  onChange={(e) => setCosto(e.target.value)}
                  disabled={guardando}
                  required
                />
              </div>

              <div className="form-actions">
                <button
                  className="btn-submit"
                  type="submit"
                  disabled={
                    guardando || repartidorId === ''
                  }
                >
                  {guardando
                    ? 'Guardando...'
                    : 'Asignar envío'}
                </button>
              </div>


            </form>
          ) : (
            <p>
              {pedido.estado === 'Pendiente'
                ? 'Confirmá el pedido antes de asignar un envío.'
                : 'No hay envío asignado.'}
            </p>
          )}
        </div>
      )}

      <h3>Ítems del pedido</h3>

      <table className="ingredientes-table">
        <thead>
          <tr>
            <th>Pizza</th>
            <th>Cantidad</th>
            <th>Precio unitario</th>
            <th>Subtotal</th>
          </tr>
        </thead>

        <tbody>
          {pedido.detalles.map((detalle) => (
            <tr key={detalle.pizza.id}>
              <td>{detalle.nombre_pizza ?? (detalle.pizza.nombre + ' (nombre actual)')}</td>
              <td>{detalle.cantidad}</td>
              <td>
                {formatearPrecioHistorico(
                  detalle.precio_unitario,
                )}
              </td>
              <td>
                {formatearPrecioHistorico(
                  subtotalDetalle(detalle),
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}