<?php 

// app/Http/Controllers/API/ModerationLogController.php
namespace App\Http\Controllers;

use App\Models\ModerationLog;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class ModerationLogController extends Controller
{
    public function index(Request $request)
    {
        $logs = ModerationLog::query()
            ->with(['moderator', 'target'])
            ->when($request->action, fn($q) => $q->where('action', $request->action))
            ->when($request->moderator_id, fn($q) => $q->where('moderator_id', $request->moderator_id))
            ->when($request->date, fn($q) => $q->whereDate('created_at', $request->date))
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json($logs);
    }

    public function show($id)
    {
        return response()->json(
            ModerationLog::with([
                'moderator.roles',
                'target.comments',
                'relatedActions'
            ])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'action' => 'required|in:approved,rejected,edited,flagged',
            'moderator_id' => 'required|exists:users,id',
            'target_type' => 'required|in:Blog,Comment,User',
            'target_id' => 'required|integer',
            'notes' => 'nullable|string'
        ]);

        return response()->json(ModerationLog::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $log = ModerationLog::findOrFail($id);
        $log->update($request->validate([
            'notes' => 'sometimes|string' // Only allow notes update
        ]));
        return response()->json($log);
    }

    public function destroy($id)
    {
        ModerationLog::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
