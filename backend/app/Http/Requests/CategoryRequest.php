<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CategoryRequest extends FormRequest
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
        $categoryId = $this->route('category') ? $this->route('category') : null;

        return [
            'name' => [
                'required',
                'string',
                'max:100',
                'unique:property_categories,name' . ($categoryId ? ',' . $categoryId : '')
            ],
            'description' => 'nullable|string|max:500',
            'icon' => 'nullable|image|mimes:jpeg,jpg,png,svg|max:2048',
            'color' => 'nullable|string|regex:/^#([0-9A-F]{3}){1,2}$/i',
            'is_active' => 'boolean',
            'sort_order' => 'nullable|integer|min:0'
        ];
    }

    /**
     * Get custom error messages for validation rules.
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Category name is required.',
            'name.unique' => 'This category name already exists.',
            'name.max' => 'Category name cannot exceed 100 characters.',
            'description.max' => 'Description cannot exceed 500 characters.',
            'icon.image' => 'Icon must be an image file.',
            'icon.mimes' => 'Icon must be a JPEG, JPG, PNG, or SVG file.',
            'icon.max' => 'Icon size cannot exceed 2MB.',
            'color.regex' => 'Color must be a valid hex color code (e.g., #FF0000).',
            'sort_order.integer' => 'Sort order must be a number.',
            'sort_order.min' => 'Sort order must be 0 or greater.'
        ];
    }
}
