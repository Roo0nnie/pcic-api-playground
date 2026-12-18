CREATE TABLE "workbench_endpoints" (
	"id" text PRIMARY KEY,
	"method" text NOT NULL,
	"path" text NOT NULL,
	"category" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"fields" jsonb DEFAULT '[]' NOT NULL,
	"created_by" text,
	"updated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workbench_environments" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"base_url" text NOT NULL,
	"api_key" text DEFAULT '' NOT NULL,
	"token" text DEFAULT '' NOT NULL,
	"headers" jsonb DEFAULT '[]' NOT NULL,
	"timeout_ms" integer DEFAULT 30000 NOT NULL,
	"created_by" text,
	"updated_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "workbench_presets" (
	"id" text PRIMARY KEY,
	"endpoint_id" text NOT NULL,
	"name" text NOT NULL,
	"body" jsonb NOT NULL,
	"region_overridden" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "workbench_endpoints_category_idx" ON "workbench_endpoints" ("category");--> statement-breakpoint
CREATE UNIQUE INDEX "workbench_presets_endpoint_name_uq" ON "workbench_presets" ("endpoint_id","name");--> statement-breakpoint
ALTER TABLE "workbench_endpoints" ADD CONSTRAINT "workbench_endpoints_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "workbench_endpoints" ADD CONSTRAINT "workbench_endpoints_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "workbench_environments" ADD CONSTRAINT "workbench_environments_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "workbench_environments" ADD CONSTRAINT "workbench_environments_updated_by_users_id_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "workbench_presets" ADD CONSTRAINT "workbench_presets_created_by_users_id_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL;