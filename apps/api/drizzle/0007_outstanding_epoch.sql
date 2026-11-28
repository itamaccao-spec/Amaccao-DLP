CREATE TABLE IF NOT EXISTS "commands" (
	"id" serial PRIMARY KEY NOT NULL,
	"device_id" integer NOT NULL,
	"type" varchar(30) NOT NULL,
	"args" jsonb,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"result" varchar(2000),
	"created_by" varchar(150),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"done_at" timestamp
);
