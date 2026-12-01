-- Marca de qué versión de la página generó cada fila:
--   v1 = landing original (moraazul.insforge.site)
--   v2 = landing 3D (moraazul-v2.insforge.site)
--   NULL = sin dato (filas que no se pueden atribuir con certeza)
-- El valor por defecto es 'v1' para que la v1, que no envía este campo, siga funcionando igual.
ALTER TABLE public.visitas    ADD COLUMN version TEXT DEFAULT 'v1' CHECK (version IN ('v1', 'v2'));
ALTER TABLE public.respuestas ADD COLUMN version TEXT DEFAULT 'v1' CHECK (version IN ('v1', 'v2'));
ALTER TABLE public.registros  ADD COLUMN version TEXT DEFAULT 'v1' CHECK (version IN ('v1', 'v2'));

GRANT INSERT (version) ON public.visitas    TO anon, authenticated;
GRANT INSERT (version) ON public.respuestas TO anon, authenticated;
GRANT INSERT (version) ON public.registros  TO anon, authenticated;
