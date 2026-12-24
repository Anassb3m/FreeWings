<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreTourRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'destination_id' => 'required|exists:destinations,id',
            'professional_id' => 'nullable|exists:professionals,id',
            'price' => 'required|numeric|min:0',
            'duration' => 'required|integer|min:1',
            'capacity' => 'required|integer|min:1',
            'meeting_point' => 'required|string|max:255',
            'image_url' => 'nullable|url',
        ];
    }
}
