<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private array $columns = [
        'destinations' => ['name', 'description', 'long_description', 'highlights'],
        'hotels' => ['name', 'description', 'long_description'],
        'tours' => ['title', 'description', 'meeting_point'],
    ];

    public function up(): void
    {
        foreach ($this->columns as $table => $columns) {
            foreach ($columns as $column) {
                if (! Schema::hasColumn($table, $column)) {
                    continue;
                }

                $this->wrapExistingValues($table, $column);
                $this->convertColumnToJsonWhenSupported($table, $column);
            }
        }
    }

    public function down(): void
    {
        foreach ($this->columns as $table => $columns) {
            foreach ($columns as $column) {
                if (! Schema::hasColumn($table, $column)) {
                    continue;
                }

                $this->unwrapToEnglish($table, $column);
            }
        }
    }

    private function wrapExistingValues(string $table, string $column): void
    {
        DB::table($table)
            ->whereNotNull($column)
            ->orderBy('id')
            ->select(['id', $column])
            ->chunk(200, function ($rows) use ($table, $column) {
                foreach ($rows as $row) {
                    $value = $row->{$column};
                    if ($this->looksLikeTranslation($value)) {
                        continue;
                    }

                    DB::table($table)
                        ->where('id', $row->id)
                        ->update([$column => json_encode(['en' => (string) $value], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]);
                }
            });
    }

    private function unwrapToEnglish(string $table, string $column): void
    {
        DB::table($table)
            ->whereNotNull($column)
            ->orderBy('id')
            ->select(['id', $column])
            ->chunk(200, function ($rows) use ($table, $column) {
                foreach ($rows as $row) {
                    $value = $row->{$column};
                    $decoded = is_string($value) ? json_decode($value, true) : null;

                    if (! is_array($decoded)) {
                        continue;
                    }

                    DB::table($table)
                        ->where('id', $row->id)
                        ->update([$column => $decoded['en'] ?? reset($decoded) ?: null]);
                }
            });
    }

    private function convertColumnToJsonWhenSupported(string $table, string $column): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'mysql') {
            DB::statement("ALTER TABLE `{$table}` MODIFY `{$column}` JSON NULL");
        } elseif ($driver === 'pgsql') {
            DB::statement("ALTER TABLE {$table} ALTER COLUMN {$column} TYPE jsonb USING {$column}::jsonb");
        }
    }

    private function looksLikeTranslation(mixed $value): bool
    {
        if (! is_string($value)) {
            return false;
        }

        $decoded = json_decode($value, true);

        return is_array($decoded) && array_key_exists('en', $decoded);
    }
};
