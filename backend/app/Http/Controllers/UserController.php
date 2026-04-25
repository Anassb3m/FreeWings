<?php 

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class UserController extends Controller
{
    public function show()
    {
        $id = auth()->user()->id;
        $user = User::with(['reviews'])
            ->findOrFail($id);

        return response()->json([
            'user' => $user,
            'profile' => [
                'avatar' => $user->avatar,
                'joined_at' => $user->created_at->format('M Y'),
                'reviews_count' => $user->reviews->count()
            ]
        ]);
    }

    public function update(Request $request)
    {
        $id = auth()->user()->id;
        $user = User::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'avatar' => 'nullable|url',
        ]);

        $user->update($validated);

        return response()->json($user);
    }
}
