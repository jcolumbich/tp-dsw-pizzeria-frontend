import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Cliente } from '../../interfaces/cliente';
import { perfilSchema } from '../../schemas/cliente.schema';
import { actualizarDomicilio, obtenerPerfil } from '../../services/perfilService';

export default function MiCuenta() {
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [domicilio, setDomicilio] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    let activo = true;
    obtenerPerfil()
      .then((datos) => {
        if (!activo) return;
        setCliente(datos);
        setDomicilio(datos.domicilio);
      })
      .catch((err: unknown) => {
        if (activo) setError(err instanceof Error ? err.message : 'No se pudieron cargar tus datos.');
      });
    return () => { activo = false; };
  }, []);

  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (guardando) return;
    setError('');
    setAviso('');

    const resultado = perfilSchema.safeParse({ domicilio });
    if (!resultado.success) {
      setError(resultado.error.issues[0]?.message ?? 'Revisá el domicilio');
      return;
    }

    try {
      setGuardando(true);
      const actualizado = await actualizarDomicilio(resultado.data.domicilio);
      setCliente(actualizado);
      setDomicilio(actualizado.domicilio);
      setAviso('Domicilio guardado. Lo usaremos en tus próximos envíos.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el domicilio.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="ingredientes-container">
      <h2>Mi cuenta</h2>

      {error && <div className="error-message" role="alert">{error}</div>}
      {aviso && <p role="status">{aviso}</p>}
      {!cliente && !error && <p>Cargando tus datos...</p>}

      {cliente && (
        <div className="crear-ingrediente-form">
          <p><strong>Nombre:</strong> {cliente.nombre} {cliente.apellido}</p>
          <p><strong>Email:</strong> {cliente.email}</p>

          <form className="form" onSubmit={(evento) => void guardar(evento)} noValidate>
            <div className="form-group">
              <label htmlFor="domicilio-cuenta">Domicilio de entrega</label>
              <input
                id="domicilio-cuenta"
                className="form-input"
                type="text"
                maxLength={255}
                value={domicilio}
                onChange={(evento) => setDomicilio(evento.target.value)}
                disabled={guardando}
                required
              />
            </div>
            <div className="form-actions">
              <button
                className="btn-submit"
                type="submit"
                disabled={guardando || domicilio.trim() === cliente.domicilio}
              >
                {guardando ? 'Guardando...' : 'Guardar domicilio'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
