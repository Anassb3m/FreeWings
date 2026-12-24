<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreReviewRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return auth()->check();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'content' => 'required|string',
            'rating' => 'required|integer|between:1,5',
            'user_id' => 'required|exists:users,id',
            'reviewable_type' => 'required|in:App\Models\Destination,App\Models\Hotel,App\Models\Activity,App\Models\Tour',
            'reviewable_id' => 'required|integer',
        ];
    }
}
