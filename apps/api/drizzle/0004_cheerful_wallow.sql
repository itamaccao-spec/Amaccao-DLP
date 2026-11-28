CREATE TABLE IF NOT EXISTS "audit_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor" varchar(150) NOT NULL,
	"action" varchar(60) NOT NULL,
	"target" varchar(150),
	"detail" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
