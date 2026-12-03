-- R-01 ampliada (observación del profe, 03/12/2026): una profesional no puede tener dos turnos ACTIVOS cuyos
-- rangos [inicio, inicio + duración) se pisen, aunque los inicios sean distintos (10:00–12:00 y 10:30–11:00).
--
-- El índice único parcial appointments_professional_date_time_active_key (mismo inicio) NO se toca: sigue
-- bloqueando el horario ORIGINAL de los turnos con slot_locked. Esta restricción se suma y solo mira los turnos
-- activos ('cancelled' y 'cancelled_no_show' no cuentan; 'no_show_auto' sí, igual que en el índice).
--
-- No BORRA nada. Agrega: la extensión btree_gist, una función y una restricción EXCLUDE.
-- Si ya hay turnos activos superpuestos en la base, el ALTER TABLE falla: correr antes la consulta de control.
--
-- ORDEN: aplicar este SQL en Supabase ANTES de desplegar el código.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Rango de minutos (enteros) de un turno. Los turnos son texto en hora de Argentina ('YYYY-MM-DD', 'HH:mm'), así
-- que se arma con aritmética pura; es IMMUTABLE porque solo usa make_date y enteros, no depende de DateStyle ni
-- de la zona horaria. Duración mínima 1 minuto para que un turno de duración 0 también ocupe su inicio.
CREATE FUNCTION appointment_minute_range(p_date VARCHAR, p_time VARCHAR, p_duration INTEGER)
RETURNS int4range
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
AS $$
  SELECT int4range(m, m + GREATEST(p_duration, 1))
  FROM (
    SELECT (make_date(substr(p_date, 1, 4)::int, substr(p_date, 6, 2)::int, substr(p_date, 9, 2)::int) - DATE '2000-01-01') * 1440
           + substr(p_time, 1, 2)::int * 60 + substr(p_time, 4, 2)::int AS m
  ) s
$$;

ALTER TABLE "appointments"
  ADD CONSTRAINT "appointments_professional_no_overlap"
  EXCLUDE USING gist (
    "professional_id" WITH =,
    appointment_minute_range("date", "time", "duration") WITH &&
  )
  WHERE ("status" NOT IN ('cancelled', 'cancelled_no_show'));
