import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import IngredientesList from './IngredientesList';
import { getIngredientes, actualizarIngrediente } from '../../services/ingredienteService';
import type { Ingrediente } from '../../interfaces/ingrediente';

vi.mock('../../services/ingredienteService', () => ({
  getIngredientes: vi.fn(),
  crearIngrediente: vi.fn(),
  actualizarIngrediente: vi.fn(),
  eliminarIngrediente: vi.fn(),
}));

describe('IngredientesList', () => {
  it('muestra los ingredientes devueltos por el servicio', async () => {
    const ingredientesDePrueba: Ingrediente[] = [
      { id: 1, nombre: 'Muzzarella de prueba', stock: 10 },
      { id: 2, nombre: 'Jamón de prueba', stock: 5 },
    ];
    vi.mocked(getIngredientes).mockResolvedValue(ingredientesDePrueba);

    render(<IngredientesList />);

    expect(await screen.findByText('Muzzarella de prueba')).toBeInTheDocument();
    expect(await screen.findByText('Jamón de prueba')).toBeInTheDocument();
  });
});

it('al renombrar no manda el stock abierto antes de una venta', async () => {
  cleanup();
  vi.mocked(getIngredientes).mockResolvedValue([{ id: 1, nombre: 'Queso', stock: 99 }]);
  vi.mocked(actualizarIngrediente).mockResolvedValue({ id: 1, nombre: 'Nuevo queso', stock: 97 });
  render(<IngredientesList />);
  fireEvent.click(await screen.findByText('Editar'));
  fireEvent.change(screen.getByLabelText('Nombre del ingrediente'), { target: { value: 'Nuevo queso' } });
  fireEvent.click(screen.getByText('Guardar'));
  expect(await screen.findByText('97')).toBeInTheDocument();
  expect(actualizarIngrediente).toHaveBeenCalledWith(1, { nombre: 'Nuevo queso' });
});
