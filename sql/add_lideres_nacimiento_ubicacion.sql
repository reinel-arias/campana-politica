-- ============================================================
-- Migración: fecha de nacimiento, barrio y puesto de votación en líderes
-- (la comuna sale del barrio y la zona del puesto, como en colaboradores)
-- Ninguno es obligatorio. Se puede ejecutar más de una vez.
-- Sirve en MariaDB y MySQL 8.
-- Ejecutar: mysql -u root -p campana_politica < sql/add_lideres_nacimiento_ubicacion.sql
-- ============================================================

USE campana_politica;

-- Agrega una columna o una FK solo si todavía no existe
DROP PROCEDURE IF EXISTS tmp_agregar_si_falta;
DELIMITER //
CREATE PROCEDURE tmp_agregar_si_falta(IN existe INT, IN sentencia TEXT)
BEGIN
  IF existe = 0 THEN
    SET @sql = sentencia;
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END //
DELIMITER ;

-- ------------------------------------------------------------
-- Columnas
-- ------------------------------------------------------------
CALL tmp_agregar_si_falta(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres' AND COLUMN_NAME = 'fecha_nacimiento'),
  'ALTER TABLE lideres ADD COLUMN fecha_nacimiento DATE NULL');

CALL tmp_agregar_si_falta(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres' AND COLUMN_NAME = 'barrio_id'),
  'ALTER TABLE lideres ADD COLUMN barrio_id INT NULL');

CALL tmp_agregar_si_falta(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres' AND COLUMN_NAME = 'puesto_votacion_id'),
  'ALTER TABLE lideres ADD COLUMN puesto_votacion_id INT NULL');

-- ------------------------------------------------------------
-- Relaciones (si se borra el barrio o el puesto, el líder queda sin él)
-- ------------------------------------------------------------
CALL tmp_agregar_si_falta(
  (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
   WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres'
     AND CONSTRAINT_NAME = 'fk_lider_barrio' AND CONSTRAINT_TYPE = 'FOREIGN KEY'),
  'ALTER TABLE lideres ADD CONSTRAINT fk_lider_barrio FOREIGN KEY (barrio_id) REFERENCES barrios (id) ON DELETE SET NULL');

CALL tmp_agregar_si_falta(
  (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
   WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres'
     AND CONSTRAINT_NAME = 'fk_lider_puesto' AND CONSTRAINT_TYPE = 'FOREIGN KEY'),
  'ALTER TABLE lideres ADD CONSTRAINT fk_lider_puesto FOREIGN KEY (puesto_votacion_id) REFERENCES puestos_votacion (id) ON DELETE SET NULL');

DROP PROCEDURE IF EXISTS tmp_agregar_si_falta;
