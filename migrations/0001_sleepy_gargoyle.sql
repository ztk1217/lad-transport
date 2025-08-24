CREATE TABLE "custom_routes" (
	"id" serial PRIMARY KEY NOT NULL,
	"farmer_name" varchar NOT NULL,
	"farm_name" varchar NOT NULL,
	"origin" varchar NOT NULL,
	"destination" varchar NOT NULL,
	"kilometers" integer NOT NULL,
	"estimated_duration" varchar,
	"notes" text,
	"active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" serial PRIMARY KEY NOT NULL,
	"supplier_id" integer,
	"description" varchar(500) NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"category" varchar(100) NOT NULL,
	"expense_date" date NOT NULL,
	"payment_date" date,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"invoice_number" varchar(100),
	"notes" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "freight_expenses" (
	"id" serial PRIMARY KEY NOT NULL,
	"freight_id" integer NOT NULL,
	"expense_type" varchar NOT NULL,
	"description" text,
	"amount" numeric(10, 2) NOT NULL,
	"receipt_number" varchar,
	"expense_date" date NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"document" varchar(20),
	"type" varchar(50) NOT NULL,
	"email" varchar(255),
	"phone" varchar(20),
	"address" varchar(500),
	"city" varchar(100),
	"state" varchar(2),
	"zip_code" varchar(10),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "suppliers_document_unique" UNIQUE("document")
);
--> statement-breakpoint
ALTER TABLE "freights" ADD COLUMN "freight_type" varchar DEFAULT 'jbs' NOT NULL;--> statement-breakpoint
ALTER TABLE "freights" ADD COLUMN "route_id" integer;--> statement-breakpoint
ALTER TABLE "freights" ADD COLUMN "has_invoice" boolean DEFAULT true;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_supplier_id_suppliers_id_fk" FOREIGN KEY ("supplier_id") REFERENCES "public"."suppliers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freight_expenses" ADD CONSTRAINT "freight_expenses_freight_id_freights_id_fk" FOREIGN KEY ("freight_id") REFERENCES "public"."freights"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "freights" ADD CONSTRAINT "freights_route_id_custom_routes_id_fk" FOREIGN KEY ("route_id") REFERENCES "public"."custom_routes"("id") ON DELETE no action ON UPDATE no action;