<?php

// app/Http/Controllers/API/BlogController.php

namespace App\Http\Controllers;

use App\Http\Resources\BlogResource;
use App\Models\Blog;
use App\Support\HtmlSanitizer;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Http\Request;

class BlogController extends Controller
{
    public function index(Request $request)
    {
        try {
            $validated = $request->validate([
                'author_id' => ['sometimes', 'exists:users,id'],
                'category' => ['sometimes', 'string', 'max:255'],
                'tag' => ['sometimes', 'string', 'max:255'],
                'per_page' => ['sometimes', 'integer', 'between:1,60'],
            ]);
            $perPage = $validated['per_page'] ?? 10;

            $blogs = Blog::query()
                ->published()
                ->with(['author', 'tags'])
                ->when($request->filled('author_id'), fn ($q) => $q->where('author_id', $validated['author_id']))
                ->when($request->filled('category'), fn ($q) => $q->where('category', $validated['category']))
                ->when($request->filled('tag'), fn ($q) => $q->whereHas('tags', fn ($tagQuery) => $tagQuery->where('name', $validated['tag'])))
                ->orderBy('created_at', 'desc')
                ->paginate($perPage);

            return BlogResource::collection($blogs);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve blogs');
        }
    }

    public function show($id)
    {
        try {
            $blog = Blog::query()
                ->published()
                ->with([
                    'author.profile',
                    'tags',
                    'categories',
                ])
                ->where(function ($lookup) use ($id) {
                    $lookup->where('slug', $id);
                    if (\Illuminate\Support\Str::isUuid($id)) {
                        $lookup->orWhere('id', $id);
                    }
                })
                ->firstOrFail();

            return new BlogResource($blog);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Blog not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve blog');
        }
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'title' => 'required|string|max:255',
                'content' => 'required|string',
                'author_id' => 'required|exists:users,id',
                'category' => 'nullable|string|max:255',
                'status' => 'sometimes|in:draft,published,archived',
                'publish_date' => 'nullable|date',
                'is_featured' => 'sometimes|boolean',
                'meta_description' => 'nullable|string|max:500',
                'image_url' => 'nullable|url',
                'tags' => 'sometimes|array',
                'tags.*' => 'exists:tags,id',
            ]);

            $validated['content'] = HtmlSanitizer::clean($validated['content']);
            $blog = Blog::create($validated);
            $blog->tags()->sync($request->tags ?? []);

            return (new BlogResource($blog->load(['author', 'tags'])))
                ->response()
                ->setStatusCode(201);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to create blog');
        }
    }

    public function update(Request $request, $id)
    {
        try {
            $blog = Blog::findOrFail($id);

            $validated = $request->validate([
                'title' => 'sometimes|string|max:255',
                'content' => 'sometimes|string',
                'category' => 'nullable|string|max:255',
                'status' => 'sometimes|in:draft,published,archived',
                'publish_date' => 'nullable|date',
                'is_featured' => 'sometimes|boolean',
                'meta_description' => 'nullable|string|max:500',
                'image_url' => 'nullable|url',
                'tags' => 'sometimes|array',
                'tags.*' => 'exists:tags,id',
            ]);

            if (array_key_exists('content', $validated)) {
                $validated['content'] = HtmlSanitizer::clean($validated['content']);
            }

            $blog->update($validated);
            if ($request->has('tags')) {
                $blog->tags()->sync($request->tags);
            }

            return new BlogResource($blog->load(['author', 'tags']));
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Blog not found',
            ], 404);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to update blog');
        }
    }

    public function destroy($id)
    {
        try {
            $blog = Blog::findOrFail($id);
            $blog->delete();

            return response()->json(null, 204);
        } catch (ModelNotFoundException $e) {
            return response()->json([
                'message' => 'Blog not found',
            ], 404);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to delete blog');
        }
    }

    public function latest()
    {
        try {
            $validated = request()->validate([
                'limit' => ['sometimes', 'integer', 'between:1,12'],
            ]);
            $limit = $validated['limit'] ?? 3;

            $blogs = Blog::query()
                ->published()
                ->with(['author'])
                ->orderBy('created_at', 'desc')
                ->paginate($limit);

            return BlogResource::collection($blogs);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            return $this->serverErrorResponse($e, 'Failed to retrieve latest blogs');
        }
    }
}
