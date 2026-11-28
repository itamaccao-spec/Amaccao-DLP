CREATE TABLE IF NOT EXISTS "inventories" (
	"device_id" integer PRIMARY KEY NOT NULL,
	"hardware" jsonb,
	"software" jsonb,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
