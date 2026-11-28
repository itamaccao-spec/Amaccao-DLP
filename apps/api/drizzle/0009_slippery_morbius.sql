CREATE TABLE IF NOT EXISTS "backups" (
	"id" serial PRIMARY KEY NOT NULL,
	"device_id" integer NOT NULL,
	"username" varchar(150),
	"orig_path" varchar(400) NOT NULL,
	"file_path" varchar(400) NOT NULL,
	"size" integer NOT NULL,
	"backed_at" timestamp DEFAULT now() NOT NULL
);
