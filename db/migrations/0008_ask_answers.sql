CREATE TABLE IF NOT EXISTS "ask_answers" (
	"q" text PRIMARY KEY NOT NULL,
	"answer" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
