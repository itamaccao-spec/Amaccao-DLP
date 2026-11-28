CREATE TABLE IF NOT EXISTS "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"device_id" integer NOT NULL,
	"username" varchar(150),
	"occurred_at" timestamp NOT NULL,
	"channel" varchar(20) NOT NULL,
	"action" varchar(10) NOT NULL,
	"rule" varchar(150),
	"detail" jsonb,
	"screenshot_id" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "screenshots" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" integer,
	"file_path" varchar(300) NOT NULL,
	"size" integer NOT NULL,
	"taken_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
