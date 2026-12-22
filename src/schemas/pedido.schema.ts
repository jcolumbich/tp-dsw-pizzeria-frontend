import { z } from 'zod';
import { importeSchema } from './numero.schema';
const idSchema = z.number().int().positive('Debe seleccionar un registro válido').max(Number.MAX_SAFE_INTEGER);
export const crearPedidoSchema = z.object({
  retiro: z.boolean(),
  domicilioVisto: z.string().trim().min(1).max(255).optional(),
  medio_pago: z.enum(['efectivo', 'mercadopago']).default('efectivo'),
  checkout_id: z.uuid().optional(),
  costo_envio: importeSchema.optional(),
  monto_propina: importeSchema.default(0),
  clienteId: idSchema,
  items: z.array(z.object({
    pizzaId: idSchema,
    precioVisto: importeSchema,
    cantidad: z.number().int().positive('La cantidad debe ser un entero positivo').max(100, 'La cantidad máxima por pizza es 100'),
  })).min(1, 'Agregá al menos una pizza al pedido').max(50, 'El pedido admite hasta 50 ítems').refine(
    (items) => new Set(items.map((item) => item.pizzaId)).size === items.length,
    { message: 'No puede repetir una pizza: indique su cantidad en un único ítem' }
  ),
}).refine((datos) => !datos.retiro || datos.monto_propina === 0, {
  message: 'La propina para el repartidor solo está disponible en pedidos con envío',
  path: ['monto_propina'],
});
export const asignarEnvioSchema = z.object({
  repartidorId: idSchema,
  costo: importeSchema,
});