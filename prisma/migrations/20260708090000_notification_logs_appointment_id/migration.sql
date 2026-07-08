ALTER TABLE "email_logs" ADD COLUMN "appointment_id" TEXT;
ALTER TABLE "line_message_logs" ADD COLUMN "appointment_id" TEXT;

CREATE INDEX "email_logs_appointment_id_idx" ON "email_logs"("appointment_id");
CREATE INDEX "line_message_logs_appointment_id_idx" ON "line_message_logs"("appointment_id");

ALTER TABLE "email_logs"
  ADD CONSTRAINT "email_logs_appointment_id_fkey"
  FOREIGN KEY ("appointment_id")
  REFERENCES "appointments"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;

ALTER TABLE "line_message_logs"
  ADD CONSTRAINT "line_message_logs_appointment_id_fkey"
  FOREIGN KEY ("appointment_id")
  REFERENCES "appointments"("id")
  ON DELETE SET NULL
  ON UPDATE CASCADE;
