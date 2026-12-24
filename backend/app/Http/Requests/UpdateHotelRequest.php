<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateHotelRequest extends FormRequest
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
            'name' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'destination_id' => 'sometimes|exists:destinations,id',
            'stars' => 'sometimes|integer|between:1,5',
            'price_range' => 'sometimes|string|max:50',
            'address' => 'sometimes|string',
            'amenities' => 'nullable|array',
            'image_url' => 'nullable|url',
        ];
    }
}
