# Red Bull sabor mora azul · Landing de validación

Proyecto académico del Tec (Equipo 1) con Red Bull como socio formador.
Es una landing de pretotipo (fake door): mide el interés por un sabor que todavía no existe
antes de producirlo. **No es un sitio oficial de Red Bull ni un lanzamiento oficial.**

## Entrar

| Versión | Enlace | Qué es |
|---|---|---|
| **v1** (landing original) | **https://moraazul.insforge.site** | Encuesta en 3 pasos, sin 3D. |
| **v2** (landing 3D) | **https://moraazul-v2.insforge.site** | Misma encuesta con lata 3D y scroll animado. |
| Panel de administrador | https://moraazul.insforge.site/admin | Restringido: solo correos autorizados. |

Ambas versiones guardan en la misma base de datos; el panel distingue de qué versión llegó cada respuesta.

## Estructura

- `index.html`, `src/` y `admin/`: la v1 (Vite) y el panel de administrador.
- `v2/`: la v2 (Next.js, React Three Fiber, GSAP, Framer Motion, Lenis).
- `migrations/`: esquema de la base (tablas, RLS y permisos de inserción pública).
- `qr/`: códigos QR por canal y para cada versión.
- `herramientas/`: generadores de QR y PDF.

## Desarrollo

```bash
# v1
npm install && npm run dev        # http://localhost:5178/admin/?demo=1 para datos ficticios

# v2
cd v2 && npm install && npm run dev
```

Configura `v2/.env.example` como `.env.local` con la URL y la llave pública (anon) del proyecto.
El público solo puede insertar respuestas; leer requiere ser administrador.
