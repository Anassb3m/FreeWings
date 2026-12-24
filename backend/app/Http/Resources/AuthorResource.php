<?php

// app/Http/Resources/AuthorResource.php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;

class AuthorResource extends JsonResource
{
    public function toArray($request)
    {
        return [
            'id' => $this->id,
            'name' => $this->full_name,
            'credentials' => $this->when(
                $request->routeIs('authors.show'),
                $this->credentials
            ),
            'statistics' => $this->whenLoaded('stats', [
                'articles' => $this->stats->article_count,
                'followers' => $this->stats->follower_count,
            ]),
        ];
    }
}
