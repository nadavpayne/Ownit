-- A listing may hide its price ("מחיר לפי פנייה"): price is null then
ALTER TABLE "Business" ALTER COLUMN "price" DROP NOT NULL;
