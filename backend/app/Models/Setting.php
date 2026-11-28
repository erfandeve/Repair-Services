<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Setting extends Model {
    protected $guarded = [];
    protected $casts = ['payload' => 'array'];
    public static function payload(): array {
        return optional(static::first())->payload ?? [];
    }
}
