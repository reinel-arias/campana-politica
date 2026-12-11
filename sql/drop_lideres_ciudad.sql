-- ============================================================
-- Quita el campo "Ciudad" de los líderes: la FK fk_lider_ciudad y la columna lideres.ciudad_id.
-- La tabla `ciudades` se conserva (sin uso en la app).
-- Se puede ejecutar más de una vez. Sirve en MariaDB y MySQL 8.
-- Antes de ejecutarlo, respaldar la ciudad de cada líder, por ejemplo:
--   mysqldump -u root -p campana_politica lideres > lideres_respaldo.sql
-- Ejecutar: mysql -u root -p campana_politica < sql/drop_lideres_ciudad.sql
-- ============================================================

USE campana_politica;

-- Ejecuta una sentencia solo si `existe` > 0
DROP PROCEDURE IF EXISTS tmp_ejecutar_si_existe;
DELIMITER //
CREATE PROCEDURE tmp_ejecutar_si_existe(IN existe INT, IN sentencia TEXT)
BEGIN
  IF existe > 0 THEN
    SET @sql = sentencia;
    PREPARE stmt FROM @sql;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END //
DELIMITER ;

-- 1. La relación con ciudades (hay que quitarla antes que la columna)
CALL tmp_ejecutar_si_existe(
  (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
   WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres'
     AND CONSTRAINT_NAME = 'fk_lider_ciudad' AND CONSTRAINT_TYPE = 'FOREIGN KEY'),
  'ALTER TABLE lideres DROP FOREIGN KEY fk_lider_ciudad');

-- 2. La columna (su índice se borra con ella)
CALL tmp_ejecutar_si_existe(
  (SELECT COUNT(*) FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lideres' AND COLUMN_NAME = 'ciudad_id'),
  'ALTER TABLE lideres DROP COLUMN ciudad_id');

DROP PROCEDURE IF EXISTS tmp_ejecutar_si_existe;
