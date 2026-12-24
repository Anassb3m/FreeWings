<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hotels', function (Blueprint $table) {
            if (! Schema::hasColumn('hotels', 'status')) {
                $table->string('status')->default('active')->after('image_urls');
            }

            $table->index(['destination_id', 'stars'], 'hotels_destination_stars_index');
            $table->index(['status', 'created_at'], 'hotels_status_created_at_index');
        });

        Schema::table('restaurants', function (Blueprint $table) {
            if (! Schema::hasColumn('restaurants', 'status')) {
                $table->string('status')->default('active')->after('image_urls');
            }

            $table->index(['destination_id', 'cuisine_type'], 'restaurants_destination_cuisine_index');
            $table->index(['status', 'created_at'], 'restaurants_status_created_at_index');
        });

        Schema::table('tours', function (Blueprint $table) {
            if (! Schema::hasColumn('tours', 'status')) {
                $table->string('status')->default('active')->after('is_available');
            }

            $table->index(['destination_id', 'is_featured'], 'tours_destination_featured_index');
            $table->index(['professional_id', 'status'], 'tours_professional_status_index');
            $table->index(['status', 'created_at'], 'tours_status_created_at_index');
        });

        Schema::table('destinations', function (Blueprint $table) {
            $table->index(['region', 'category'], 'destinations_region_category_index');
            $table->index(['latitude', 'longitude'], 'destinations_coordinates_index');
        });

        Schema::table('blogs', function (Blueprint $table) {
            $table->index(['status', 'publish_date'], 'blogs_status_publish_date_index');
            $table->index(['is_featured', 'publish_date'], 'blogs_featured_publish_date_index');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->index(['reviewable_type', 'reviewable_id'], 'reviews_reviewable_index');
            $table->index(['user_id', 'created_at'], 'reviews_user_created_at_index');
            $table->index('rating', 'reviews_rating_index');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['user_id', 'status'], 'bookings_user_status_index');
            $table->index(['bookable_type', 'bookable_id'], 'bookings_bookable_index');
            $table->index(['status', 'start_date'], 'bookings_status_start_date_index');
        });
    }

    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_status_start_date_index');
            $table->dropIndex('bookings_bookable_index');
            $table->dropIndex('bookings_user_status_index');
        });

        Schema::table('reviews', function (Blueprint $table) {
            $table->dropIndex('reviews_rating_index');
            $table->dropIndex('reviews_user_created_at_index');
            $table->dropIndex('reviews_reviewable_index');
        });

        Schema::table('blogs', function (Blueprint $table) {
            $table->dropIndex('blogs_featured_publish_date_index');
            $table->dropIndex('blogs_status_publish_date_index');
        });

        Schema::table('destinations', function (Blueprint $table) {
            $table->dropIndex('destinations_coordinates_index');
            $table->dropIndex('destinations_region_category_index');
        });

        Schema::table('tours', function (Blueprint $table) {
            $table->dropIndex('tours_status_created_at_index');
            $table->dropIndex('tours_professional_status_index');
            $table->dropIndex('tours_destination_featured_index');

            if (Schema::hasColumn('tours', 'status')) {
                $table->dropColumn('status');
            }
        });

        Schema::table('restaurants', function (Blueprint $table) {
            $table->dropIndex('restaurants_status_created_at_index');
            $table->dropIndex('restaurants_destination_cuisine_index');

            if (Schema::hasColumn('restaurants', 'status')) {
                $table->dropColumn('status');
            }
        });

        Schema::table('hotels', function (Blueprint $table) {
            $table->dropIndex('hotels_status_created_at_index');
            $table->dropIndex('hotels_destination_stars_index');

            if (Schema::hasColumn('hotels', 'status')) {
                $table->dropColumn('status');
            }
        });
    }
};
