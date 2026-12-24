<?php

namespace App\Console\Commands;

use App\Models\Destination;
use App\Models\Hotel;
use App\Models\Tour;
use App\Services\DiscoveryDocumentFactory;
use Illuminate\Console\Command;
use Meilisearch\Client;
use Throwable;

class ReindexDiscovery extends Command
{
    protected $signature = 'discovery:reindex {--flush : Delete existing marketplace discovery documents first} {--chunk=200 : Models to index per batch}';

    protected $description = 'Rebuild the unified Meilisearch marketplace discovery index.';

    public function handle(DiscoveryDocumentFactory $documents): int
    {
        try {
            $index = (new Client(
                (string) config('discovery.meilisearch.host'),
                config('discovery.meilisearch.key') ?: null
            ))->index((string) config('discovery.meilisearch.index'));

            $this->configureIndex($index);

            if ($this->option('flush')) {
                $index->deleteAllDocuments();
                $this->info('Existing discovery documents queued for deletion.');
            }

            $counts = [
                'destinations' => $this->indexDestinations($index, $documents),
                'hotels' => $this->indexHotels($index, $documents),
                'tours' => $this->indexTours($index, $documents),
            ];

            $this->components->info(sprintf(
                'Discovery reindex queued: %d destinations, %d hotels, %d tours.',
                $counts['destinations'],
                $counts['hotels'],
                $counts['tours'],
            ));

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->components->error('Discovery reindex failed: '.$e->getMessage());

            return self::FAILURE;
        }
    }

    private function configureIndex($index): void
    {
        $index->updateSearchableAttributes([
            'title',
            'name',
            'description',
            'long_description',
            'region',
            'destination_name',
            'category',
            'highlights',
            'activities',
            'amenities',
            'address',
            'meeting_point',
            'stars',
            'duration_days',
        ]);

        $index->updateFilterableAttributes([
            'type',
            'id',
            'destination_id',
            'professional_id',
            'region',
            'category',
            'status',
            'is_available',
            'price',
            'rating',
            'stars',
            'amenities',
            'amenity_count',
            'duration_days',
            '_geo',
        ]);

        $index->updateSortableAttributes([
            'price',
            'rating',
            'stars',
            'duration_days',
            'created_at',
            '_geo',
        ]);

        $index->updateRankingRules([
            'words',
            'typo',
            'proximity',
            'attribute',
            'sort',
            'exactness',
        ]);

        $index->updateSynonyms([
            'riad' => ['ryad', 'guesthouse', 'boutique hotel', 'dar'],
            'medina' => ['old town', 'souq', 'souk', 'kasbah'],
            'desert' => ['sahara', 'erg', 'dunes', 'camp'],
            'hammam' => ['spa', 'wellness', 'bathhouse'],
            'guide' => ['tour', 'experience', 'walk'],
        ]);

        $index->updateDisplayedAttributes([
            'id',
            'type',
            'title',
            'name',
            'route',
            'price',
            'rating',
            'stars',
            'region',
            'category',
            'duration_days',
            'image_url',
            '_geo',
        ]);
    }

    private function indexDestinations($index, DiscoveryDocumentFactory $documents): int
    {
        $count = 0;
        $this->destinationQuery()->chunkById($this->chunkSize(), function ($destinations) use ($index, $documents, &$count) {
            $payload = $destinations->map(fn (Destination $destination) => $documents->destination($destination))->all();
            $index->addDocuments($payload, 'uid');
            $count += count($payload);
        });

        return $count;
    }

    private function indexHotels($index, DiscoveryDocumentFactory $documents): int
    {
        $count = 0;
        $this->hotelQuery()->chunkById($this->chunkSize(), function ($hotels) use ($index, $documents, &$count) {
            $payload = $hotels->map(fn (Hotel $hotel) => $documents->hotel($hotel))->all();
            $index->addDocuments($payload, 'uid');
            $count += count($payload);
        });

        return $count;
    }

    private function indexTours($index, DiscoveryDocumentFactory $documents): int
    {
        $count = 0;
        $this->tourQuery()->chunkById($this->chunkSize(), function ($tours) use ($index, $documents, &$count) {
            $payload = $tours->map(fn (Tour $tour) => $documents->tour($tour))->all();
            $index->addDocuments($payload, 'uid');
            $count += count($payload);
        });

        return $count;
    }

    private function destinationQuery()
    {
        return Destination::query()->withAvg('reviews', 'rating')->withCount('reviews');
    }

    private function hotelQuery()
    {
        return Hotel::query()
            ->publiclyVisible()
            ->with(['destination'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->whereNotNull('latitude')
            ->whereNotNull('longitude');
    }

    private function tourQuery()
    {
        return Tour::query()
            ->publiclyVisible()
            ->with(['destination', 'professional'])
            ->withAvg('reviews', 'rating')
            ->withCount('reviews')
            ->whereNotNull('latitude')
            ->whereNotNull('longitude');
    }

    private function chunkSize(): int
    {
        return max(50, (int) $this->option('chunk'));
    }
}
