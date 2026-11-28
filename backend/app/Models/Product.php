<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Product extends Model {
    protected $guarded = [];
    protected $casts = [
        'specs' => 'array', 'images' => 'array',
        'is_featured' => 'boolean', 'is_active' => 'boolean',
        'price' => 'integer', 'discount_price' => 'integer',
        'stock' => 'integer', 'sold' => 'integer', 'rating' => 'float',
    ];
    public function category() { return $this->belongsTo(ProductCategory::class, 'category_id'); }
}
