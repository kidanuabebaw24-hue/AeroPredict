-- CreateEnum (idempotent)
DO $$ BEGIN
    CREATE TYPE "PredictionMaintenanceStatus" AS ENUM (
        'NO_ACTION',
        'WORK_ORDER_CREATED',
        'MAINTENANCE_IN_PROGRESS',
        'INSPECTION_COMPLETED',
        'RESOLVED',
        'CLOSED'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable predictions
ALTER TABLE "predictions"
    ADD COLUMN IF NOT EXISTS "subsystem_category" TEXT,
    ADD COLUMN IF NOT EXISTS "maintenance_status" "PredictionMaintenanceStatus" NOT NULL DEFAULT 'NO_ACTION';

-- AlterTable maintenance_records
ALTER TABLE "maintenance_records"
    ADD COLUMN IF NOT EXISTS "subsystem_category" TEXT,
    ADD COLUMN IF NOT EXISTS "prediction_id" TEXT,
    ADD COLUMN IF NOT EXISTS "alert_id" TEXT,
    ADD COLUMN IF NOT EXISTS "recommended_action" TEXT;

-- AlterTable alerts
ALTER TABLE "alerts"
    ADD COLUMN IF NOT EXISTS "subsystem_category" TEXT,
    ADD COLUMN IF NOT EXISTS "maintenance_status" "PredictionMaintenanceStatus" NOT NULL DEFAULT 'NO_ACTION';

-- CreateIndex
CREATE INDEX IF NOT EXISTS "predictions_maintenance_status_idx" ON "predictions"("maintenance_status");
CREATE INDEX IF NOT EXISTS "maintenance_records_component_id_idx" ON "maintenance_records"("component_id");
CREATE INDEX IF NOT EXISTS "maintenance_records_subsystem_category_idx" ON "maintenance_records"("subsystem_category");
CREATE INDEX IF NOT EXISTS "maintenance_records_prediction_id_idx" ON "maintenance_records"("prediction_id");
CREATE INDEX IF NOT EXISTS "maintenance_records_alert_id_idx" ON "maintenance_records"("alert_id");
CREATE INDEX IF NOT EXISTS "alerts_maintenance_status_idx" ON "alerts"("maintenance_status");

-- AddForeignKey (idempotent)
DO $$ BEGIN
    ALTER TABLE "maintenance_records"
        ADD CONSTRAINT "maintenance_records_prediction_id_fkey"
        FOREIGN KEY ("prediction_id") REFERENCES "predictions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    ALTER TABLE "maintenance_records"
        ADD CONSTRAINT "maintenance_records_alert_id_fkey"
        FOREIGN KEY ("alert_id") REFERENCES "alerts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;
