CREATE TABLE "embeds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"personId" text NOT NULL,
	"folderId" uuid,
	"style" text NOT NULL,
	"site" text NOT NULL,
	"author" text NOT NULL,
	"title" text NOT NULL,
	"text" text NOT NULL,
	"picture" text NOT NULL,
	"colour" text NOT NULL,
	CONSTRAINT "embeds_personId_folderId_unique" UNIQUE NULLS NOT DISTINCT("personId","folderId"),
	CONSTRAINT "embeds_style_known" CHECK ("embeds"."style" in ('card', 'file')),
	CONSTRAINT "embeds_picture_known" CHECK ("embeds"."picture" in ('large', 'small', 'none')),
	CONSTRAINT "embeds_colour_is_hex" CHECK ("embeds"."colour" ~ '^#[0-9a-f]{6}$')
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"personId" text NOT NULL,
	"folderId" uuid,
	"code" text,
	"domain" text,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"size" bigint NOT NULL,
	"width" integer,
	"height" integer,
	"hasThumb" boolean DEFAULT false NOT NULL,
	"audience" text DEFAULT 'anyone' NOT NULL,
	"sealedPassword" text,
	"lifetime" text DEFAULT 'never' NOT NULL,
	"endsAt" timestamp (3) with time zone,
	"openLimit" integer,
	"opens" integer DEFAULT 0 NOT NULL,
	"closedAt" timestamp (3) with time zone,
	"encrypted" boolean DEFAULT false NOT NULL,
	"embed" boolean DEFAULT true NOT NULL,
	"replacesId" uuid,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "files_code_unique" UNIQUE("code"),
	CONSTRAINT "files_audience_known" CHECK ("files"."audience" in ('anyone', 'password', 'invited')),
	CONSTRAINT "files_lifetime_known" CHECK ("files"."lifetime" in ('never', 'hour', 'day', 'week', 'month')),
	CONSTRAINT "files_open_limit_known" CHECK ("files"."openLimit" in (1, 5, 25)),
	CONSTRAINT "files_password_set" CHECK ("files"."audience" <> 'password' or "files"."sealedPassword" is not null)
);
--> statement-breakpoint
CREATE TABLE "folders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"personId" text NOT NULL,
	"name" text NOT NULL,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "folders_personId_name_unique" UNIQUE("personId","name")
);
--> statement-breakpoint
CREATE TABLE "guests" (
	"fileId" uuid NOT NULL,
	"value" text NOT NULL,
	"personId" text,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guests_fileId_value_pk" PRIMARY KEY("fileId","value")
);
--> statement-breakpoint
CREATE TABLE "limits" (
	"only" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"fileMb" integer DEFAULT 2048 NOT NULL,
	"storageMb" integer DEFAULT 20480 NOT NULL,
	CONSTRAINT "limits_one_row" CHECK ("limits"."only")
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"username" text,
	"email" text,
	"picture" text,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"tokenHash" text PRIMARY KEY NOT NULL,
	"personId" text NOT NULL,
	"karsSessionId" text,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"expiresAt" timestamp (3) with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"personId" text PRIMARY KEY NOT NULL,
	"removeLocation" boolean DEFAULT true NOT NULL,
	"copyLink" boolean DEFAULT true NOT NULL,
	"domain" text,
	"linkStyle" text DEFAULT 'short' NOT NULL,
	"keyHash" text NOT NULL,
	"sealedKey" text NOT NULL,
	CONSTRAINT "settings_keyHash_unique" UNIQUE("keyHash"),
	CONSTRAINT "settings_link_style_known" CHECK ("settings"."linkStyle" in ('short', 'name', 'long'))
);
--> statement-breakpoint
CREATE TABLE "uploaders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"value" text NOT NULL,
	"personId" text,
	"storageMb" integer,
	"createdAt" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uploaders_value_unique" UNIQUE("value"),
	CONSTRAINT "uploaders_personId_unique" UNIQUE("personId")
);
--> statement-breakpoint
ALTER TABLE "embeds" ADD CONSTRAINT "embeds_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "embeds" ADD CONSTRAINT "embeds_folderId_folders_id_fk" FOREIGN KEY ("folderId") REFERENCES "public"."folders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_folderId_folders_id_fk" FOREIGN KEY ("folderId") REFERENCES "public"."folders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_replacesId_files_id_fk" FOREIGN KEY ("replacesId") REFERENCES "public"."files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "folders" ADD CONSTRAINT "folders_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_fileId_files_id_fk" FOREIGN KEY ("fileId") REFERENCES "public"."files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "uploaders" ADD CONSTRAINT "uploaders_personId_people_id_fk" FOREIGN KEY ("personId") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "files_personId_createdAt_id_index" ON "files" USING btree ("personId","createdAt","id");--> statement-breakpoint
CREATE INDEX "files_folderId_index" ON "files" USING btree ("folderId");--> statement-breakpoint
CREATE INDEX "files_endsAt_index" ON "files" USING btree ("endsAt") WHERE "files"."endsAt" is not null;--> statement-breakpoint
CREATE INDEX "guests_personId_index" ON "guests" USING btree ("personId");--> statement-breakpoint
CREATE INDEX "sessions_personId_index" ON "sessions" USING btree ("personId");--> statement-breakpoint
CREATE INDEX "sessions_karsSessionId_index" ON "sessions" USING btree ("karsSessionId");