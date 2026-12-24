<?php

namespace App\Http\Controllers;

use App\Http\Resources\BlogResource;
use App\Models\Blog;
use App\Support\HtmlSanitizer;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class AdminBlogController extends Controller
{
    public function index()
    {
        $sort = $this->safeSort(request('sort', 'created_at'), ['created_at', 'publish_date', 'title', 'status']);

        $blogs = Blog::with(['author', 'tags', 'categories'])
            ->filter(request(['status', 'category', 'author']))
            ->orderBy($sort, 'desc')
            ->paginate(15);

        return BlogResource::collection($blogs);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'required|string',
            'category' => 'nullable|string|max:255',
            'status' => 'sometimes|in:draft,published,archived',
            'publish_date' => 'nullable|date',
            'is_featured' => 'sometimes|boolean',
            'meta_description' => 'nullable|string|max:500',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'categories' => 'sometimes|array',
            'categories.*' => 'exists:categories,id',
            'tags' => 'sometimes|array',
            'tags.*' => 'exists:tags,id',
        ]);

        $validated['author_id'] = auth()->id();
        $validated['content'] = HtmlSanitizer::clean($validated['content']);
        $blogData = Arr::except($this->normalizeImageUrls($validated), ['categories', 'tags']);
        $post = Blog::create($blogData);

        if ($request->has('categories')) {
            $post->categories()->sync($request->categories);
        }

        if ($request->has('tags')) {
            $post->tags()->sync($request->tags);
        }

        return (new BlogResource($post->load(['author', 'tags', 'categories'])))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Blog $blog)
    {
        return new BlogResource($blog->load(['author', 'tags', 'categories']));
    }

    public function update(Request $request, Blog $blog)
    {
        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'content' => 'sometimes|string',
            'category' => 'nullable|string|max:255',
            'status' => 'sometimes|in:draft,published,archived',
            'publish_date' => 'nullable|date',
            'is_featured' => 'sometimes|boolean',
            'meta_description' => 'nullable|string|max:500',
            'image_url' => 'nullable|url',
            'image_urls' => 'nullable|array',
            'image_urls.*' => 'url',
            'categories' => 'sometimes|array',
            'categories.*' => 'exists:categories,id',
            'tags' => 'sometimes|array',
            'tags.*' => 'exists:tags,id',
        ]);

        if (array_key_exists('content', $validated)) {
            $validated['content'] = HtmlSanitizer::clean($validated['content']);
        }

        $blogData = Arr::except($this->normalizeImageUrls($validated), ['categories', 'tags']);
        $blog->update($blogData);

        if ($request->has('categories')) {
            $blog->categories()->sync($request->categories);
        }

        if ($request->has('tags')) {
            $blog->tags()->sync($request->tags);
        }

        return new BlogResource($blog->fresh()->load(['author', 'tags', 'categories']));
    }

    public function destroy(Blog $blog)
    {
        $blog->delete();

        return response()->noContent();
    }
}
