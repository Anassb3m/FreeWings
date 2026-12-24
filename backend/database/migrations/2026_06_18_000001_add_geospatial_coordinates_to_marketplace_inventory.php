<?php

use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Tour;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hotels', function (Blueprint $table) {
            if (! Schema::hasColumn('hotels', 'latitude')) {
                $table->decimal('latitude', 10, 7)->nullable()->after('address');
            }

            if (! Schema::hasColumn('hotels', 'longitude')) {
                $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            }

            $table->index(['latitude', 'longitude'], 'hotels_coordinates_index');
        });

        Schema::table('tours', function (Blueprint $table) {
            if (! Schema::hasColumn('tours', 'latitude')) {
                $table->decimal('latitude', 10, 7)->nullable()->after('meeting_point');
            }

            if (! Schema::hasColumn('tours', 'longitude')) {
                $table->decimal('longitude', 10, 7)->nullable()->after('latitude');
            }

            $table->index(['latitude', 'longitude'], 'tours_coordinates_index');
        });

        $destinations = Destination::query()
            ->select(['id', 'latitude', 'longitude'])
            ->get()
            ->keyBy('id');

        Hotel::query()
            ->select(['id', 'destination_id'])
            ->whereNull('latitude')
            ->orWhereNull('longitude')
            ->get()
            ->each(function (Hotel $hotel) use ($destinations) {
                $destination = $destinations->get($hotel->destination_id);
                if (! $destination) {
                    return;
                }

                $hotel->forceFill([
                    'latitude' => $destination->latitude,
                    'longitude' => $destination->longitude,
                ])->save();
            });

        Tour::query()
            ->select(['id', 'destination_id'])
            ->whereNull('latitude')
            ->orWhereNull('longitude')
            ->get()
            ->each(function (Tour $tour) use ($destinations) {
                $destination = $destinations->get($tour->destination_id);
                if (! $destination) {
                    return;
                }

                $tour->forceFill([
                    'latitude' => $destination->latitude,
                    'longitude' => $destination->longitude,
                ])->save();
            });
    }

    public function down(): void
    {
        Schema::table('tours', function (Blueprint $table) {
            $table->dropIndex('tours_coordinates_index');

            if (Schema::hasColumn('tours', 'longitude')) {
                $table->dropColumn('longitude');
            }

            if (Schema::hasColumn('tours', 'latitude')) {
                $table->dropColumn('latitude');
            }
        });

        Schema::table('hotels', function (Blueprint $table) {
            $table->dropIndex('hotels_coordinates_index');

            if (Schema::hasColumn('hotels', 'longitude')) {
                $table->dropColumn('longitude');
            }

            if (Schema::hasColumn('hotels', 'latitude')) {
                $table->dropColumn('latitude');
            }
        });
    }
};
