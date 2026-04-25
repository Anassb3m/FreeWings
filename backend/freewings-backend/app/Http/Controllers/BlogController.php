<?php 

// app/Http/Controllers/API/BlogController.php
namespace App\Http\Controllers;

use App\Models\Blog;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class BlogController extends Controller
{
    public function index(Request $request)
    {
        $blogs = Blog::query()
            ->with(['user'])
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->author_id, fn($q) => $q->where('user_id', $request->author_id))
            ->when($request->tag, fn($q) => $q->whereHas('tags', fn($q) => $q->where('name', $request->tag)))
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json($blogs);
    }

    public function show($id)
    {
        return response()->json(
            Blog::with([
                'user.profile',
                'tags',
            ])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'content' => 'required|string',
            'author_id' => 'required|exists:users,id',
            'status' => 'required|in:draft,published,archived',
            'tags' => 'sometimes|array',
            'tags.*' => 'exists:tags,id'
        ]);

        $blog = Blog::create($validated);
        $blog->tags()->sync($request->tags ?? []);
        
        return response()->json($blog, 201);
    }

    public function update(Request $request, $id)
    {
        $blog = Blog::findOrFail($id);
        $blog->update($request->all());
        if($request->has('tags')) {
            $blog->tags()->sync($request->tags);
        }
        return response()->json($blog);
    }

    public function destroy($id)
    {
        Blog::findOrFail($id)->delete();
        return response()->json(null, 204);
    }

    public function latest()
    {
        $blogs = Blog::orderBy('created_at', 'desc')
            ->paginate(request('limit', 3));
        
        return response()->json([
            'success' => true,
            'data' => $blogs
        ]);
    }

}
