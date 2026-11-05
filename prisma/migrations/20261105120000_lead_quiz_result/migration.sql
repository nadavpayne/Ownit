-- Leads from the /quiz business matcher carry their answers and result
ALTER TABLE "Lead" ADD COLUMN "quizResult" JSONB;
