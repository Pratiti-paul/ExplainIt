-- Add the new single question body column (nullable during backfill)
ALTER TABLE "Question" ADD COLUMN "content" TEXT;

-- Backfill existing questions preserving both title and description without data loss
UPDATE "Question"
SET "content" = CASE
  WHEN BTRIM(COALESCE("title", '')) <> '' AND BTRIM(COALESCE("description", '')) <> '' THEN "title" || E'\n\n' || "description"
  WHEN BTRIM(COALESCE("title", '')) <> '' THEN "title"
  ELSE COALESCE("description", '')
END;

-- Enforce NOT NULL now that all existing rows are populated
ALTER TABLE "Question" ALTER COLUMN "content" SET NOT NULL;

-- Drop obsolete index and columns superseded by `content`
DROP INDEX IF EXISTS "Question_category_idx";
ALTER TABLE "Question" DROP COLUMN "title";
ALTER TABLE "Question" DROP COLUMN "description";
ALTER TABLE "Question" DROP COLUMN "category";
