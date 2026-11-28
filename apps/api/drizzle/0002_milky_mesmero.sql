CREATE TABLE IF NOT EXISTS "policies" (
	"id" serial PRIMARY KEY NOT NULL,
	"content" jsonb NOT NULL,
	"created_by" varchar(150),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "settings" (
	"key" varchar(50) PRIMARY KEY NOT NULL,
	"value" varchar(200) NOT NULL,
	"updated_by" varchar(150),
	"updated_at" timestamp DEFAULT now() NOT NULL
);
