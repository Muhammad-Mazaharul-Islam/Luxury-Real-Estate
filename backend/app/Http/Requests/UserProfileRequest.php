<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UserProfileRequest extends FormRequest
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
        $userId = auth()->id();

        return [
            'first_name' => 'sometimes|required|string|max:50',
            'last_name' => 'sometimes|required|string|max:50',
            'email' => 'sometimes|required|email|unique:users,email,' . $userId,
            'phone' => 'nullable|string|max:20',
            'date_of_birth' => 'nullable|date|before:today',
            'gender' => 'nullable|in:male,female,other',
            'address' => 'nullable|string|max:255',
            'city' => 'nullable|string|max:100',
            'state' => 'nullable|string|max:100',
            'country' => 'nullable|string|max:100',
            'postal_code' => 'nullable|string|max:20',
            'avatar' => 'nullable|image|mimes:jpeg,jpg,png|max:2048',
            'bio' => 'nullable|string|max:500',
            'website' => 'nullable|url|max:255',
            'linkedin_url' => 'nullable|url|max:255',
            'twitter_url' => 'nullable|url|max:255',
            
            // Preferences
            'email_notifications' => 'sometimes|boolean',
            'sms_notifications' => 'sometimes|boolean',
            'marketing_emails' => 'sometimes|boolean',
            'preferred_language' => 'sometimes|string|in:en,es,fr,de',
            'preferred_currency' => 'sometimes|string|in:USD,EUR,GBP',
            'timezone' => 'sometimes|string|max:50',
            'price_range_min' => 'sometimes|nullable|numeric|min:0',
            'price_range_max' => 'sometimes|nullable|numeric|gt:price_range_min',
            'preferred_property_types' => 'sometimes|array',
            'preferred_property_types.*' => 'string|in:house,apartment,condo,villa,penthouse,townhouse',
            'preferred_locations' => 'sometimes|array',
            'preferred_locations.*' => 'string|max:100',
            
            // Password change
            'current_password' => 'sometimes|required|string',
            'new_password' => 'sometimes|required|string|min:8|confirmed'
        ];
    }

    /**
     * Get custom error messages for validation rules.
     */
    public function messages(): array
    {
        return [
            'first_name.required' => 'First name is required.',
            'first_name.max' => 'First name cannot exceed 50 characters.',
            'last_name.required' => 'Last name is required.',
            'last_name.max' => 'Last name cannot exceed 50 characters.',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please provide a valid email address.',
            'email.unique' => 'This email address is already in use.',
            'phone.max' => 'Phone number cannot exceed 20 characters.',
            'date_of_birth.before' => 'Date of birth must be a date in the past.',
            'gender.in' => 'Please select a valid gender option.',
            'address.max' => 'Address cannot exceed 255 characters.',
            'city.max' => 'City name cannot exceed 100 characters.',
            'state.max' => 'State name cannot exceed 100 characters.',
            'country.max' => 'Country name cannot exceed 100 characters.',
            'postal_code.max' => 'Postal code cannot exceed 20 characters.',
            'avatar.image' => 'Avatar must be an image file.',
            'avatar.mimes' => 'Avatar must be a JPEG, JPG, or PNG file.',
            'avatar.max' => 'Avatar size cannot exceed 2MB.',
            'bio.max' => 'Bio cannot exceed 500 characters.',
            'website.url' => 'Please provide a valid website URL.',
            'website.max' => 'Website URL cannot exceed 255 characters.',
            'linkedin_url.url' => 'Please provide a valid LinkedIn URL.',
            'linkedin_url.max' => 'LinkedIn URL cannot exceed 255 characters.',
            'twitter_url.url' => 'Please provide a valid Twitter URL.',
            'twitter_url.max' => 'Twitter URL cannot exceed 255 characters.',
            'preferred_language.in' => 'Please select a valid language.',
            'preferred_currency.in' => 'Please select a valid currency.',
            'price_range_min.min' => 'Minimum price cannot be negative.',
            'price_range_max.gt' => 'Maximum price must be greater than minimum price.',
            'preferred_property_types.*.in' => 'Please select valid property types.',
            'preferred_locations.*.max' => 'Location names cannot exceed 100 characters.',
            'current_password.required' => 'Current password is required.',
            'new_password.required' => 'New password is required.',
            'new_password.min' => 'New password must be at least 8 characters.',
            'new_password.confirmed' => 'Password confirmation does not match.'
        ];
    }

    /**
     * Get custom attribute names for error messages.
     */
    public function attributes(): array
    {
        return [
            'first_name' => 'first name',
            'last_name' => 'last name',
            'email' => 'email address',
            'phone' => 'phone number',
            'date_of_birth' => 'date of birth',
            'postal_code' => 'postal code',
            'linkedin_url' => 'LinkedIn URL',
            'twitter_url' => 'Twitter URL',
            'email_notifications' => 'email notifications',
            'sms_notifications' => 'SMS notifications',
            'marketing_emails' => 'marketing emails',
            'preferred_language' => 'preferred language',
            'preferred_currency' => 'preferred currency',
            'price_range_min' => 'minimum price range',
            'price_range_max' => 'maximum price range',
            'preferred_property_types' => 'preferred property types',
            'preferred_locations' => 'preferred locations',
            'current_password' => 'current password',
            'new_password' => 'new password'
        ];
    }
}
