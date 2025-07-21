CREATE TABLE "customers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"document" varchar(18),
	"email" varchar,
	"phone" varchar,
	"address" text,
	"city" varchar,
	"state" varchar(2),
	"zip_code" varchar(9),
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "drivers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"document" varchar(14) NOT NULL,
	"license_number" varchar NOT NULL,
	"license_category" varchar,
	"phone" varchar,
	"email" varchar,
	"address" text,
	"city" varchar,
	"state" varchar(2),
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "freight_price_tables" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "freight_prices" (
	"id" serial PRIMARY KEY NOT NULL,
	"table_id" integer,
	"kilometers" integer NOT NULL,
	"truck_price" numeric(10, 2),
	"carreta_22_price" numeric(10, 2),
	"carreta_27_price" numeric(10, 2),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "freights" (
	"id" serial PRIMARY KEY NOT NULL,
	"freight_number" varchar NOT NULL,
	"driver_id" integer,
	"vehicle_id" integer,
	"vehicle_type" varchar NOT NULL,
	"kilometers" integer NOT NULL,
	"price_per_km" numeric(10, 2),
	"total_value" numeric(10, 2),
	"origin" varchar,
	"destination" varchar,
	"freight_date" date,
	"status" varchar DEFAULT 'pending',
	"notes" text,
	"approved_at" timestamp,
	"approved_by" varchar,
	"rejected_at" timestamp,
	"rejected_by" varchar,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "freights_freight_number_unique" UNIQUE("freight_number")
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_number" varchar NOT NULL,
	"customer_id" integer,
	"driver_id" integer,
	"vehicle_id" integer,
	"origin_address" text NOT NULL,
	"origin_city" varchar,
	"origin_state" varchar(2),
	"destination_address" text NOT NULL,
	"destination_city" varchar,
	"destination_state" varchar(2),
	"distance" numeric(10, 2),
	"value" numeric(10, 2),
	"status" varchar DEFAULT 'pending',
	"pickup_date" date,
	"delivery_date" date,
	"estimated_delivery" timestamp,
	"actual_delivery" timestamp,
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "orders_order_number_unique" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "routes" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"origin" varchar NOT NULL,
	"destination" varchar NOT NULL,
	"distance" numeric(10, 2),
	"estimated_time" integer,
	"toll_cost" numeric(10, 2),
	"fuel_cost" numeric(10, 2),
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tracking_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer,
	"event_type" varchar NOT NULL,
	"description" text,
	"location" varchar,
	"latitude" numeric(10, 8),
	"longitude" numeric(11, 8),
	"timestamp" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar PRIMARY KEY NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"role" varchar DEFAULT 'operator',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" serial PRIMARY KEY NOT NULL,
	"license_plate" varchar(8) NOT NULL,
	"model" varchar,
	"brand" varchar,
	"year" integer,
	"capacity" numeric(10, 2),
	"fuel_type" varchar,
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "vehicles_license_plate_unique" UNIQUE("license_plate")
);
--> statement-breakpoint
ALTER TABLE "freight_prices" ADD CONSTRAINT "freight_prices_table_id_freight_price_tables_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."freight_price_tables"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freights" ADD CONSTRAINT "freights_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freights" ADD CONSTRAINT "freights_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_driver_id_drivers_id_fk" FOREIGN KEY ("driver_id") REFERENCES "public"."drivers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tracking_events" ADD CONSTRAINT "tracking_events_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");