-- Esquema de la landing "Red Bull sabor mora azul" (pretotipo fake door).
-- El público (anon) solo puede INSERTAR. Solo los correos en public.admins,
-- con correo verificado, pueden LEER los datos.

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
CREATE TABLE public.visitas (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  creado      TIMESTAMPTZ NOT NULL DEFAULT now(),
  visitante   UUID NOT NULL UNIQUE,
  origen      TEXT NOT NULL DEFAULT 'directo'
              CHECK (origen IN ('grupos','campus','life','evento','compartido','directo','prueba')),
  dispositivo TEXT CHECK (dispositivo IN ('movil','escritorio'))
);

CREATE TABLE public.respuestas (
  id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  creado       TIMESTAMPTZ NOT NULL DEFAULT now(),
  visitante    UUID NOT NULL UNIQUE,
  origen       TEXT NOT NULL DEFAULT 'directo'
               CHECK (origen IN ('grupos','campus','life','evento','compartido','directo','prueba')),
  interes      SMALLINT NOT NULL CHECK (interes BETWEEN 1 AND 5),
  compraria    TEXT NOT NULL CHECK (compraria IN ('si','tal_vez','no')),
  expectativas TEXT[] NOT NULL DEFAULT '{}'
               CHECK (expectativas <@ ARRAY['sabor','energia','sin_azucar','precio','edicion_limitada','diseno']::TEXT[]),
  comentario   TEXT CHECK (char_length(comentario) <= 500),
  temporada    TEXT CHECK (temporada IN ('primavera','verano','otono','invierno','todo_el_ano')),
  lugares      TEXT[] NOT NULL DEFAULT '{}'
               CHECK (lugares <@ ARRAY['conveniencia','campus','maquinas','super','gimnasio','eventos']::TEXT[])
);

-- Registro opcional. NO guarda el id de visitante, para que la opinión siga
-- siendo anónima (no se puede ligar una respuesta con un correo).
CREATE TABLE public.registros (
  id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  creado         TIMESTAMPTZ NOT NULL DEFAULT now(),
  origen         TEXT NOT NULL DEFAULT 'directo'
                 CHECK (origen IN ('grupos','campus','life','evento','compartido','directo','prueba')),
  nombre         TEXT NOT NULL CHECK (char_length(btrim(nombre)) BETWEEN 2 AND 80),
  correo         TEXT NOT NULL CHECK (char_length(correo) <= 120 AND correo ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  ciudad         TEXT CHECK (char_length(ciudad) <= 60),
  edad           SMALLINT CHECK (edad BETWEEN 18 AND 99),
  consentimiento BOOLEAN NOT NULL CHECK (consentimiento)
);
CREATE UNIQUE INDEX registros_correo_unico ON public.registros (lower(correo));

CREATE TABLE public.admins (
  correo       TEXT PRIMARY KEY CHECK (correo = lower(btrim(correo)) AND correo LIKE '%@%'),
  agregado_por TEXT DEFAULT auth.email(),
  creado       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX visitas_creado_idx    ON public.visitas (creado);
CREATE INDEX respuestas_creado_idx ON public.respuestas (creado);
CREATE INDEX registros_creado_idx  ON public.registros (creado);

-- ---------------------------------------------------------------------------
-- ¿El usuario con sesión es administrador? (correo verificado + en la lista)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.es_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    JOIN public.admins a ON a.correo = lower(u.email)
    WHERE u.id = auth.uid()
      AND u.email_verified
  );
$$;
REVOKE ALL ON FUNCTION public.es_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.es_admin() TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
ALTER TABLE public.visitas    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respuestas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registros  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admins     ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Quitar los permisos amplios por defecto y devolver solo lo necesario.
REVOKE ALL ON public.visitas, public.respuestas, public.registros, public.admins FROM anon, authenticated;

-- El público solo inserta, y solo en las columnas que le corresponden
-- (no puede fijar la fecha ni el id).
GRANT INSERT (visitante, origen, dispositivo) ON public.visitas TO anon, authenticated;
GRANT INSERT (visitante, origen, interes, compraria, expectativas, comentario, temporada, lugares)
  ON public.respuestas TO anon, authenticated;
GRANT INSERT (origen, nombre, correo, ciudad, edad, consentimiento) ON public.registros TO anon, authenticated;

CREATE POLICY visitas_insertar    ON public.visitas    FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY respuestas_insertar ON public.respuestas FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY registros_insertar  ON public.registros  FOR INSERT TO anon, authenticated WITH CHECK (true);

-- Lectura solo para administradores.
GRANT SELECT ON public.visitas, public.respuestas, public.registros, public.admins TO authenticated;

CREATE POLICY visitas_leer    ON public.visitas    FOR SELECT TO authenticated USING ((SELECT public.es_admin()));
CREATE POLICY respuestas_leer ON public.respuestas FOR SELECT TO authenticated USING ((SELECT public.es_admin()));
CREATE POLICY registros_leer  ON public.registros  FOR SELECT TO authenticated USING ((SELECT public.es_admin()));
CREATE POLICY admins_leer     ON public.admins     FOR SELECT TO authenticated USING ((SELECT public.es_admin()));

-- Un admin puede dar acceso a otro correo y quitarlo (pero no a sí mismo).
GRANT INSERT (correo) ON public.admins TO authenticated;
GRANT DELETE ON public.admins TO authenticated;

CREATE POLICY admins_agregar ON public.admins FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.es_admin()));
CREATE POLICY admins_quitar ON public.admins FOR DELETE TO authenticated
  USING ((SELECT public.es_admin()) AND correo <> lower(auth.email()));
