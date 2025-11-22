<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PropertyRequest extends FormRequest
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
     */
    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');
        $required = $isUpdate ? 'sometimes' : 'required';

        return [
            'name' => $required . '|string|max:255',
            'description' => $required . '|string',
            'location' => $required . '|string|max:255',
            'address' => $required . '|string|max:500',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'price' => $required . '|numeric|min:0',
            'bedrooms' => 'nullable|integer|min:0|max:50',
            'bathrooms' => 'nullable|numeric|min:0|max:50',
            'sqft' => 'nullable|integer|min:0',
            'lot_size' => 'nullable|integer|min:0',
            'year_built' => 'nullable|integer|min:1800|max:' . (date('Y') + 5),
            'property_type' => $required . '|in:house,condo,townhouse,villa,penthouse,apartment',
            'category_id' => $required . '|exists:property_categories,id',
            'amenities' => 'nullable|array',
            'features' => 'nullable|array',
            'is_featured' => 'boolean',
            'is_available_for_viewing' => 'boolean',
            'status' => 'sometimes|in:active,inactive,sold,rented',
            'virtual_tour_url' => 'nullable|url'
        ];
    }

    /**
     * Get custom messages for validator errors.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Property name is required',
            'description.required' => 'Property description is required',
            'location.required' => 'Property location is required',
            'address.required' => 'Property address is required',
            'price.required' => 'Property price is required',
            'price.numeric' => 'Price must be a valid number',
            'price.min' => 'Price cannot be negative',
            'property_type.required' => 'Property type is required',
            'property_type.in' => 'Property type must be one of: house, condo, townhouse, villa, penthouse, apartment',
            'category_id.required' => 'Property category is required',
            'category_id.exists' => 'Selected category does not exist',
            'latitude.between' => 'Latitude must be between -90 and 90',
            'longitude.between' => 'Longitude must be between -180 and 180',
            'year_built.min' => 'Year built cannot be before 1800',
            'year_built.max' => 'Year built cannot be in the future'
        ];
    }
}
