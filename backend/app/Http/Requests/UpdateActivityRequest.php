<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateActivityRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return auth()->check() && auth()->user()->isAdmin();
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'destination_id' => 'sometimes|exists:destinations,id',
            'category' => 'nullable|string|max:255',
            'difficulty_level' => 'nullable|string|max:255',
            'price' => 'nullable|numeric|min:0',
            'base_price' => 'nullable|numeric|min:0',
            'duration_minutes' => 'nullable|integer|min:1',
            'capacity' => 'nullable|integer|min:1',
            'equipment_requirements' => 'nullable|string',
            'status' => 'sometimes|in:active,inactive',
            'image_url' => 'nullable|url',
        ];
    }
}
