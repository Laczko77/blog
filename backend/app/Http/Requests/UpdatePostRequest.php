<?php

namespace App\Http\Requests;

use App\Models\Post;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UpdatePostRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->filled('slug') && is_string($this->input('slug'))) {
            $this->merge([
                'slug' => Str::slug($this->input('slug')),
            ]);
        }

        if ($this->boolean('tags_submitted') && ! $this->has('tags')) {
            $this->merge([
                'tags' => [],
            ]);
        }
    }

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
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'slug' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('posts', 'slug')->ignore($this->route('post')),
            ],
            'body' => ['sometimes', 'required', 'string'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['integer', 'exists:tags,id'],
            'status' => ['sometimes', Rule::in([Post::STATUS_DRAFT, Post::STATUS_PUBLISHED])],
            'cover_image' => ['nullable', 'image', 'mimes:jpg,png,webp', 'max:2048'],
            'remove_cover_image' => ['nullable', 'boolean'],
        ];
    }
}
