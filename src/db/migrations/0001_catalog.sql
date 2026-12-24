CREATE TABLE "collection" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "country" (
	"code" char(2) PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "credit" (
	"title_id" integer NOT NULL,
	"person_id" integer NOT NULL,
	"role" text NOT NULL,
	"character" text,
	"position" integer NOT NULL,
	CONSTRAINT "credit_title_id_person_id_role_pk" PRIMARY KEY("title_id","person_id","role")
);
--> statement-breakpoint
CREATE TABLE "episode" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "episode_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer NOT NULL,
	"number" integer NOT NULL,
	"name" text,
	"overview" text,
	"air_date" date,
	"minutes" integer,
	"still_path" text,
	CONSTRAINT "episode_season_number_key" UNIQUE("season_id","number"),
	CONSTRAINT "episode_number_check" CHECK ("episode"."number" >= 0)
);
--> statement-breakpoint
CREATE TABLE "genre" (
	"id" integer PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "genre_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "person" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "person_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"tmdb_id" integer NOT NULL,
	"name" text NOT NULL,
	"original_name" text NOT NULL,
	"photo_path" text,
	"fetched_at" timestamp with time zone NOT NULL,
	CONSTRAINT "person_slug_unique" UNIQUE("slug"),
	CONSTRAINT "person_tmdb_id_unique" UNIQUE("tmdb_id")
);
--> statement-breakpoint
CREATE TABLE "season" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "season_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title_id" integer NOT NULL,
	"number" integer NOT NULL,
	"name" text,
	"air_date" date,
	"poster_path" text,
	CONSTRAINT "season_title_number_key" UNIQUE("title_id","number"),
	CONSTRAINT "season_number_check" CHECK ("season"."number" > 0)
);
--> statement-breakpoint
CREATE TABLE "sync_run" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "sync_run_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"mode" text NOT NULL,
	"status" text NOT NULL,
	"saved" integer DEFAULT 0 NOT NULL,
	"skipped" integer DEFAULT 0 NOT NULL,
	"error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "title" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "title_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"kind" text NOT NULL,
	"tmdb_id" integer NOT NULL,
	"name" text,
	"original_name" text,
	"search_text" text DEFAULT '' NOT NULL,
	"overview" text,
	"release_date" date,
	"year" integer,
	"minutes" integer,
	"ongoing" boolean DEFAULT false NOT NULL,
	"age_label" text,
	"age_country" char(2),
	"age_min" integer,
	"rating" real,
	"votes" integer DEFAULT 0 NOT NULL,
	"popularity" real DEFAULT 0 NOT NULL,
	"poster_path" text,
	"backdrop_path" text,
	"stills" text[] DEFAULT '{}' NOT NULL,
	"trailer_key" text,
	"similar_tmdb_ids" integer[] DEFAULT '{}' NOT NULL,
	"collection_id" integer,
	"fetched_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "title_slug_unique" UNIQUE("slug"),
	CONSTRAINT "title_kind_tmdb_key" UNIQUE("kind","tmdb_id"),
	CONSTRAINT "title_name_check" CHECK ("title"."fetched_at" is null or ("title"."name" is not null and "title"."original_name" is not null))
);
--> statement-breakpoint
CREATE TABLE "title_country" (
	"title_id" integer NOT NULL,
	"country_code" char(2) NOT NULL,
	CONSTRAINT "title_country_title_id_country_code_pk" PRIMARY KEY("title_id","country_code")
);
--> statement-breakpoint
CREATE TABLE "title_genre" (
	"title_id" integer NOT NULL,
	"genre_id" integer NOT NULL,
	CONSTRAINT "title_genre_title_id_genre_id_pk" PRIMARY KEY("title_id","genre_id")
);
--> statement-breakpoint
CREATE TABLE "video_source" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "video_source_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"title_id" integer,
	"episode_id" integer,
	"kind" text NOT NULL,
	"url" text NOT NULL,
	"label" text,
	"subtitles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"intro_start" integer,
	"intro_end" integer,
	"is_test" boolean DEFAULT false NOT NULL,
	"license" text NOT NULL,
	"license_url" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "video_source_target_check" CHECK (num_nonnulls("video_source"."title_id", "video_source"."episode_id") = 1),
	CONSTRAINT "video_source_url_check" CHECK ("video_source"."url" like 'https://%'),
	CONSTRAINT "video_source_license_check" CHECK (length(trim("video_source"."license")) > 0),
	CONSTRAINT "video_source_license_url_check" CHECK ("video_source"."license_url" like 'https://_%'),
	CONSTRAINT "video_source_intro_check" CHECK (num_nulls("video_source"."intro_start", "video_source"."intro_end") = 2 or ("video_source"."intro_start" >= 0 and "video_source"."intro_end" > "video_source"."intro_start"))
);
--> statement-breakpoint
ALTER TABLE "credit" ADD CONSTRAINT "credit_title_id_title_id_fk" FOREIGN KEY ("title_id") REFERENCES "public"."title"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "credit" ADD CONSTRAINT "credit_person_id_person_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."person"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "episode" ADD CONSTRAINT "episode_season_id_season_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."season"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "season" ADD CONSTRAINT "season_title_id_title_id_fk" FOREIGN KEY ("title_id") REFERENCES "public"."title"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "title" ADD CONSTRAINT "title_collection_id_collection_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collection"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "title_country" ADD CONSTRAINT "title_country_title_id_title_id_fk" FOREIGN KEY ("title_id") REFERENCES "public"."title"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "title_country" ADD CONSTRAINT "title_country_country_code_country_code_fk" FOREIGN KEY ("country_code") REFERENCES "public"."country"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "title_genre" ADD CONSTRAINT "title_genre_title_id_title_id_fk" FOREIGN KEY ("title_id") REFERENCES "public"."title"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "title_genre" ADD CONSTRAINT "title_genre_genre_id_genre_id_fk" FOREIGN KEY ("genre_id") REFERENCES "public"."genre"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_source" ADD CONSTRAINT "video_source_title_id_title_id_fk" FOREIGN KEY ("title_id") REFERENCES "public"."title"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "video_source" ADD CONSTRAINT "video_source_episode_id_episode_id_fk" FOREIGN KEY ("episode_id") REFERENCES "public"."episode"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "credit_person_idx" ON "credit" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "person_fetched_idx" ON "person" USING btree ("fetched_at");--> statement-breakpoint
CREATE INDEX "title_popularity_idx" ON "title" USING btree ("popularity" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "title_year_idx" ON "title" USING btree ("year");--> statement-breakpoint
CREATE INDEX "title_collection_idx" ON "title" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "title_fetched_idx" ON "title" USING btree ("fetched_at");--> statement-breakpoint
CREATE INDEX "title_country_country_idx" ON "title_country" USING btree ("country_code");--> statement-breakpoint
CREATE INDEX "title_genre_genre_idx" ON "title_genre" USING btree ("genre_id");--> statement-breakpoint
CREATE INDEX "video_source_title_idx" ON "video_source" USING btree ("title_id");--> statement-breakpoint
CREATE INDEX "video_source_episode_idx" ON "video_source" USING btree ("episode_id");