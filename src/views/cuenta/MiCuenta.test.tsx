import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import MiCuenta from './MiCuenta';
import { actualizarDomicilio, obtenerPerfil } from '../../services/perfilService';

vi.mock('../../services/perfilService', () => ({ obtenerPerfil: vi.fn(), actualizarDomicilio: vi.fn() }));

const cliente = {
  id: 1, nombre: 'Ana', apellido: 'Prueba', email: 'ana@example.com',
  nivel_permisos: 0, estado: true, domicilio: 'Calle 1',
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(obtenerPerfil).mockResolvedValue(cliente);
});
afterEach(cleanup);

describe('Mi cuenta', () => {
  it('guarda el domicilio nuevo sin espacios sobrantes', async () => {
    vi.mocked(actualizarDomicilio).mockResolvedValue({ ...cliente, domicilio: 'Calle 2' });
    render(<MiCuenta />);
    fireEvent.change(await screen.findByLabelText('Domicilio de entrega'), { target: { value: '  Calle 2 ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar domicilio' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Domicilio guardado');
    expect(actualizarDomicilio).toHaveBeenCalledWith('Calle 2');
  });

  it('muestra el motivo si hay un envío en curso', async () => {
    vi.mocked(actualizarDomicilio).mockRejectedValue(new Error('Tenés un pedido con envío en curso'));
    render(<MiCuenta />);
    fireEvent.change(await screen.findByLabelText('Domicilio de entrega'), { target: { value: 'Calle 3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar domicilio' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('envío en curso');
  });
});
