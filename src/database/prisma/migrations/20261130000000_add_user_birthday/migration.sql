-- Data de aniversário (opcional): toca "Parabéns pra Você" a cada entrada no dia.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "birthday" DATE;
