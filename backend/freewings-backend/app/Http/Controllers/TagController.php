<?php

// app/Http/Controllers/API/TagController.php
namespace App\Http\Controllers;

use App\Models\Tag;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class TagController extends Controller
{
    public function index(Request $request)
    {
        $tags = Tag::query()
            ->when($request->type, fn($q) => $q->where('tag_type', $request->type))
            ->when($request->search, fn($q) => $q->where('name', 'LIKE', "%{$request->search}%"))
            ->withCount('blogs')
            ->orderBy('name')
            ->paginate(15);

        return response()->json($tags);
    }

    public function show($id)
    {
        return response()->json(
            Tag::with(['blogs', 'relatedTags'])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:40|unique:tags',
            'tag_type' => 'required|in:category,topic,location',
            'description' => 'nullable|string'
        ]);

        return response()->json(Tag::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $tag = Tag::findOrFail($id);
        $tag->update($request->validate([
            'name' => 'sometimes|string|max:40|unique:tags,name,'.$id,
            'description' => 'nullable|string'
        ]));
        return response()->json($tag);
    }

    public function destroy($id)
    {
        Tag::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
