CREATE TABLE IF NOT EXISTS "devices" (
	"id" serial PRIMARY KEY NOT NULL,
	"hostname" varchar(150) NOT NULL,
	"ad_computer" varchar(150),
	"last_user" varchar(150),
	"os_version" varchar(100),
	"agent_version" varchar(50),
	"ip" varchar(45),
	"key_hash" varchar(64) NOT NULL,
	"status" varchar(20) DEFAULT 'active' NOT NULL,
	"last_seen_at" timestamp,
	"enrolled_at" timestamp DEFAULT now() NOT NULL
);
