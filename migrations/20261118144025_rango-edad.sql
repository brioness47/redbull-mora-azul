-- La v2 del formulario pide rango de edad en lugar de la edad exacta.
ALTER TABLE public.registros
  ADD COLUMN rango_edad TEXT
  CHECK (rango_edad IN ('18-20', '21-24', '25-29', '30+'));

GRANT INSERT (rango_edad) ON public.registros TO anon, authenticated;
