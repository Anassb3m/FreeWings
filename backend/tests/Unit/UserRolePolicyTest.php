<?php

namespace Tests\Unit;

use App\Models\Blog;
use App\Models\Destination;
use App\Models\Professional;
use App\Models\Tour;
use App\Models\User;
use App\Policies\BlogPolicy;
use App\Policies\DestinationPolicy;
use App\Policies\TourPolicy;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserRolePolicyTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_role_helpers_match_role_column(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $professional = User::factory()->create(['role' => 'professional']);
        $traveler = User::factory()->create(['role' => 'traveler']);

        $this->assertTrue($admin->isAdmin());
        $this->assertTrue($professional->isProfessional());
        $this->assertTrue($traveler->isTraveler());
    }

    public function test_admin_can_manage_destinations_using_role_column(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $traveler = User::factory()->create(['role' => 'traveler']);
        $destination = Destination::create([
            'name' => 'Rabat',
            'description' => 'Capital city with coastal heritage.',
            'region' => 'Rabat-Sale-Kenitra',
            'latitude' => 34.0209,
            'longitude' => -6.8416,
            'image_urls' => [],
        ]);

        $policy = new DestinationPolicy;

        $this->assertTrue($policy->update($admin, $destination));
        $this->assertFalse($policy->update($traveler, $destination));
    }

    public function test_blog_author_and_admin_can_update_blog(): void
    {
        $author = User::factory()->create(['role' => 'traveler']);
        $admin = User::factory()->create(['role' => 'admin']);
        $otherUser = User::factory()->create(['role' => 'traveler']);
        $blog = Blog::create([
            'author_id' => $author->id,
            'title' => 'A Better Way Through Fes',
            'slug' => 'better-way-through-fes',
            'content' => 'Long-form travel guidance.',
            'status' => 'draft',
        ]);

        $policy = new BlogPolicy;

        $this->assertTrue($policy->update($author, $blog));
        $this->assertTrue($policy->update($admin, $blog));
        $this->assertFalse($policy->update($otherUser, $blog));
    }

    public function test_professional_can_manage_only_own_tours(): void
    {
        $owner = User::factory()->create(['role' => 'professional']);
        $other = User::factory()->create(['role' => 'professional']);
        $admin = User::factory()->create(['role' => 'admin']);

        $ownerProfile = Professional::create([
            'user_id' => $owner->id,
            'company_name' => 'Atlas Guides',
            'professional_type' => 'guide',
        ]);
        $otherProfile = Professional::create([
            'user_id' => $other->id,
            'company_name' => 'Medina Walks',
            'professional_type' => 'guide',
        ]);
        $destination = Destination::create([
            'name' => 'Imlil',
            'description' => 'Mountain village and trailhead.',
            'region' => 'Marrakech-Safi',
            'latitude' => 31.1359,
            'longitude' => -7.9185,
            'image_urls' => [],
        ]);
        $tour = Tour::create([
            'destination_id' => $destination->id,
            'professional_id' => $ownerProfile->id,
            'title' => 'Atlas Day Trek',
            'description' => 'Guided mountain experience.',
            'price' => 900,
            'duration' => 1,
        ]);

        $owner->setRelation('professional', $ownerProfile);
        $other->setRelation('professional', $otherProfile);
        $policy = new TourPolicy;

        $this->assertTrue($policy->update($owner, $tour));
        $this->assertTrue($policy->update($admin, $tour));
        $this->assertFalse($policy->update($other, $tour));
    }
}
