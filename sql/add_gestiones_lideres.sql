-- ============================================================
-- Gestión Líderes: favores/gestiones por líder
-- Misma estructura que `gestiones` (referidos), con lider_id.
-- Si se borra el líder, se borran sus gestiones.
-- Se puede ejecutar más de una vez. Sirve en MariaDB y MySQL 8.
-- Ejecutar: mysql -u root -p campana_politica < sql/add_gestiones_lideres.sql
-- ============================================================

USE campana_politica;

CREATE TABLE IF NOT EXISTS gestiones_lideres (
  id              INT          NOT NULL AUTO_INCREMENT,
  lider_id        INT          NOT NULL,
  descripcion     VARCHAR(255) NOT NULL,
  delegado_a      VARCHAR(100) NULL,
  fecha_limite    DATE         NOT NULL,
  gestionado      TINYINT(1)   NOT NULL DEFAULT 0,
  fecha_ejecucion DATE         NULL,
  creado_en       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_gestiones_lideres_lider
    FOREIGN KEY (lider_id) REFERENCES lideres (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
