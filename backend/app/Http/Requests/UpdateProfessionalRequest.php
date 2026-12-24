<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfessionalRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $professional = $this->route('professional');

        return auth()->check() && (auth()->id() === $professional->user_id || auth()->user()->isAdmin());
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'company_name' => 'sometimes|string|max:255',
            'type' => 'sometimes|string|max:255',
            'license_number' => 'nullable|string|max:255',
            'verification_status' => 'sometimes|in:pending,verified,rejected',
            'schedule' => 'nullable|array',
        ];
    }
}
