export interface Pizza {
  id: number;
  nombre: string;
  descripcion?: string | null;
  precio: number;
  vegetariana: boolean;
  disponible: boolean;
  imagen?: string | null;
  /** Lo calcula el backend: no hay stock para preparar una unidad. */
  agotada?: boolean;
}

export type NuevaPizza = Omit<Pizza, 'id' | 'imagen' | 'agotada'>;
export type ActualizarPizza = Partial<NuevaPizza>;