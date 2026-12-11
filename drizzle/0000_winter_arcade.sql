CREATE SCHEMA "darkup";
--> statement-breakpoint
CREATE TABLE "darkup"."achievements" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"goal" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."advent_progress" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"step" integer NOT NULL,
	"day" integer NOT NULL,
	CONSTRAINT "advent_progress_user_id_date_pk" PRIMARY KEY("user_id","date"),
	CONSTRAINT "advent_progress_user_id_step_unique" UNIQUE("user_id","step")
);
--> statement-breakpoint
CREATE TABLE "darkup"."case_definitions" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"reward" text NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"definition" text NOT NULL,
	"source" text NOT NULL,
	"opened_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cases_user_id_source_unique" UNIQUE("user_id","source")
);
--> statement-breakpoint
CREATE TABLE "darkup"."daily_rewards" (
	"day" integer PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"reward" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."profile_frames" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."gift_definitions" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"rarity" integer NOT NULL,
	"cost" integer NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."gifts" (
	"item_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."inventory_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"definition" text NOT NULL,
	"source" text NOT NULL,
	"level" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inventory_items_user_id_source_unique" UNIQUE("user_id","source")
);
--> statement-breakpoint
CREATE TABLE "darkup"."star_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"amount" integer NOT NULL,
	"reason" text NOT NULL,
	"type" text NOT NULL,
	"key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "star_transactions_user_id_key_unique" UNIQUE("user_id","key"),
	CONSTRAINT "positive_award" CHECK ("darkup"."star_transactions"."amount">0)
);
--> statement-breakpoint
CREATE TABLE "darkup"."rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."profiles" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"points" integer DEFAULT 10 NOT NULL,
	"plays" integer DEFAULT 0 NOT NULL,
	"avatar" text DEFAULT 'bear' NOT NULL,
	"frame" text DEFAULT 'plain' NOT NULL,
	"last_visit" date,
	"streak" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "profile_totals" CHECK ("darkup"."profiles"."balance" >= 0 and "darkup"."profiles"."points" >= 0 and "darkup"."profiles"."xp" >= 0)
);
--> statement-breakpoint
CREATE TABLE "darkup"."quests" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"event" text NOT NULL,
	"goal" integer NOT NULL,
	"stars" integer NOT NULL,
	"daily" boolean NOT NULL,
	"box" boolean NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."game_results" (
	"session_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"game" text NOT NULL,
	"score" integer NOT NULL,
	"stars" integer NOT NULL,
	"summary" text NOT NULL,
	"won" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."game_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"game" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"state" jsonb NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "darkup"."auth_sessions" (
	"token" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."user_settings" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"sound" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "darkup"."user_achievements" (
	"user_id" uuid NOT NULL,
	"achievement" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_achievements_user_id_achievement_pk" PRIMARY KEY("user_id","achievement")
);
--> statement-breakpoint
CREATE TABLE "darkup"."user_quests" (
	"user_id" uuid NOT NULL,
	"quest" text NOT NULL,
	"period" text NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"claimed_at" timestamp with time zone,
	CONSTRAINT "user_quests_user_id_quest_period_pk" PRIMARY KEY("user_id","quest","period")
);
--> statement-breakpoint
CREATE TABLE "darkup"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"handle" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_handle_unique" UNIQUE("handle"),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "darkup"."vip_status" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"claimed" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "darkup"."advent_progress" ADD CONSTRAINT "advent_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."advent_progress" ADD CONSTRAINT "advent_progress_day_daily_rewards_day_fk" FOREIGN KEY ("day") REFERENCES "darkup"."daily_rewards"("day") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."case_definitions" ADD CONSTRAINT "case_definitions_reward_gift_definitions_id_fk" FOREIGN KEY ("reward") REFERENCES "darkup"."gift_definitions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."cases" ADD CONSTRAINT "cases_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."cases" ADD CONSTRAINT "cases_definition_case_definitions_id_fk" FOREIGN KEY ("definition") REFERENCES "darkup"."case_definitions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."gifts" ADD CONSTRAINT "gifts_item_id_inventory_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "darkup"."inventory_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."gifts" ADD CONSTRAINT "gifts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."inventory_items" ADD CONSTRAINT "inventory_items_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."inventory_items" ADD CONSTRAINT "inventory_items_definition_gift_definitions_id_fk" FOREIGN KEY ("definition") REFERENCES "darkup"."gift_definitions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."star_transactions" ADD CONSTRAINT "star_transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."profiles" ADD CONSTRAINT "profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."profiles" ADD CONSTRAINT "profiles_frame_profile_frames_id_fk" FOREIGN KEY ("frame") REFERENCES "darkup"."profile_frames"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."game_results" ADD CONSTRAINT "game_results_session_id_game_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "darkup"."game_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."game_results" ADD CONSTRAINT "game_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."game_sessions" ADD CONSTRAINT "game_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."auth_sessions" ADD CONSTRAINT "auth_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."user_settings" ADD CONSTRAINT "user_settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."user_achievements" ADD CONSTRAINT "user_achievements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."user_achievements" ADD CONSTRAINT "user_achievements_achievement_achievements_id_fk" FOREIGN KEY ("achievement") REFERENCES "darkup"."achievements"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."user_quests" ADD CONSTRAINT "user_quests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."user_quests" ADD CONSTRAINT "user_quests_quest_quests_id_fk" FOREIGN KEY ("quest") REFERENCES "darkup"."quests"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "darkup"."vip_status" ADD CONSTRAINT "vip_status_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "darkup"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "inventory_owner" ON "darkup"."inventory_items" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "ledger_owner_date" ON "darkup"."star_transactions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "limit_expiry" ON "darkup"."rate_limits" USING btree ("until");--> statement-breakpoint
CREATE INDEX "results_owner" ON "darkup"."game_results" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "round_owner" ON "darkup"."game_sessions" USING btree ("user_id","game","status");--> statement-breakpoint
CREATE INDEX "round_time" ON "darkup"."game_sessions" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "auth_expiry" ON "darkup"."auth_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "auth_owner" ON "darkup"."auth_sessions" USING btree ("user_id");