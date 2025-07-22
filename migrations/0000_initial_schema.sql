CREATE TABLE "activities" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"description" text NOT NULL,
	"entity_id" text,
	"entity_type" text,
	"metadata" json,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "banner_slides" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"desktop_image_url" text NOT NULL,
	"mobile_image_url" text NOT NULL,
	"banner_url" text,
	"is_active" boolean DEFAULT true,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "brands" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"image_url" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "cart_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"product_id" integer NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"parent_id" integer,
	"created_at" timestamp DEFAULT now(),
	"image_url" text
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"image_url" text,
	"brand_id" integer,
	"collection_type" text DEFAULT 'manual' NOT NULL,
	"online_store" boolean DEFAULT true NOT NULL,
	"point_of_sale" boolean DEFAULT false NOT NULL,
	"theme_template" text DEFAULT 'default' NOT NULL,
	"search_engine_title" text,
	"search_engine_description" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "customer_memberships" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"membership_level_id" integer NOT NULL,
	"total_spent" double precision DEFAULT 0 NOT NULL,
	"expiration_date" timestamp,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "customer_reward_points" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"points" integer DEFAULT 0 NOT NULL,
	"earned_from_order_id" integer,
	"earned_date" timestamp DEFAULT now(),
	"expiry_date" timestamp,
	"is_active" boolean DEFAULT true,
	"description" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "customer_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text,
	"tag_id" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text,
	"is_guest" boolean DEFAULT false NOT NULL,
	"address" text,
	"city" text,
	"state" text,
	"country" text,
	"zip_code" text,
	"birth_month" integer,
	"birth_day" integer,
	"birth_year" integer,
	"age_group" text,
	"gender" text,
	"language_preference" text DEFAULT 'en',
	"referrer" text,
	"marketing_consent" boolean DEFAULT false NOT NULL,
	"terms_accepted" boolean DEFAULT false NOT NULL,
	"privacy_policy_accepted" boolean DEFAULT false NOT NULL,
	"data_collection_consent" boolean DEFAULT false NOT NULL,
	"email_notifications" boolean DEFAULT false NOT NULL,
	"mobile_app_push" boolean DEFAULT false NOT NULL,
	"total_spent" double precision DEFAULT 0 NOT NULL,
	"referral_code" text,
	"stripe_customer_id" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "customers_email_unique" UNIQUE("email"),
	CONSTRAINT "customers_referral_code_unique" UNIQUE("referral_code"),
	CONSTRAINT "customers_stripe_customer_id_unique" UNIQUE("stripe_customer_id")
);
--> statement-breakpoint
CREATE TABLE "discount_usages" (
	"id" serial PRIMARY KEY NOT NULL,
	"discount_id" integer,
	"order_id" integer,
	"customer_email" text NOT NULL,
	"discount_amount" double precision NOT NULL,
	"used_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "discounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text,
	"name" text NOT NULL,
	"description" text,
	"category" text DEFAULT 'amount_off_products' NOT NULL,
	"type" text NOT NULL,
	"value" double precision NOT NULL,
	"minimum_order_amount" double precision,
	"maximum_discount_amount" double precision,
	"usage_limit" integer,
	"usage_limit_per_customer" integer,
	"used_count" integer DEFAULT 0,
	"is_active" boolean DEFAULT true,
	"starts_at" timestamp,
	"expires_at" timestamp,
	"applies_to" text DEFAULT 'specific_products',
	"eligible_product_ids" json,
	"eligible_collection_ids" json,
	"customer_eligibility" text DEFAULT 'all',
	"eligible_customer_ids" json,
	"is_first_time_customer_only" boolean DEFAULT false,
	"combinable" boolean DEFAULT false,
	"combine_with_product_discounts" boolean DEFAULT false,
	"combine_with_order_discounts" boolean DEFAULT false,
	"combine_with_shipping_discounts" boolean DEFAULT false,
	"customer_buys" text,
	"customer_buys_value" double precision,
	"customer_gets" text,
	"customer_gets_value" double precision,
	"customer_gets_product_ids" json,
	"max_uses_per_order" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "discounts_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "exchange_rates" (
	"id" serial PRIMARY KEY NOT NULL,
	"from_currency" text NOT NULL,
	"to_currency" text NOT NULL,
	"rate" double precision NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fcm_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"device_type" text,
	"device_id" text,
	"app_version" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"last_used" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "fcm_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "fulfillment_batch_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"batch_id" integer NOT NULL,
	"order_item_id" integer NOT NULL,
	"quantity_fulfilled" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "fulfillment_batches" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"batch_identifier" text NOT NULL,
	"tracking_number" text,
	"shipping_carrier" text,
	"notify_customer" boolean DEFAULT true,
	"status" text DEFAULT 'fulfilled' NOT NULL,
	"items_count" integer DEFAULT 0 NOT NULL,
	"total_quantity" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "market_shipping_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"market_id" integer NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"price" double precision DEFAULT 0 NOT NULL,
	"min_amount" double precision,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "markets" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"countries" json DEFAULT '[]'::json NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "membership_levels" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"min_spend_amount" double precision DEFAULT 0 NOT NULL,
	"max_spend_amount" double precision,
	"discount_percentage" double precision DEFAULT 0 NOT NULL,
	"color" text DEFAULT '#6B7280',
	"icon" text DEFAULT 'Star',
	"benefits" json,
	"card_image_url" text,
	"is_active" boolean DEFAULT true,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "membership_levels_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "membership_reminders" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_membership_id" integer NOT NULL,
	"reminder_type" text NOT NULL,
	"reminder_date" timestamp NOT NULL,
	"sent_at" timestamp,
	"email_sent" boolean DEFAULT false,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "membership_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"reset_type" text DEFAULT 'never' NOT NULL,
	"reset_date" timestamp,
	"reset_day" integer,
	"reset_month" integer,
	"last_reset_date" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "menu_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"menu_id" integer NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"parent_id" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"open_in_new_tab" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "menus" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"handle" text NOT NULL,
	"description" text,
	"position" text DEFAULT 'main' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "menus_handle_unique" UNIQUE("handle")
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"order_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" double precision NOT NULL,
	"total_price" double precision NOT NULL,
	"fulfillment_status" text DEFAULT 'unfulfilled',
	"fulfilled_quantity" integer DEFAULT 0,
	"tracking_number" text,
	"shipping_carrier" text,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"order_number" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"fulfillment_status" text DEFAULT 'unfulfilled' NOT NULL,
	"subtotal_amount" double precision,
	"applied_discounts" jsonb,
	"ignored_discounts" jsonb,
	"shipping_amount" double precision DEFAULT 0,
	"tax_amount" double precision DEFAULT 0,
	"shipping_method_id" integer NOT NULL,
	"payment_method" text DEFAULT 'STRIPE' NOT NULL,
	"shipping_address" jsonb NOT NULL,
	"billing_address" jsonb NOT NULL,
	"payment_intent_id" text,
	"paid_at" timestamp,
	"payment_failed_at" timestamp,
	"cancelled_at" timestamp,
	"currency" text DEFAULT 'HKD',
	"final_total" double precision NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "orders_order_number_unique" UNIQUE("order_number")
);
--> statement-breakpoint
CREATE TABLE "payment_methods" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"is_active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer NOT NULL,
	"category_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "product_collections" (
	"id" serial PRIMARY KEY NOT NULL,
	"product_id" integer,
	"collection_id" integer,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"sku" text NOT NULL,
	"price" double precision NOT NULL,
	"compare_price" double precision,
	"cost_per_item" double precision,
	"stock_quantity" integer DEFAULT 0 NOT NULL,
	"track_quantity" boolean DEFAULT true NOT NULL,
	"charge_tax" boolean DEFAULT true NOT NULL,
	"continue_selling" boolean DEFAULT false NOT NULL,
	"type" text,
	"brand_id" integer,
	"collections" text,
	"tags" text,
	"image_url" text,
	"image_gallery" json DEFAULT '[]'::json,
	"variants" json DEFAULT '[]'::json,
	"is_physical_product" boolean DEFAULT true NOT NULL,
	"weight" double precision,
	"weight_unit" text DEFAULT 'lb',
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "products_sku_unique" UNIQUE("sku")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"role" text DEFAULT 'customer' NOT NULL,
	"first_name" text,
	"last_name" text,
	"phone" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "profiles_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "push_notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"content" text NOT NULL,
	"type" text NOT NULL,
	"audience" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"start_date_time" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "referral_codes" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"code" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"max_usage" integer,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "referral_codes_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "referral_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"is_enabled" boolean DEFAULT true NOT NULL,
	"referrer_points_enabled" boolean DEFAULT true NOT NULL,
	"referrer_points_amount" double precision DEFAULT 100 NOT NULL,
	"referrer_coupons_enabled" boolean DEFAULT false NOT NULL,
	"referrer_selected_discount_ids" integer[],
	"new_customer_points_enabled" boolean DEFAULT false NOT NULL,
	"new_customer_points_amount" double precision DEFAULT 50 NOT NULL,
	"new_customer_coupons_enabled" boolean DEFAULT true NOT NULL,
	"new_customer_selected_discount_ids" integer[],
	"min_order_amount" double precision,
	"max_rewards" integer,
	"code_length" integer DEFAULT 8 NOT NULL,
	"code_prefix" text DEFAULT 'REF' NOT NULL,
	"validity_days" integer DEFAULT 30 NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "referrals" (
	"id" serial PRIMARY KEY NOT NULL,
	"referrer_id" text NOT NULL,
	"referred_id" text NOT NULL,
	"referral_code_id" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"referrer_reward_claimed" boolean DEFAULT false NOT NULL,
	"referrer_reward_type" text,
	"referrer_reward_value" double precision,
	"referrer_reward_discount_id" integer,
	"new_customer_reward_claimed" boolean DEFAULT false NOT NULL,
	"new_customer_reward_type" text,
	"new_customer_reward_value" double precision,
	"new_customer_reward_discount_id" integer,
	"created_at" timestamp DEFAULT now(),
	"completed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "reward_points_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"earn_rate_amount" double precision DEFAULT 1 NOT NULL,
	"earn_rate_points" integer DEFAULT 1 NOT NULL,
	"redeem_rate_points" integer DEFAULT 100 NOT NULL,
	"redeem_rate_amount" double precision DEFAULT 1 NOT NULL,
	"minimum_redemption" integer DEFAULT 100 NOT NULL,
	"maximum_redemption" integer,
	"expiry_type" text DEFAULT 'never',
	"points_expiry_days" integer,
	"points_expiry_date" timestamp,
	"is_active" boolean DEFAULT true,
	"description" text,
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
CREATE TABLE "stripe_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"publishable_key" text DEFAULT '',
	"secret_key" text DEFAULT '',
	"test_mode" boolean DEFAULT true,
	"webhook_secret" text DEFAULT '',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "system_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"business_name" text DEFAULT 'Your Business Name',
	"business_email" text DEFAULT 'business@example.com',
	"business_phone" text DEFAULT '+1 (555) 123-4567',
	"business_address" text DEFAULT '123 Business St, City, State 12345',
	"tax_rate" double precision DEFAULT 8.5,
	"currency" text DEFAULT 'USD',
	"timezone" text DEFAULT 'America/New_York',
	"enable_notifications" boolean DEFAULT true,
	"enable_inventory_alerts" boolean DEFAULT true,
	"low_stock_threshold" integer DEFAULT 10,
	"enable_guest_checkout" boolean DEFAULT true,
	"enable_email_receipts" boolean DEFAULT true,
	"max_login_attempts" integer DEFAULT 5,
	"session_timeout" integer DEFAULT 30,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"color" text DEFAULT '#3B82F6',
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "wallet_passes" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"pass_type_identifier" text NOT NULL,
	"serial_number" text NOT NULL,
	"pass_type" text DEFAULT 'membership' NOT NULL,
	"is_active" boolean DEFAULT true,
	"last_updated" timestamp DEFAULT now(),
	"downloaded_at" timestamp,
	"installed_at" timestamp,
	"last_viewed_at" timestamp,
	"device_identifier" text,
	"push_token" text,
	"metadata" json,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "wallet_passes_serial_number_unique" UNIQUE("serial_number")
);
--> statement-breakpoint
CREATE TABLE "wishlist_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"product_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_memberships" ADD CONSTRAINT "customer_memberships_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_memberships" ADD CONSTRAINT "customer_memberships_membership_level_id_membership_levels_id_fk" FOREIGN KEY ("membership_level_id") REFERENCES "public"."membership_levels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_reward_points" ADD CONSTRAINT "customer_reward_points_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_reward_points" ADD CONSTRAINT "customer_reward_points_earned_from_order_id_orders_id_fk" FOREIGN KEY ("earned_from_order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_tags" ADD CONSTRAINT "customer_tags_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_tags" ADD CONSTRAINT "customer_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discount_usages" ADD CONSTRAINT "discount_usages_discount_id_discounts_id_fk" FOREIGN KEY ("discount_id") REFERENCES "public"."discounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discount_usages" ADD CONSTRAINT "discount_usages_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fulfillment_batch_items" ADD CONSTRAINT "fulfillment_batch_items_batch_id_fulfillment_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."fulfillment_batches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fulfillment_batch_items" ADD CONSTRAINT "fulfillment_batch_items_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fulfillment_batches" ADD CONSTRAINT "fulfillment_batches_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "market_shipping_methods" ADD CONSTRAINT "market_shipping_methods_market_id_markets_id_fk" FOREIGN KEY ("market_id") REFERENCES "public"."markets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_reminders" ADD CONSTRAINT "membership_reminders_customer_membership_id_customer_memberships_id_fk" FOREIGN KEY ("customer_membership_id") REFERENCES "public"."customer_memberships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_menu_id_menus_id_fk" FOREIGN KEY ("menu_id") REFERENCES "public"."menus"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_parent_id_menu_items_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."menu_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_categories" ADD CONSTRAINT "product_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_collections" ADD CONSTRAINT "product_collections_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_collections" ADD CONSTRAINT "product_collections_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referral_codes" ADD CONSTRAINT "referral_codes_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrer_id_customers_id_fk" FOREIGN KEY ("referrer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referred_id_customers_id_fk" FOREIGN KEY ("referred_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referral_code_id_referral_codes_id_fk" FOREIGN KEY ("referral_code_id") REFERENCES "public"."referral_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_referrer_reward_discount_id_discounts_id_fk" FOREIGN KEY ("referrer_reward_discount_id") REFERENCES "public"."discounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "referrals" ADD CONSTRAINT "referrals_new_customer_reward_discount_id_discounts_id_fk" FOREIGN KEY ("new_customer_reward_discount_id") REFERENCES "public"."discounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_passes" ADD CONSTRAINT "wallet_passes_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_exchange_rates_currencies" ON "exchange_rates" USING btree ("from_currency","to_currency");--> statement-breakpoint
CREATE INDEX "unique_product_category" ON "product_categories" USING btree ("product_id","category_id");--> statement-breakpoint
CREATE INDEX "IDX_session_expire" ON "sessions" USING btree ("expire");