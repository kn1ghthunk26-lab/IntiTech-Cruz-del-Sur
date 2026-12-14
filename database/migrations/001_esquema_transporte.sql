-- =====================================================================
-- Base de datos de DESARROLLO: sistema_transporte (esquema "transporte")
-- Origen: dump de Navicat (solo estructura, sin datos), corregido para importar:
--   1) Se crea el esquema "transporte" (el dump no lo creaba).
--   2) gps_historial: el dump traía "PARTITION BY ( )" vacío; ahora es
--      PARTITION BY RANGE (fecha_registro) y las 4 tablas gps_historial_* se
--      adjuntan como particiones al final del archivo.
-- =====================================================================
CREATE SCHEMA IF NOT EXISTS "transporte";
SET search_path TO "transporte", public;

/*
 Navicat Premium Dump SQL

 Source Server         : sistema_transporte_interprovincial
 Source Server Type    : PostgreSQL
 Source Server Version : 180003 (180003)
 Source Host           : localhost:5432
 Source Catalog        : sistema_transporte
 Source Schema         : transporte

 Target Server Type    : PostgreSQL
 Target Server Version : 180003 (180003)
 File Encoding         : 65001

 Date: 07/11/2026 14:49:18
*/


-- ----------------------------
-- Sequence structure for asiento_id_asiento_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."asiento_id_asiento_seq";
CREATE SEQUENCE "transporte"."asiento_id_asiento_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for boleto_id_boleto_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."boleto_id_boleto_seq";
CREATE SEQUENCE "transporte"."boleto_id_boleto_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for bus_id_bus_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."bus_id_bus_seq";
CREATE SEQUENCE "transporte"."bus_id_bus_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for ciudad_id_ciudad_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."ciudad_id_ciudad_seq";
CREATE SEQUENCE "transporte"."ciudad_id_ciudad_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for empleado_id_empleado_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."empleado_id_empleado_seq";
CREATE SEQUENCE "transporte"."empleado_id_empleado_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for empresa_id_empresa_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."empresa_id_empresa_seq";
CREATE SEQUENCE "transporte"."empresa_id_empresa_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for equipaje_id_equipaje_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."equipaje_id_equipaje_seq";
CREATE SEQUENCE "transporte"."equipaje_id_equipaje_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for gps_historial_id_gps_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."gps_historial_id_gps_seq";
CREATE SEQUENCE "transporte"."gps_historial_id_gps_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for mantenimiento_id_mantenimiento_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."mantenimiento_id_mantenimiento_seq";
CREATE SEQUENCE "transporte"."mantenimiento_id_mantenimiento_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for pago_id_pago_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."pago_id_pago_seq";
CREATE SEQUENCE "transporte"."pago_id_pago_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for pasajero_id_pasajero_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."pasajero_id_pasajero_seq";
CREATE SEQUENCE "transporte"."pasajero_id_pasajero_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for reserva_id_reserva_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."reserva_id_reserva_seq";
CREATE SEQUENCE "transporte"."reserva_id_reserva_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for rol_id_rol_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."rol_id_rol_seq";
CREATE SEQUENCE "transporte"."rol_id_rol_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for ruta_id_ruta_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."ruta_id_ruta_seq";
CREATE SEQUENCE "transporte"."ruta_id_ruta_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for terminal_id_terminal_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."terminal_id_terminal_seq";
CREATE SEQUENCE "transporte"."terminal_id_terminal_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for tipo_mantenimiento_id_tipo_mantenimiento_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."tipo_mantenimiento_id_tipo_mantenimiento_seq";
CREATE SEQUENCE "transporte"."tipo_mantenimiento_id_tipo_mantenimiento_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Sequence structure for viaje_id_viaje_seq
-- ----------------------------
DROP SEQUENCE IF EXISTS "transporte"."viaje_id_viaje_seq";
CREATE SEQUENCE "transporte"."viaje_id_viaje_seq" 
INCREMENT 1
MINVALUE  1
MAXVALUE 9223372036854775807
START 1
CACHE 1;

-- ----------------------------
-- Table structure for asiento
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."asiento";
CREATE TABLE "transporte"."asiento" (
  "id_asiento" int8 NOT NULL DEFAULT nextval('"transporte".asiento_id_asiento_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "numero" int4 NOT NULL,
  "piso" int4 DEFAULT 1,
  "tipo" varchar(30) COLLATE "pg_catalog"."default" DEFAULT 'NORMAL'::character varying
)
;

-- ----------------------------
-- Table structure for boleto
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."boleto";
CREATE TABLE "transporte"."boleto" (
  "id_boleto" int8 NOT NULL DEFAULT nextval('"transporte".boleto_id_boleto_seq'::regclass),
  "id_viaje" int8 NOT NULL,
  "id_pasajero" int8 NOT NULL,
  "id_asiento" int8 NOT NULL,
  "codigo_boleto" varchar(30) COLLATE "pg_catalog"."default" NOT NULL,
  "fecha_compra" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "precio" numeric(10,2) NOT NULL,
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'PAGADO'::character varying,
  "id_empleado" int8,
  "id_reserva" int8
)
;

-- ----------------------------
-- Table structure for bus
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."bus";
CREATE TABLE "transporte"."bus" (
  "id_bus" int8 NOT NULL DEFAULT nextval('"transporte".bus_id_bus_seq'::regclass),
  "placa" varchar(10) COLLATE "pg_catalog"."default" NOT NULL,
  "modelo" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "marca" varchar(100) COLLATE "pg_catalog"."default",
  "capacidad" int4 NOT NULL,
  "anio_fabricacion" int4,
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'DISPONIBLE'::character varying,
  "fecha_registro" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "id_terminal" int8,
  "id_empresa" int8
)
;

-- ----------------------------
-- Table structure for ciudad
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."ciudad";
CREATE TABLE "transporte"."ciudad" (
  "id_ciudad" int8 NOT NULL DEFAULT nextval('"transporte".ciudad_id_ciudad_seq'::regclass),
  "nombre" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "departamento" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "region" varchar(50) COLLATE "pg_catalog"."default",
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVO'::character varying
)
;

-- ----------------------------
-- Table structure for empleado
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."empleado";
CREATE TABLE "transporte"."empleado" (
  "id_empleado" int8 NOT NULL DEFAULT nextval('"transporte".empleado_id_empleado_seq'::regclass),
  "nombres" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "apellidos" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "dni" char(8) COLLATE "pg_catalog"."default" NOT NULL,
  "telefono" varchar(20) COLLATE "pg_catalog"."default",
  "correo" varchar(120) COLLATE "pg_catalog"."default",
  "fecha_contratacion" date,
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVO'::character varying,
  "id_rol" int8,
  "id_terminal" int8
)
;

-- ----------------------------
-- Table structure for empresa
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."empresa";
CREATE TABLE "transporte"."empresa" (
  "id_empresa" int8 NOT NULL DEFAULT nextval('"transporte".empresa_id_empresa_seq'::regclass),
  "nombre" varchar(150) COLLATE "pg_catalog"."default" NOT NULL,
  "ruc" char(11) COLLATE "pg_catalog"."default" NOT NULL,
  "telefono" varchar(20) COLLATE "pg_catalog"."default",
  "correo" varchar(120) COLLATE "pg_catalog"."default",
  "direccion" text COLLATE "pg_catalog"."default",
  "fecha_creacion" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Table structure for equipaje
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."equipaje";
CREATE TABLE "transporte"."equipaje" (
  "id_equipaje" int8 NOT NULL DEFAULT nextval('"transporte".equipaje_id_equipaje_seq'::regclass),
  "id_boleto" int8 NOT NULL,
  "peso" numeric(6,2),
  "descripcion" varchar(200) COLLATE "pg_catalog"."default",
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'REGISTRADO'::character varying,
  "fecha_registro" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "precio" numeric(10,2)
)
;

-- ----------------------------
-- Table structure for gps_actual
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."gps_actual";
CREATE TABLE "transporte"."gps_actual" (
  "id_bus" int8 NOT NULL,
  "latitud" numeric(10,7) NOT NULL,
  "longitud" numeric(10,7) NOT NULL,
  "velocidad" numeric(6,2),
  "fecha_actualizacion" timestamp(6) NOT NULL
)
;

-- ----------------------------
-- Table structure for gps_historial_2027_01
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."gps_historial_2027_01";
CREATE TABLE "transporte"."gps_historial_2027_01" (
  "id_gps" int8 NOT NULL DEFAULT nextval('"transporte".gps_historial_id_gps_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "latitud" numeric(10,7),
  "longitud" numeric(10,7),
  "velocidad" numeric(6,2),
  "fecha_registro" timestamp(6) NOT NULL
)
;

-- ----------------------------
-- Table structure for gps_historial_2027_02
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."gps_historial_2027_02";
CREATE TABLE "transporte"."gps_historial_2027_02" (
  "id_gps" int8 NOT NULL DEFAULT nextval('"transporte".gps_historial_id_gps_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "latitud" numeric(10,7),
  "longitud" numeric(10,7),
  "velocidad" numeric(6,2),
  "fecha_registro" timestamp(6) NOT NULL
)
;

-- ----------------------------
-- Table structure for gps_historial_2027_03
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."gps_historial_2027_03";
CREATE TABLE "transporte"."gps_historial_2027_03" (
  "id_gps" int8 NOT NULL DEFAULT nextval('"transporte".gps_historial_id_gps_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "latitud" numeric(10,7),
  "longitud" numeric(10,7),
  "velocidad" numeric(6,2),
  "fecha_registro" timestamp(6) NOT NULL
)
;

-- ----------------------------
-- Table structure for gps_historial_default
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."gps_historial_default";
CREATE TABLE "transporte"."gps_historial_default" (
  "id_gps" int8 NOT NULL DEFAULT nextval('"transporte".gps_historial_id_gps_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "latitud" numeric(10,7),
  "longitud" numeric(10,7),
  "velocidad" numeric(6,2),
  "fecha_registro" timestamp(6) NOT NULL
)
;

-- ----------------------------
-- Table structure for mantenimiento
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."mantenimiento";
CREATE TABLE "transporte"."mantenimiento" (
  "id_mantenimiento" int8 NOT NULL DEFAULT nextval('"transporte".mantenimiento_id_mantenimiento_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "tipo" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
  "descripcion" text COLLATE "pg_catalog"."default",
  "costo" numeric(10,2),
  "fecha_mantenimiento" date NOT NULL,
  "estado" varchar(30) COLLATE "pg_catalog"."default" DEFAULT 'PROGRAMADO'::character varying,
  "id_empleado" int8,
  "id_tipo_mantenimiento" int8
)
;

-- ----------------------------
-- Table structure for pago
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."pago";
CREATE TABLE "transporte"."pago" (
  "id_pago" int8 NOT NULL DEFAULT nextval('"transporte".pago_id_pago_seq'::regclass),
  "id_boleto" int8 NOT NULL,
  "monto" numeric(10,2) NOT NULL,
  "metodo_pago" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
  "fecha_pago" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'COMPLETADO'::character varying,
  "id_empleado" int8
)
;

-- ----------------------------
-- Table structure for pasajero
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."pasajero";
CREATE TABLE "transporte"."pasajero" (
  "id_pasajero" int8 NOT NULL DEFAULT nextval('"transporte".pasajero_id_pasajero_seq'::regclass),
  "nombres" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "apellidos" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "dni" char(8) COLLATE "pg_catalog"."default" NOT NULL,
  "telefono" varchar(20) COLLATE "pg_catalog"."default",
  "correo" varchar(120) COLLATE "pg_catalog"."default",
  "fecha_registro" timestamp(6) DEFAULT CURRENT_TIMESTAMP
)
;

-- ----------------------------
-- Table structure for reserva
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."reserva";
CREATE TABLE "transporte"."reserva" (
  "id_reserva" int8 NOT NULL DEFAULT nextval('"transporte".reserva_id_reserva_seq'::regclass),
  "id_viaje" int8 NOT NULL,
  "id_pasajero" int8 NOT NULL,
  "id_asiento" int8 NOT NULL,
  "fecha_reserva" timestamp(6) DEFAULT CURRENT_TIMESTAMP,
  "fecha_expiracion" timestamp(6) NOT NULL,
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVA'::character varying,
  "id_empleado" int8
)
;

-- ----------------------------
-- Table structure for rol
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."rol";
CREATE TABLE "transporte"."rol" (
  "id_rol" int8 NOT NULL DEFAULT nextval('"transporte".rol_id_rol_seq'::regclass),
  "nombre" varchar(50) COLLATE "pg_catalog"."default" NOT NULL,
  "descripcion" varchar(200) COLLATE "pg_catalog"."default"
)
;

-- ----------------------------
-- Table structure for ruta
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."ruta";
CREATE TABLE "transporte"."ruta" (
  "id_ruta" int8 NOT NULL DEFAULT nextval('"transporte".ruta_id_ruta_seq'::regclass),
  "id_ciudad_origen" int8 NOT NULL,
  "id_ciudad_destino" int8 NOT NULL,
  "distancia_km" numeric(10,2),
  "duracion_estimada" interval(6),
  "id_terminal_origen" int8,
  "id_terminal_destino" int8
)
;

-- ----------------------------
-- Table structure for terminal
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."terminal";
CREATE TABLE "transporte"."terminal" (
  "id_terminal" int8 NOT NULL DEFAULT nextval('"transporte".terminal_id_terminal_seq'::regclass),
  "id_empresa" int8 NOT NULL,
  "nombre" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "direccion" text COLLATE "pg_catalog"."default" NOT NULL,
  "telefono" varchar(20) COLLATE "pg_catalog"."default",
  "estado" varchar(20) COLLATE "pg_catalog"."default" DEFAULT 'ACTIVO'::character varying,
  "id_ciudad" int8
)
;

-- ----------------------------
-- Table structure for tipo_mantenimiento
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."tipo_mantenimiento";
CREATE TABLE "transporte"."tipo_mantenimiento" (
  "id_tipo_mantenimiento" int8 NOT NULL DEFAULT nextval('"transporte".tipo_mantenimiento_id_tipo_mantenimiento_seq'::regclass),
  "nombre" varchar(100) COLLATE "pg_catalog"."default" NOT NULL,
  "descripcion" text COLLATE "pg_catalog"."default"
)
;

-- ----------------------------
-- Table structure for viaje
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."viaje";
CREATE TABLE "transporte"."viaje" (
  "id_viaje" int8 NOT NULL DEFAULT nextval('"transporte".viaje_id_viaje_seq'::regclass),
  "id_ruta" int8 NOT NULL,
  "id_bus" int8 NOT NULL,
  "fecha_salida" timestamp(6) NOT NULL,
  "fecha_llegada" timestamp(6),
  "estado" varchar(30) COLLATE "pg_catalog"."default" DEFAULT 'PROGRAMADO'::character varying,
  "precio_base" numeric(10,2) NOT NULL,
  "id_empleado_conductor" int8,
  "id_empleado_registro" int8,
  "id_terminal_salida" int8,
  "id_terminal_llegada" int8
)
;

-- ----------------------------
-- Table structure for gps_historial
-- ----------------------------
DROP TABLE IF EXISTS "transporte"."gps_historial";
CREATE TABLE "transporte"."gps_historial" (
  "id_gps" int8 NOT NULL DEFAULT nextval('"transporte".gps_historial_id_gps_seq'::regclass),
  "id_bus" int8 NOT NULL,
  "latitud" numeric(10,7),
  "longitud" numeric(10,7),
  "velocidad" numeric(6,2),
  "fecha_registro" timestamp(6) NOT NULL
)
PARTITION BY RANGE ("fecha_registro")
;

-- ----------------------------
-- Function structure for fn_validar_capacidad
-- ----------------------------
DROP FUNCTION IF EXISTS "transporte"."fn_validar_capacidad"();
CREATE FUNCTION "transporte"."fn_validar_capacidad"()
  RETURNS "pg_catalog"."trigger" AS $BODY$
DECLARE
    capacidad_bus INTEGER;
    vendidos INTEGER;
BEGIN
    SELECT b.capacidad INTO capacidad_bus
    FROM transporte.viaje v
    INNER JOIN transporte.bus b ON v.id_bus = b.id_bus
    WHERE v.id_viaje = NEW.id_viaje;

    SELECT COUNT(*) INTO vendidos
    FROM transporte.boleto
    WHERE id_viaje = NEW.id_viaje;

    IF vendidos >= capacidad_bus THEN
        RAISE EXCEPTION 'No hay asientos disponibles para este viaje';
    END IF;

    RETURN NEW;
END;
$BODY$
  LANGUAGE plpgsql VOLATILE
  COST 100;

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."asiento_id_asiento_seq"
OWNED BY "transporte"."asiento"."id_asiento";
SELECT setval('"transporte"."asiento_id_asiento_seq"', 20000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."boleto_id_boleto_seq"
OWNED BY "transporte"."boleto"."id_boleto";
SELECT setval('"transporte"."boleto_id_boleto_seq"', 1000000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."bus_id_bus_seq"
OWNED BY "transporte"."bus"."id_bus";
SELECT setval('"transporte"."bus_id_bus_seq"', 500, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."ciudad_id_ciudad_seq"
OWNED BY "transporte"."ciudad"."id_ciudad";
SELECT setval('"transporte"."ciudad_id_ciudad_seq"', 50, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."empleado_id_empleado_seq"
OWNED BY "transporte"."empleado"."id_empleado";
SELECT setval('"transporte"."empleado_id_empleado_seq"', 2000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."empresa_id_empresa_seq"
OWNED BY "transporte"."empresa"."id_empresa";
SELECT setval('"transporte"."empresa_id_empresa_seq"', 20, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."equipaje_id_equipaje_seq"
OWNED BY "transporte"."equipaje"."id_equipaje";
SELECT setval('"transporte"."equipaje_id_equipaje_seq"', 299887, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."gps_historial_id_gps_seq"
OWNED BY "transporte"."gps_historial"."id_gps";
SELECT setval('"transporte"."gps_historial_id_gps_seq"', 3000000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."mantenimiento_id_mantenimiento_seq"
OWNED BY "transporte"."mantenimiento"."id_mantenimiento";
SELECT setval('"transporte"."mantenimiento_id_mantenimiento_seq"', 5000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."pago_id_pago_seq"
OWNED BY "transporte"."pago"."id_pago";
SELECT setval('"transporte"."pago_id_pago_seq"', 1000000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."pasajero_id_pasajero_seq"
OWNED BY "transporte"."pasajero"."id_pasajero";
SELECT setval('"transporte"."pasajero_id_pasajero_seq"', 500000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."reserva_id_reserva_seq"
OWNED BY "transporte"."reserva"."id_reserva";
SELECT setval('"transporte"."reserva_id_reserva_seq"', 100000, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."rol_id_rol_seq"
OWNED BY "transporte"."rol"."id_rol";
SELECT setval('"transporte"."rol_id_rol_seq"', 6, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."ruta_id_ruta_seq"
OWNED BY "transporte"."ruta"."id_ruta";
SELECT setval('"transporte"."ruta_id_ruta_seq"', 200, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."terminal_id_terminal_seq"
OWNED BY "transporte"."terminal"."id_terminal";
SELECT setval('"transporte"."terminal_id_terminal_seq"', 100, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."tipo_mantenimiento_id_tipo_mantenimiento_seq"
OWNED BY "transporte"."tipo_mantenimiento"."id_tipo_mantenimiento";
SELECT setval('"transporte"."tipo_mantenimiento_id_tipo_mantenimiento_seq"', 10, true);

-- ----------------------------
-- Alter sequences owned by
-- ----------------------------
ALTER SEQUENCE "transporte"."viaje_id_viaje_seq"
OWNED BY "transporte"."viaje"."id_viaje";
SELECT setval('"transporte"."viaje_id_viaje_seq"', 300000, true);

-- ----------------------------
-- Uniques structure for table asiento
-- ----------------------------
ALTER TABLE "transporte"."asiento" ADD CONSTRAINT "uq_asiento_bus" UNIQUE ("id_bus", "numero");

-- ----------------------------
-- Primary Key structure for table asiento
-- ----------------------------
ALTER TABLE "transporte"."asiento" ADD CONSTRAINT "asiento_pkey" PRIMARY KEY ("id_asiento");

-- ----------------------------
-- Indexes structure for table boleto
-- ----------------------------
CREATE INDEX "idx_boleto_estado" ON "transporte"."boleto" USING btree (
  "estado" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_boleto_fecha_compra" ON "transporte"."boleto" USING btree (
  "fecha_compra" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "idx_boleto_pasajero" ON "transporte"."boleto" USING btree (
  "id_pasajero" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_boleto_pasajero_fecha" ON "transporte"."boleto" USING btree (
  "id_pasajero" "pg_catalog"."int8_ops" ASC NULLS LAST,
  "fecha_compra" "pg_catalog"."timestamp_ops" DESC NULLS FIRST
);
CREATE INDEX "idx_boleto_viaje" ON "transporte"."boleto" USING btree (
  "id_viaje" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Triggers structure for table boleto
-- ----------------------------
CREATE TRIGGER "trg_validar_capacidad" BEFORE INSERT ON "transporte"."boleto"
FOR EACH ROW
EXECUTE PROCEDURE "transporte"."fn_validar_capacidad"();

-- ----------------------------
-- Uniques structure for table boleto
-- ----------------------------
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "boleto_codigo_boleto_key" UNIQUE ("codigo_boleto");
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "uq_boleto_asiento" UNIQUE ("id_viaje", "id_asiento");

-- ----------------------------
-- Checks structure for table boleto
-- ----------------------------
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "chk_boleto_estado" CHECK (estado::text = ANY (ARRAY['PAGADO'::text, 'CANCELADO'::text, 'USADO'::text, 'REEMBOLSADO'::text]));

-- ----------------------------
-- Primary Key structure for table boleto
-- ----------------------------
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "boleto_pkey" PRIMARY KEY ("id_boleto");

-- ----------------------------
-- Indexes structure for table bus
-- ----------------------------
CREATE INDEX "idx_bus_empresa" ON "transporte"."bus" USING btree (
  "id_empresa" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_bus_terminal" ON "transporte"."bus" USING btree (
  "id_terminal" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table bus
-- ----------------------------
ALTER TABLE "transporte"."bus" ADD CONSTRAINT "bus_placa_key" UNIQUE ("placa");

-- ----------------------------
-- Checks structure for table bus
-- ----------------------------
ALTER TABLE "transporte"."bus" ADD CONSTRAINT "chk_capacidad_bus" CHECK (capacidad > 0);
ALTER TABLE "transporte"."bus" ADD CONSTRAINT "chk_bus_estado" CHECK (estado::text = ANY (ARRAY['DISPONIBLE'::text, 'EN_RUTA'::text, 'MANTENIMIENTO'::text, 'INACTIVO'::text]));

-- ----------------------------
-- Primary Key structure for table bus
-- ----------------------------
ALTER TABLE "transporte"."bus" ADD CONSTRAINT "bus_pkey" PRIMARY KEY ("id_bus");

-- ----------------------------
-- Primary Key structure for table ciudad
-- ----------------------------
ALTER TABLE "transporte"."ciudad" ADD CONSTRAINT "ciudad_pkey" PRIMARY KEY ("id_ciudad");

-- ----------------------------
-- Indexes structure for table empleado
-- ----------------------------
CREATE INDEX "idx_empleado_terminal" ON "transporte"."empleado" USING btree (
  "id_terminal" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table empleado
-- ----------------------------
ALTER TABLE "transporte"."empleado" ADD CONSTRAINT "empleado_dni_key" UNIQUE ("dni");

-- ----------------------------
-- Primary Key structure for table empleado
-- ----------------------------
ALTER TABLE "transporte"."empleado" ADD CONSTRAINT "empleado_pkey" PRIMARY KEY ("id_empleado");

-- ----------------------------
-- Uniques structure for table empresa
-- ----------------------------
ALTER TABLE "transporte"."empresa" ADD CONSTRAINT "empresa_ruc_key" UNIQUE ("ruc");

-- ----------------------------
-- Primary Key structure for table empresa
-- ----------------------------
ALTER TABLE "transporte"."empresa" ADD CONSTRAINT "empresa_pkey" PRIMARY KEY ("id_empresa");

-- ----------------------------
-- Primary Key structure for table equipaje
-- ----------------------------
ALTER TABLE "transporte"."equipaje" ADD CONSTRAINT "equipaje_pkey" PRIMARY KEY ("id_equipaje");

-- ----------------------------
-- Primary Key structure for table gps_actual
-- ----------------------------
ALTER TABLE "transporte"."gps_actual" ADD CONSTRAINT "gps_actual_pkey" PRIMARY KEY ("id_bus");

-- ----------------------------
-- Indexes structure for table gps_historial_2027_01
-- ----------------------------
CREATE INDEX "idx_gps_2027_01_bus" ON "transporte"."gps_historial_2027_01" USING btree (
  "id_bus" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_gps_2027_01_fecha_brin" ON "transporte"."gps_historial_2027_01" USING brin (
  "fecha_registro" "pg_catalog"."timestamp_minmax_ops"
);

-- ----------------------------
-- Primary Key structure for table gps_historial_2027_01
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_2027_01" ADD CONSTRAINT "gps_historial_2027_01_pkey" PRIMARY KEY ("id_gps", "fecha_registro");

-- ----------------------------
-- Indexes structure for table gps_historial_2027_02
-- ----------------------------
CREATE INDEX "idx_gps_2027_02_bus" ON "transporte"."gps_historial_2027_02" USING btree (
  "id_bus" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_gps_2027_02_fecha_brin" ON "transporte"."gps_historial_2027_02" USING brin (
  "fecha_registro" "pg_catalog"."timestamp_minmax_ops"
);

-- ----------------------------
-- Primary Key structure for table gps_historial_2027_02
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_2027_02" ADD CONSTRAINT "gps_historial_2027_02_pkey" PRIMARY KEY ("id_gps", "fecha_registro");

-- ----------------------------
-- Indexes structure for table gps_historial_2027_03
-- ----------------------------
CREATE INDEX "idx_gps_2027_03_bus" ON "transporte"."gps_historial_2027_03" USING btree (
  "id_bus" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_gps_2027_03_fecha_brin" ON "transporte"."gps_historial_2027_03" USING brin (
  "fecha_registro" "pg_catalog"."timestamp_minmax_ops"
);

-- ----------------------------
-- Primary Key structure for table gps_historial_2027_03
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_2027_03" ADD CONSTRAINT "gps_historial_2027_03_pkey" PRIMARY KEY ("id_gps", "fecha_registro");

-- ----------------------------
-- Indexes structure for table gps_historial_default
-- ----------------------------
CREATE INDEX "idx_gps_default_bus" ON "transporte"."gps_historial_default" USING btree (
  "id_bus" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_gps_default_fecha_brin" ON "transporte"."gps_historial_default" USING brin (
  "fecha_registro" "pg_catalog"."timestamp_minmax_ops"
);

-- ----------------------------
-- Primary Key structure for table gps_historial_default
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_default" ADD CONSTRAINT "gps_historial_default_pkey" PRIMARY KEY ("id_gps", "fecha_registro");

-- ----------------------------
-- Indexes structure for table mantenimiento
-- ----------------------------
CREATE INDEX "idx_mantenimiento_bus" ON "transporte"."mantenimiento" USING btree (
  "id_bus" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_mantenimiento_empleado" ON "transporte"."mantenimiento" USING btree (
  "id_empleado" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_mantenimiento_tipo" ON "transporte"."mantenimiento" USING btree (
  "id_tipo_mantenimiento" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table mantenimiento
-- ----------------------------
ALTER TABLE "transporte"."mantenimiento" ADD CONSTRAINT "mantenimiento_pkey" PRIMARY KEY ("id_mantenimiento");

-- ----------------------------
-- Indexes structure for table pago
-- ----------------------------
CREATE INDEX "idx_pago_empleado" ON "transporte"."pago" USING btree (
  "id_empleado" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_pago_fecha" ON "transporte"."pago" USING btree (
  "fecha_pago" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "idx_pago_metodo" ON "transporte"."pago" USING btree (
  "metodo_pago" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table pago
-- ----------------------------
ALTER TABLE "transporte"."pago" ADD CONSTRAINT "pago_id_boleto_key" UNIQUE ("id_boleto");

-- ----------------------------
-- Checks structure for table pago
-- ----------------------------
ALTER TABLE "transporte"."pago" ADD CONSTRAINT "chk_metodo_pago" CHECK (metodo_pago::text = ANY (ARRAY['EFECTIVO'::text, 'TARJETA'::text, 'YAPE'::text, 'PLIN'::text, 'TRANSFERENCIA'::text]));

-- ----------------------------
-- Primary Key structure for table pago
-- ----------------------------
ALTER TABLE "transporte"."pago" ADD CONSTRAINT "pago_pkey" PRIMARY KEY ("id_pago");

-- ----------------------------
-- Uniques structure for table pasajero
-- ----------------------------
ALTER TABLE "transporte"."pasajero" ADD CONSTRAINT "pasajero_dni_key" UNIQUE ("dni");

-- ----------------------------
-- Primary Key structure for table pasajero
-- ----------------------------
ALTER TABLE "transporte"."pasajero" ADD CONSTRAINT "pasajero_pkey" PRIMARY KEY ("id_pasajero");

-- ----------------------------
-- Indexes structure for table reserva
-- ----------------------------
CREATE INDEX "idx_reserva_estado" ON "transporte"."reserva" USING btree (
  "estado" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_reserva_pasajero" ON "transporte"."reserva" USING btree (
  "id_pasajero" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Uniques structure for table reserva
-- ----------------------------
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "uq_reserva_asiento" UNIQUE ("id_viaje", "id_asiento");

-- ----------------------------
-- Checks structure for table reserva
-- ----------------------------
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "chk_reserva_estado" CHECK (estado::text = ANY (ARRAY['ACTIVA'::text, 'EXPIRADA'::text, 'CONFIRMADA'::text, 'CANCELADA'::text]));

-- ----------------------------
-- Primary Key structure for table reserva
-- ----------------------------
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "reserva_pkey" PRIMARY KEY ("id_reserva");

-- ----------------------------
-- Uniques structure for table rol
-- ----------------------------
ALTER TABLE "transporte"."rol" ADD CONSTRAINT "rol_nombre_key" UNIQUE ("nombre");

-- ----------------------------
-- Primary Key structure for table rol
-- ----------------------------
ALTER TABLE "transporte"."rol" ADD CONSTRAINT "rol_pkey" PRIMARY KEY ("id_rol");

-- ----------------------------
-- Indexes structure for table ruta
-- ----------------------------
CREATE INDEX "idx_ruta_ciudad_destino" ON "transporte"."ruta" USING btree (
  "id_ciudad_destino" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_ruta_ciudad_origen" ON "transporte"."ruta" USING btree (
  "id_ciudad_origen" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_ruta_terminal_destino" ON "transporte"."ruta" USING btree (
  "id_terminal_destino" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_ruta_terminal_origen" ON "transporte"."ruta" USING btree (
  "id_terminal_origen" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table ruta
-- ----------------------------
ALTER TABLE "transporte"."ruta" ADD CONSTRAINT "ruta_pkey" PRIMARY KEY ("id_ruta");

-- ----------------------------
-- Indexes structure for table terminal
-- ----------------------------
CREATE INDEX "idx_terminal_ciudad" ON "transporte"."terminal" USING btree (
  "id_ciudad" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_terminal_empresa" ON "transporte"."terminal" USING btree (
  "id_empresa" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Primary Key structure for table terminal
-- ----------------------------
ALTER TABLE "transporte"."terminal" ADD CONSTRAINT "terminal_pkey" PRIMARY KEY ("id_terminal");

-- ----------------------------
-- Uniques structure for table tipo_mantenimiento
-- ----------------------------
ALTER TABLE "transporte"."tipo_mantenimiento" ADD CONSTRAINT "tipo_mantenimiento_nombre_key" UNIQUE ("nombre");

-- ----------------------------
-- Primary Key structure for table tipo_mantenimiento
-- ----------------------------
ALTER TABLE "transporte"."tipo_mantenimiento" ADD CONSTRAINT "tipo_mantenimiento_pkey" PRIMARY KEY ("id_tipo_mantenimiento");

-- ----------------------------
-- Indexes structure for table viaje
-- ----------------------------
CREATE INDEX "idx_viaje_bus" ON "transporte"."viaje" USING btree (
  "id_bus" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_conductor" ON "transporte"."viaje" USING btree (
  "id_empleado_conductor" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_estado" ON "transporte"."viaje" USING btree (
  "estado" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_fecha_salida" ON "transporte"."viaje" USING btree (
  "fecha_salida" "pg_catalog"."timestamp_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_ruta" ON "transporte"."viaje" USING btree (
  "id_ruta" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_ruta_fecha_estado" ON "transporte"."viaje" USING btree (
  "id_ruta" "pg_catalog"."int8_ops" ASC NULLS LAST,
  "fecha_salida" "pg_catalog"."timestamp_ops" ASC NULLS LAST,
  "estado" COLLATE "pg_catalog"."default" "pg_catalog"."text_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_terminal_llegada" ON "transporte"."viaje" USING btree (
  "id_terminal_llegada" "pg_catalog"."int8_ops" ASC NULLS LAST
);
CREATE INDEX "idx_viaje_terminal_salida" ON "transporte"."viaje" USING btree (
  "id_terminal_salida" "pg_catalog"."int8_ops" ASC NULLS LAST
);

-- ----------------------------
-- Checks structure for table viaje
-- ----------------------------
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "chk_fechas_viaje" CHECK (fecha_llegada > fecha_salida);
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "chk_viaje_estado" CHECK (estado::text = ANY (ARRAY['PROGRAMADO'::text, 'EN_RUTA'::text, 'FINALIZADO'::text, 'CANCELADO'::text, 'DEMORADO'::text]));

-- ----------------------------
-- Primary Key structure for table viaje
-- ----------------------------
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "viaje_pkey" PRIMARY KEY ("id_viaje");

-- ----------------------------
-- Primary Key structure for table gps_historial
-- ----------------------------
ALTER TABLE "transporte"."gps_historial" ADD CONSTRAINT "gps_historial_pkey" PRIMARY KEY ("id_gps", "fecha_registro");

-- ----------------------------
-- Foreign Keys structure for table asiento
-- ----------------------------
ALTER TABLE "transporte"."asiento" ADD CONSTRAINT "fk_asiento_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table boleto
-- ----------------------------
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "fk_boleto_asiento" FOREIGN KEY ("id_asiento") REFERENCES "transporte"."asiento" ("id_asiento") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "fk_boleto_empleado" FOREIGN KEY ("id_empleado") REFERENCES "transporte"."empleado" ("id_empleado") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "fk_boleto_pasajero" FOREIGN KEY ("id_pasajero") REFERENCES "transporte"."pasajero" ("id_pasajero") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "fk_boleto_reserva" FOREIGN KEY ("id_reserva") REFERENCES "transporte"."reserva" ("id_reserva") ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "transporte"."boleto" ADD CONSTRAINT "fk_boleto_viaje" FOREIGN KEY ("id_viaje") REFERENCES "transporte"."viaje" ("id_viaje") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table bus
-- ----------------------------
ALTER TABLE "transporte"."bus" ADD CONSTRAINT "fk_bus_empresa" FOREIGN KEY ("id_empresa") REFERENCES "transporte"."empresa" ("id_empresa") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."bus" ADD CONSTRAINT "fk_bus_terminal" FOREIGN KEY ("id_terminal") REFERENCES "transporte"."terminal" ("id_terminal") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table empleado
-- ----------------------------
ALTER TABLE "transporte"."empleado" ADD CONSTRAINT "fk_empleado_rol" FOREIGN KEY ("id_rol") REFERENCES "transporte"."rol" ("id_rol") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."empleado" ADD CONSTRAINT "fk_empleado_terminal" FOREIGN KEY ("id_terminal") REFERENCES "transporte"."terminal" ("id_terminal") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table equipaje
-- ----------------------------
ALTER TABLE "transporte"."equipaje" ADD CONSTRAINT "fk_equipaje_boleto" FOREIGN KEY ("id_boleto") REFERENCES "transporte"."boleto" ("id_boleto") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table gps_actual
-- ----------------------------
ALTER TABLE "transporte"."gps_actual" ADD CONSTRAINT "fk_gps_actual_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table gps_historial_2027_01
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_2027_01" ADD CONSTRAINT "fk_gps_2027_01_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table gps_historial_2027_02
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_2027_02" ADD CONSTRAINT "fk_gps_2027_02_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table gps_historial_2027_03
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_2027_03" ADD CONSTRAINT "fk_gps_2027_03_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table gps_historial_default
-- ----------------------------
ALTER TABLE "transporte"."gps_historial_default" ADD CONSTRAINT "fk_gps_default_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table mantenimiento
-- ----------------------------
ALTER TABLE "transporte"."mantenimiento" ADD CONSTRAINT "fk_mantenimiento_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."mantenimiento" ADD CONSTRAINT "fk_mantenimiento_empleado" FOREIGN KEY ("id_empleado") REFERENCES "transporte"."empleado" ("id_empleado") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."mantenimiento" ADD CONSTRAINT "fk_tipo_mantenimiento" FOREIGN KEY ("id_tipo_mantenimiento") REFERENCES "transporte"."tipo_mantenimiento" ("id_tipo_mantenimiento") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table pago
-- ----------------------------
ALTER TABLE "transporte"."pago" ADD CONSTRAINT "fk_pago_boleto" FOREIGN KEY ("id_boleto") REFERENCES "transporte"."boleto" ("id_boleto") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."pago" ADD CONSTRAINT "fk_pago_empleado" FOREIGN KEY ("id_empleado") REFERENCES "transporte"."empleado" ("id_empleado") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table reserva
-- ----------------------------
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "fk_reserva_asiento" FOREIGN KEY ("id_asiento") REFERENCES "transporte"."asiento" ("id_asiento") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "fk_reserva_empleado" FOREIGN KEY ("id_empleado") REFERENCES "transporte"."empleado" ("id_empleado") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "fk_reserva_pasajero" FOREIGN KEY ("id_pasajero") REFERENCES "transporte"."pasajero" ("id_pasajero") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."reserva" ADD CONSTRAINT "fk_reserva_viaje" FOREIGN KEY ("id_viaje") REFERENCES "transporte"."viaje" ("id_viaje") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table ruta
-- ----------------------------
ALTER TABLE "transporte"."ruta" ADD CONSTRAINT "fk_ruta_destino" FOREIGN KEY ("id_ciudad_destino") REFERENCES "transporte"."ciudad" ("id_ciudad") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."ruta" ADD CONSTRAINT "fk_ruta_origen" FOREIGN KEY ("id_ciudad_origen") REFERENCES "transporte"."ciudad" ("id_ciudad") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."ruta" ADD CONSTRAINT "fk_ruta_terminal_destino" FOREIGN KEY ("id_terminal_destino") REFERENCES "transporte"."terminal" ("id_terminal") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."ruta" ADD CONSTRAINT "fk_ruta_terminal_origen" FOREIGN KEY ("id_terminal_origen") REFERENCES "transporte"."terminal" ("id_terminal") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table terminal
-- ----------------------------
ALTER TABLE "transporte"."terminal" ADD CONSTRAINT "fk_terminal_ciudad" FOREIGN KEY ("id_ciudad") REFERENCES "transporte"."ciudad" ("id_ciudad") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."terminal" ADD CONSTRAINT "fk_terminal_empresa" FOREIGN KEY ("id_empresa") REFERENCES "transporte"."empresa" ("id_empresa") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- ----------------------------
-- Foreign Keys structure for table viaje
-- ----------------------------
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "fk_viaje_bus" FOREIGN KEY ("id_bus") REFERENCES "transporte"."bus" ("id_bus") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "fk_viaje_conductor" FOREIGN KEY ("id_empleado_conductor") REFERENCES "transporte"."empleado" ("id_empleado") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "fk_viaje_registro" FOREIGN KEY ("id_empleado_registro") REFERENCES "transporte"."empleado" ("id_empleado") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "fk_viaje_ruta" FOREIGN KEY ("id_ruta") REFERENCES "transporte"."ruta" ("id_ruta") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "fk_viaje_terminal_llegada" FOREIGN KEY ("id_terminal_llegada") REFERENCES "transporte"."terminal" ("id_terminal") ON DELETE NO ACTION ON UPDATE NO ACTION;
ALTER TABLE "transporte"."viaje" ADD CONSTRAINT "fk_viaje_terminal_salida" FOREIGN KEY ("id_terminal_salida") REFERENCES "transporte"."terminal" ("id_terminal") ON DELETE NO ACTION ON UPDATE NO ACTION;


-- ----------------------------
-- Adjuntar particiones de gps_historial
-- ----------------------------
ALTER TABLE "transporte"."gps_historial" ATTACH PARTITION "transporte"."gps_historial_2027_01" FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');
ALTER TABLE "transporte"."gps_historial" ATTACH PARTITION "transporte"."gps_historial_2027_02" FOR VALUES FROM ('2027-02-01') TO ('2027-03-01');
ALTER TABLE "transporte"."gps_historial" ATTACH PARTITION "transporte"."gps_historial_2027_03" FOR VALUES FROM ('2027-03-01') TO ('2027-04-01');
ALTER TABLE "transporte"."gps_historial" ATTACH PARTITION "transporte"."gps_historial_default" DEFAULT;
