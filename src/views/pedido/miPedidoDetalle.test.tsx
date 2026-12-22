import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MiPedidoDetalle from './miPedidoDetalle';
import { cancelarMiPedido, getPedidoById } from '../../services/pedidoService';
import type { Pedido } from '../../interfaces/pedido';

vi.mock('../../services/pedidoService', () => ({ cancelarMiPedido: vi.fn(), getPedidoById: vi.fn() }));
vi.mock('../../components/PagoMercadoPago', () => ({ default: () => null }));

const pedido: Pedido = {
  id: 5, dia: '2026-12-01T12:00:00.000Z', total: 1000, retiro: true,
  medio_pago: 'efectivo', estado: 'Pendiente', detalles: [],
};
const mostrar = () => render(
  <MemoryRouter initialEntries={['/mis-pedidos/5']}>
    <Routes><Route path="/mis-pedidos/:id" element={<MiPedidoDetalle />} /></Routes>
  </MemoryRouter>,
);

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(cleanup);

describe('cancelar mi pedido', () => {
  it('cancela un pedido pendiente en efectivo', async () => {
    vi.mocked(getPedidoById).mockResolvedValue(pedido);
    vi.mocked(cancelarMiPedido).mockResolvedValue({ ...pedido, estado: 'Cancelado' });
    mostrar();
    fireEvent.click(await screen.findByRole('button', { name: 'Cancelar pedido' }));
    expect(await screen.findByText('Pedido cancelado')).toBeInTheDocument();
    expect(cancelarMiPedido).toHaveBeenCalledWith(5);
  });

  it.each([
    { estado: 'En preparación' },
    { medio_pago: 'mercadopago' as const },
  ])('no ofrece cancelar con %j', async (cambios) => {
    vi.mocked(getPedidoById).mockResolvedValue({ ...pedido, ...cambios });
    mostrar();
    await screen.findByRole('heading', { name: 'Pedido #5' });
    expect(screen.queryByRole('button', { name: 'Cancelar pedido' })).not.toBeInTheDocument();
  });
});
