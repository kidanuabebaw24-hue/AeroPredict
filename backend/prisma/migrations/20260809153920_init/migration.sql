-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'ENGINEER', 'TECHNICIAN', 'VIEWER');

-- CreateEnum
CREATE TYPE "AircraftStatus" AS ENUM ('ACTIVE', 'MAINTENANCE', 'GROUNDED', 'RETIRED');

-- CreateEnum
CREATE TYPE "ComponentStatus" AS ENUM ('NORMAL', 'DEGRADED', 'CRITICAL', 'OFFLINE');

-- CreateEnum
CREATE TYPE "AlertSeverity" AS ENUM ('INFO', 'WARNING', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AlertStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED');

-- CreateEnum
CREATE TYPE "MaintenanceType" AS ENUM ('SCHEDULED', 'UNSCHEDULED', 'PREDICTIVE', 'CORRECTIVE');

-- CreateEnum
CREATE TYPE "MaintenancePriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "MaintenanceStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'DEFERRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "WorkOrderStatus" AS ENUM ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CLOSED');

-- CreateEnum
CREATE TYPE "SimulationScenarioType" AS ENUM ('NORMAL_FLIGHT', 'ENGINE_BEARING_DEGRADATION', 'HYDRAULIC_LEAK', 'BATTERY_DEGRADATION', 'FUEL_SYSTEM_DEGRADATION', 'ENGINE_OVERHEATING');

-- CreateEnum
CREATE TYPE "SimulationStatus" AS ENUM ('RUNNING', 'PAUSED', 'STOPPED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "FlightStatus" AS ENUM ('SCHEDULED', 'AIRBORNE', 'LANDED', 'CANCELLED', 'DIVERTED');

-- CreateEnum
CREATE TYPE "PredictionRiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'VIEWER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aircraft" (
    "id" TEXT NOT NULL,
    "registration" TEXT NOT NULL,
    "tail_number" TEXT NOT NULL,
    "name" TEXT,
    "model" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "airline" TEXT NOT NULL,
    "serial_number" TEXT NOT NULL,
    "year_of_manufacture" INTEGER NOT NULL,
    "total_flight_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total_flight_cycles" INTEGER NOT NULL DEFAULT 0,
    "status" "AircraftStatus" NOT NULL DEFAULT 'ACTIVE',
    "health_score" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "assigned_hangar" TEXT,
    "image_url" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "aircraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aircraft_components" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" "ComponentStatus" NOT NULL DEFAULT 'NORMAL',
    "health_score" DOUBLE PRECISION NOT NULL DEFAULT 100,
    "installation_date" TIMESTAMP(3) NOT NULL,
    "last_maintenance_date" TIMESTAMP(3),
    "next_maintenance_date" TIMESTAMP(3),
    "total_operating_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "part_number" TEXT,
    "serial_number" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "aircraft_components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sensor_readings" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "component_id" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "engine_temperature" DOUBLE PRECISION,
    "oil_pressure" DOUBLE PRECISION,
    "engine_vibration" DOUBLE PRECISION,
    "fuel_flow" DOUBLE PRECISION,
    "n1_speed" DOUBLE PRECISION,
    "n2_speed" DOUBLE PRECISION,
    "exhaust_gas_temp" DOUBLE PRECISION,
    "battery_voltage" DOUBLE PRECISION,
    "battery_temperature" DOUBLE PRECISION,
    "generator_load" DOUBLE PRECISION,
    "hydraulic_pressure" DOUBLE PRECISION,
    "hydraulic_temperature" DOUBLE PRECISION,
    "hydraulic_fluid_level" DOUBLE PRECISION,
    "altitude" DOUBLE PRECISION,
    "airspeed" DOUBLE PRECISION,
    "outside_temperature" DOUBLE PRECISION,
    "vertical_speed" DOUBLE PRECISION,
    "flight_hours" DOUBLE PRECISION,
    "flight_cycles" INTEGER,
    "scenario_type" TEXT,
    "simulation_session_id" TEXT,

    CONSTRAINT "sensor_readings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "simulation_scenarios" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "SimulationScenarioType" NOT NULL,
    "description" TEXT NOT NULL,
    "parameters" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "simulation_scenarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "simulation_sessions" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "scenario_type" "SimulationScenarioType" NOT NULL,
    "speed" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "status" "SimulationStatus" NOT NULL DEFAULT 'RUNNING',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paused_at" TIMESTAMP(3),
    "stopped_at" TIMESTAMP(3),
    "tick_count" INTEGER NOT NULL DEFAULT 0,
    "scenario_id" TEXT,
    "metadata" JSONB,

    CONSTRAINT "simulation_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "predictions" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "component_id" TEXT,
    "risk_score" DOUBLE PRECISION NOT NULL,
    "risk_level" "PredictionRiskLevel" NOT NULL,
    "failure_type" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "estimated_remaining_hours" DOUBLE PRECISION NOT NULL,
    "predicted_failure_date" TIMESTAMP(3),
    "explanation" JSONB NOT NULL,
    "recommended_action" TEXT NOT NULL,
    "explainable_features" JSONB NOT NULL,
    "sensor_snapshot" JSONB NOT NULL,
    "model_version" TEXT NOT NULL DEFAULT 'rule-based-v1',
    "is_acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "predictions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "maintenance_records" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "component_id" TEXT,
    "maintenance_type" "MaintenanceType" NOT NULL,
    "description" TEXT NOT NULL,
    "technician" TEXT,
    "technician_id" TEXT,
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "MaintenanceStatus" NOT NULL DEFAULT 'PENDING',
    "scheduled_date" TIMESTAMP(3) NOT NULL,
    "completed_date" TIMESTAMP(3),
    "estimated_hours" DOUBLE PRECISION,
    "actual_hours" DOUBLE PRECISION,
    "estimated_cost" DOUBLE PRECISION,
    "actual_cost" DOUBLE PRECISION,
    "notes" TEXT,
    "hangar_location" TEXT,
    "task_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "maintenance_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerts" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "component_id" TEXT,
    "type" TEXT NOT NULL,
    "severity" "AlertSeverity" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sensor_value" DOUBLE PRECISION,
    "threshold" DOUBLE PRECISION,
    "sensor_name" TEXT,
    "status" "AlertStatus" NOT NULL DEFAULT 'OPEN',
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "flights" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "flight_number" TEXT NOT NULL,
    "origin" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "status" "FlightStatus" NOT NULL DEFAULT 'SCHEDULED',
    "departure_time" TIMESTAMP(3) NOT NULL,
    "arrival_time" TIMESTAMP(3),
    "actual_departure" TIMESTAMP(3),
    "actual_arrival" TIMESTAMP(3),
    "flight_duration" DOUBLE PRECISION,
    "distance" DOUBLE PRECISION,
    "captain" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "flights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_orders" (
    "id" TEXT NOT NULL,
    "aircraft_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priority" "MaintenancePriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "WorkOrderStatus" NOT NULL DEFAULT 'OPEN',
    "assigned_to" TEXT,
    "assigned_id" TEXT,
    "due_date" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "estimated_cost" DOUBLE PRECISION,
    "work_order_number" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "resource" TEXT NOT NULL,
    "resource_id" TEXT,
    "details" JSONB,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "aircraft_registration_key" ON "aircraft"("registration");

-- CreateIndex
CREATE UNIQUE INDEX "aircraft_tail_number_key" ON "aircraft"("tail_number");

-- CreateIndex
CREATE UNIQUE INDEX "aircraft_serial_number_key" ON "aircraft"("serial_number");

-- CreateIndex
CREATE INDEX "aircraft_status_idx" ON "aircraft"("status");

-- CreateIndex
CREATE INDEX "aircraft_health_score_idx" ON "aircraft"("health_score");

-- CreateIndex
CREATE INDEX "aircraft_components_aircraft_id_idx" ON "aircraft_components"("aircraft_id");

-- CreateIndex
CREATE INDEX "aircraft_components_type_idx" ON "aircraft_components"("type");

-- CreateIndex
CREATE INDEX "sensor_readings_aircraft_id_idx" ON "sensor_readings"("aircraft_id");

-- CreateIndex
CREATE INDEX "sensor_readings_component_id_idx" ON "sensor_readings"("component_id");

-- CreateIndex
CREATE INDEX "sensor_readings_timestamp_idx" ON "sensor_readings"("timestamp");

-- CreateIndex
CREATE INDEX "sensor_readings_aircraft_id_timestamp_idx" ON "sensor_readings"("aircraft_id", "timestamp");

-- CreateIndex
CREATE INDEX "sensor_readings_simulation_session_id_idx" ON "sensor_readings"("simulation_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "simulation_scenarios_name_key" ON "simulation_scenarios"("name");

-- CreateIndex
CREATE UNIQUE INDEX "simulation_scenarios_type_key" ON "simulation_scenarios"("type");

-- CreateIndex
CREATE INDEX "simulation_sessions_aircraft_id_idx" ON "simulation_sessions"("aircraft_id");

-- CreateIndex
CREATE INDEX "simulation_sessions_status_idx" ON "simulation_sessions"("status");

-- CreateIndex
CREATE INDEX "predictions_aircraft_id_idx" ON "predictions"("aircraft_id");

-- CreateIndex
CREATE INDEX "predictions_risk_level_idx" ON "predictions"("risk_level");

-- CreateIndex
CREATE INDEX "predictions_created_at_idx" ON "predictions"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "maintenance_records_task_code_key" ON "maintenance_records"("task_code");

-- CreateIndex
CREATE INDEX "maintenance_records_aircraft_id_idx" ON "maintenance_records"("aircraft_id");

-- CreateIndex
CREATE INDEX "maintenance_records_status_idx" ON "maintenance_records"("status");

-- CreateIndex
CREATE INDEX "maintenance_records_priority_idx" ON "maintenance_records"("priority");

-- CreateIndex
CREATE INDEX "alerts_aircraft_id_idx" ON "alerts"("aircraft_id");

-- CreateIndex
CREATE INDEX "alerts_severity_idx" ON "alerts"("severity");

-- CreateIndex
CREATE INDEX "alerts_status_idx" ON "alerts"("status");

-- CreateIndex
CREATE INDEX "alerts_created_at_idx" ON "alerts"("created_at");

-- CreateIndex
CREATE INDEX "flights_aircraft_id_idx" ON "flights"("aircraft_id");

-- CreateIndex
CREATE INDEX "flights_status_idx" ON "flights"("status");

-- CreateIndex
CREATE UNIQUE INDEX "work_orders_work_order_number_key" ON "work_orders"("work_order_number");

-- CreateIndex
CREATE INDEX "work_orders_aircraft_id_idx" ON "work_orders"("aircraft_id");

-- CreateIndex
CREATE INDEX "work_orders_status_idx" ON "work_orders"("status");

-- CreateIndex
CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");

-- CreateIndex
CREATE INDEX "notifications_is_read_idx" ON "notifications"("is_read");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "aircraft_components" ADD CONSTRAINT "aircraft_components_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_readings" ADD CONSTRAINT "sensor_readings_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sensor_readings" ADD CONSTRAINT "sensor_readings_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "aircraft_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulation_sessions" ADD CONSTRAINT "simulation_sessions_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "simulation_sessions" ADD CONSTRAINT "simulation_sessions_scenario_id_fkey" FOREIGN KEY ("scenario_id") REFERENCES "simulation_scenarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "predictions" ADD CONSTRAINT "predictions_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "aircraft_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "aircraft_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "maintenance_records" ADD CONSTRAINT "maintenance_records_technician_id_fkey" FOREIGN KEY ("technician_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_component_id_fkey" FOREIGN KEY ("component_id") REFERENCES "aircraft_components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "flights" ADD CONSTRAINT "flights_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_aircraft_id_fkey" FOREIGN KEY ("aircraft_id") REFERENCES "aircraft"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_orders" ADD CONSTRAINT "work_orders_assigned_id_fkey" FOREIGN KEY ("assigned_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
