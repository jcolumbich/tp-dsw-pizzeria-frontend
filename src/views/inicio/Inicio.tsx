
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth.ts';
import { useListado } from '../../hooks/useListado.ts';
import Paginacion from '../../components/Paginacion.tsx';
import {
  getPizzas,
  obtenerUrlImagenPizza,
} from '../../services/pizzaService.ts';
import imagenInicio from '../../assets/inicio.webp';
import fotoAbajo from '../../assets/fotoAbajo.webp';

export default function Inicio() {
  const portadaRef = useRef<HTMLDivElement>(null);
  const { usuario } = useAuth();
  const { hash } = useLocation();

  const [pagina, setPagina] = useState(1);
  const { data: pizzas, paginacion, cargando, error, recargar } = useListado(getPizzas, {
    pagina, limite: 12, disponible: true,
  });

  const esAdmin = (usuario?.nivel_permisos ?? 0) >= 1;

  const destinoPedido = !usuario
    ? '/login'
    : esAdmin
      ? '/pedidos'
      : '/pedidos/nuevo';

  useEffect(() => {
    if (hash !== '#carta') return;

    const frame = requestAnimationFrame(() => {
      document.getElementById('carta')?.scrollIntoView({
        behavior: 'smooth',
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [hash]);

  useEffect(() => {
    const portada = portadaRef.current;

    if (!portada || !('IntersectionObserver' in window)) return;

    const elementos =
      portada.querySelectorAll<HTMLElement>('.inicio-revelar');

    const observador = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((entrada) => {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('inicio-visible');
            observador.unobserve(entrada.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    elementos.forEach((elemento) => observador.observe(elemento));
    portada.classList.add('inicio-con-animaciones');

    return () => observador.disconnect();
  }, [pizzas]);

  return (
    <div className="inicio" ref={portadaRef}>
      <section
        className="inicio-hero"
        aria-labelledby="inicio-titulo"
      >
        <div className="inicio-hero-copy">
          <p className="inicio-eyebrow">
            PIZZERÍA DUE PAFFUTELLI
          </p>

          <h1 id="inicio-titulo">
            "Sapori che
            <br />
            cambiano la vita"
          </h1>

          <p className="inicio-intro">
            Elegí tu favorita, armá tu pedido y disfrutá de Due
            Paffutelli.
          </p>

          <div className="inicio-acciones">
            <a
              className="inicio-boton inicio-boton-vino"
              href="#carta"
            >
              Ver la carta
              <span aria-hidden="true">↗</span>
            </a>

            <Link
              className="inicio-boton inicio-boton-contorno"
              to={destinoPedido}
            >
              {esAdmin ? 'Ver pedidos' : 'Hacer un pedido'}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div
          className="inicio-imagen inicio-imagen-hero"
          role="img"
          aria-label="Pizza artesanal en una caja de Due Paffutelli frente al horno"
          style={{
            backgroundImage: `url(${imagenInicio})`,
            backgroundSize: 'cover',
            backgroundPosition: '65% center',
            backgroundRepeat: 'no-repeat',
            width: '100%',
            maxWidth: '100%',
            minWidth: 0,
            border: 'none',
            boxSizing: 'border-box',
          }}
        />

        <span className="inicio-hero-numero" aria-hidden="true">
          01 / DUE PAFFUTELLI
        </span>
      </section>

      <section
        className="inicio-presentacion inicio-revelar"
        id="nosotros"
      >
        <div className="inicio-presentacion-titulo">
          <p className="inicio-eyebrow">BIENVENIDOS</p>
          <h2>Una pizza siempre es un buen plan.</h2>
        </div>

        <div className="inicio-presentacion-texto">
          <p>
            En Due Paffutelli, cada pedido empieza con una elección
            simple: encontrar esa pizza que tenés ganas de compartir.
          </p>

          <a href="#carta" className="inicio-link">
            Explorá nuestras pizzas
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </section>

      <section
        className="inicio-carta"
        id="carta"
        aria-labelledby="carta-titulo"
      >
        <div className="inicio-seccion-encabezado inicio-revelar">
          <div>
            <p className="inicio-eyebrow">NUESTRA CARTA</p>
            <h2 id="carta-titulo">Elegí tu próxima favorita.</h2>
          </div>

          <Link to={destinoPedido} className="inicio-link">
            Ir a pedidos
            <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {cargando ? (
          <p className="inicio-estado">Cargando carta...</p>
        ) : error ? (
          <p className="inicio-estado" role="alert">
            No pudimos cargar la carta. <button type="button" onClick={recargar}>Reintentar</button>
          </p>
        ) : pizzas.length === 0 ? (
          <p className="inicio-estado">
            Por ahora no hay pizzas disponibles.
          </p>
        ) : (
          <div className="inicio-pizzas">
            {pizzas.map((pizza, index) => (
              <article
                className="inicio-pizza inicio-revelar"
                key={pizza.id}
              >
                <div
                  className="inicio-imagen inicio-imagen-pizza"
                  aria-label={
                    pizza.imagen
                      ? undefined
                      : `Espacio reservado para la foto de ${pizza.nombre}`
                  }
                >
                  {pizza.imagen ? (
                    <img
                      src={obtenerUrlImagenPizza(pizza)!}
                      alt={pizza.nombre}
                      loading="lazy"
                      className="pizza-imagen-carta"
                    />
                  ) : (
                    <span>Foto de {pizza.nombre}</span>
                  )}
                </div>

                <div className="inicio-pizza-detalle">
                  <span className="inicio-pizza-indice">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <h3>{pizza.nombre}</h3>
                  {pizza.descripcion && <p style={{ color: "#775d62", lineHeight: 1.6, overflowWrap: "anywhere", whiteSpace: "pre-line" }}>{pizza.descripcion}</p>}

                  {pizza.vegetariana && (
                    <span className="inicio-etiqueta">
                      Vegetariana
                    </span>
                  )}

                  {pizza.agotada && (
                    <span className="inicio-etiqueta">
                      Sin stock por hoy
                    </span>
                  )}

                  <p>
                    ${Number(pizza.precio).toLocaleString('es-AR')}
                  </p>

                  {(esAdmin || !pizza.agotada) && (
                    <Link
                      to={destinoPedido}
                      aria-label={
                        esAdmin
                          ? `Ver pedidos de ${pizza.nombre}`
                          : `Pedir ${pizza.nombre}`
                      }
                      className="inicio-pizza-link"
                    >
                      {esAdmin ? 'Ver pedidos' : 'Pedir'}{' '}
                      <span aria-hidden="true">↗</span>
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        <Paginacion datos={paginacion} cambiarPagina={setPagina} deshabilitada={cargando} etiqueta="Páginas de la carta" />
      </section>

      {/* SECCIÓN INFERIOR CON FOTO */}
      <section className="inicio-invitacion inicio-revelar">
        <div
          className="inicio-imagen inicio-imagen-invitacion"
          style={{
            width: '100%',
            minWidth: 0,
            overflow: 'hidden',
            padding: 0,
            boxSizing: 'border-box',
          }}
        >
          <img
            src={fotoAbajo}
            alt="Pizza artesanal de Due Paffutelli"
            loading="lazy"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center',
              display: 'block',
              borderRadius: 'inherit',
            }}
          />
        </div>

        <div className="inicio-invitacion-copy">
          <p className="inicio-eyebrow">¿YA ELEGISTE?</p>

          <h2>Tu próxima pizza te espera.</h2>

          <p>
            Hacé tu pedido en unos pasos y consultá su estado desde
            tu cuenta.
          </p>

          <Link
            className="inicio-boton inicio-boton-claro"
            to={destinoPedido}
          >
            {esAdmin ? 'Ver pedidos' : 'Hacer un pedido'}
            <span aria-hidden="true">→</span>
          </Link>

          {usuario?.nivel_permisos === 0 && (
            <Link
              className="inicio-link inicio-link-claro"
              to="/mis-pedidos"
            >
              Ver mis pedidos ↗
            </Link>
          )}
        </div>
      </section>

      <footer className="inicio-footer">
        <strong>Due Paffutelli</strong>
        <span>Hecho para disfrutar una buena pizza.</span>
        <a href="#inicio-titulo">Volver arriba ↑</a>
      </footer>
    </div>
  );
}