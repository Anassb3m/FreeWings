<?php 

// app/Http/Controllers/API/ContactController.php
namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Models\ContactMessage;
use App\Notifications\NewContactMessage;
use Illuminate\Support\Facades\Notification;


class ContactController extends Controller
{
    public function submitContactForm(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255',
            'subject' => 'required|string|max:255',
            'message' => 'required|string|min:50|max:2000',
            'category' => 'required|in:general,support,business,other',
            'user_id' => 'nullable|exists:users,id',
            'attachments' => 'sometimes|array|max:3',
            'attachments.*' => 'file|max:2048'
        ]);

        $message = ContactMessage::create($validated);

        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $message->addMedia($file)->toMediaCollection('attachments');
            }
        }

        // Send notification to admin
        Notification::route('mail', config('services.admin_email'))
            ->notify(new NewContactMessage($message));

        return response()->json([
            'message' => 'Your submission has been received',
            'reference_id' => $message->id,
            'estimated_response_time' => '24-48 hours'
        ], 201);
    }

    public function getMessages(Request $request)
    {
        $messages = ContactMessage::query()
            ->when($request->status, fn($q) => $q->where('status', $request->status))
            ->when($request->category, fn($q) => $q->where('category', $request->category))
            ->orderBy('created_at', 'desc')
            ->paginate(20);

        return response()->json($messages);
    }
}
