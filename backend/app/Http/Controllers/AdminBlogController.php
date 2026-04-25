<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Models\Blog;
use Illuminate\Http\Request;

class AdminBlogController extends Controller
{
    public function index()
    {
        return Blog::with(['author', 'tags'])
            ->filter(request(['status', 'category', 'author']))
            ->orderBy(request('sort', 'publish_date'), 'desc')
            ->paginate(15)
            ->through(function ($post) {
                return $post->append([
                    'read_time',
                    'engagement_metrics',
                    'seo_score'
                ]);
            });
    }

    public function store(Request $request)
    {
        $post = Blog::create([
            'title' => $request->title,
            'content' => $request->content,
            'author_id' => auth()->id(),
            'meta_description' => $request->meta_description,
            'publish_date' => $request->publish_date,
            'is_featured' => $request->boolean('is_featured')
        ]);

        $this->handleRelations($post, $request);
        return response()->json($post->load('media'), 201);
    }

    public function update(Request $request, Blog $post)
    {
        $post->update($request->only([
            'title', 'content', 
            'publish_date'
        ]));

        $this->handleRelations($post, $request);
        return response()->json($post->fresh()->load(['categories', 'tags']));
    }

    public function destroy(Blog $post)
    {
        $post->safeArchive();
        return response()->noContent();
    }

    private function handleRelations($post, $request)
    {
        if ($request->has('categories')) {
            $post->categories()->sync($request->categories);
        }

        if ($request->has('tags')) {
            $post->tags()->sync($request->tags);
        }

        if ($request->hasFile('featured_image')) {
            $post->clearMediaCollection('blog_images')
                ->addMediaFromRequest('featured_image')
                ->toMediaCollection('blog_images');
        }
    }
}
