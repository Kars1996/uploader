CREATE TABLE "requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"personId" text NOT NULL,
	"code" text NOT NULL,
	"domain" text,
	"name" text NOT NULL,
	"lifetime" text NOT NULL,
	"endsAt" timestamp (3) with time zone,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "requests_code_unique" UNIQUE("code"),
	CONSTRAINT "requests_lifetime_known" CHECK ("requests"."lifetime" in ('never', 'hour', 'day', 'week', 'month'))
);
--> statement-breakpoint
CREATE TABLE "wants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requestId" uuid NOT NULL,
	"place" integer NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	CONSTRAINT "wants_kind_known" CHECK ("wants"."kind" in ('file', 'secret'))
);
--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "kind" text DEFAULT 'file' NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "wantId" uuid;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "sentAt" timestamp (3) with time zone;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "salt" text;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wants" ADD CONSTRAINT "wants_requestId_requests_id_fk" FOREIGN KEY ("requestId") REFERENCES "public"."requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "requests_personId_index" ON "requests" USING btree ("personId");--> statement-breakpoint
CREATE INDEX "wants_requestId_index" ON "wants" USING btree ("requestId");--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_wantId_wants_id_fk" FOREIGN KEY ("wantId") REFERENCES "public"."wants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "files_wantId_index" ON "files" USING btree ("wantId");--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_kind_known" CHECK ("files"."kind" in ('file', 'secret'));--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_secret_encrypted" CHECK ("files"."kind" <> 'secret' or "files"."encrypted");