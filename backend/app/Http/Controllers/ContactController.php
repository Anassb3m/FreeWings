<?php

namespace App\Http\Controllers;

use App\Http\Resources\ContactMessageResource;
use App\Models\ContactMessage;
use Illuminate\Http\Request;

class ContactController extends Controller
{
    public function submitContactForm(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'subject' => 'required|string|max:255',
            'message' => 'required|string|min:10|max:5000',
            'category' => 'required|in:general,support,business,other',
        ]);

        $validated['user_id'] = auth()->id(); // optional, null for guests
        $validated['priority'] = $this->priorityForCategory($validated['category']);

        $message = ContactMessage::create($validated);

        return response()->json([
            'message' => 'Your message has been received. We will respond within 24-48 hours.',
            'reference_id' => $message->id,
            'estimated_response_time' => '24-48 hours',
        ], 201);
    }

    public function getMessages(Request $request)
    {
        $messages = ContactMessage::query()
            ->with('user')
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->when($request->category, fn ($q) => $q->where('category', $request->category))
            ->when($request->priority, fn ($q) => $q->where('priority', $request->priority))
            ->orderBy('created_at', 'desc')
            ->paginate((int) $request->integer('per_page', 20));

        return ContactMessageResource::collection($messages);
    }

    public function updateMessage(Request $request, string $id)
    {
        $validated = $request->validate([
            'status' => 'sometimes|in:new,in_progress,resolved,archived',
            'priority' => 'sometimes|in:low,normal,high',
        ]);

        $message = ContactMessage::findOrFail($id);
        $previousStatus = $message->status;

        if (($validated['status'] ?? null) === ContactMessage::STATUS_RESOLVED && $previousStatus !== ContactMessage::STATUS_RESOLVED) {
            $validated['resolved_at'] = now();
        }

        if (($validated['status'] ?? null) !== ContactMessage::STATUS_RESOLVED && array_key_exists('status', $validated)) {
            $validated['resolved_at'] = null;
        }

        $message->update($validated);

        $this->auditAdminAction(
            $request,
            'contact_message_update',
            $message,
            $message->status,
            'Updated support message triage state'
        );

        return new ContactMessageResource($message->fresh()->load('user'));
    }

    private function priorityForCategory(string $category): string
    {
        return match ($category) {
            'support', 'business' => ContactMessage::PRIORITY_HIGH,
            default => ContactMessage::PRIORITY_NORMAL,
        };
    }
}
