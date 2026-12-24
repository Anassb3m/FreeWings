<?php

// app/Http/Controllers/API/ModerationLogController.php

namespace App\Http\Controllers;

use App\Http\Resources\ModerationLogResource;
use App\Models\ModerationLog;
use Illuminate\Http\Request;

class ModerationLogController extends Controller
{
    public function index(Request $request)
    {
        $logs = ModerationLog::query()
            ->with('moderator')
            ->when($request->action_type, fn ($q, $action) => $q->where('action_type', $action))
            ->when($request->status, fn ($q, $status) => $q->where('status', $status))
            ->when($request->moderator_id, fn ($q) => $q->where('moderator_id', $request->moderator_id))
            ->when($request->date, fn ($q) => $q->whereDate('created_at', $request->date))
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return ModerationLogResource::collection($logs);
    }

    public function show($id)
    {
        return new ModerationLogResource(ModerationLog::with('moderator')->findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $log = ModerationLog::findOrFail($id);
        $log->update($request->validate([
            'notes' => 'sometimes|string', // Only allow notes update
        ]));

        return response()->json($log);
    }

    public function destroy($id)
    {
        ModerationLog::findOrFail($id)->delete();

        return response()->json(null, 204);
    }
}
