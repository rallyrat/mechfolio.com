<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;

class ChecklistTemplate extends Model
{
    use HasFactory;

    protected $fillable = ['name', 'is_active', 'version'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function items(): HasMany
    {
        return $this->hasMany(ChecklistTemplateItem::class)->orderBy('position');
    }

    /** The one list that new service jobs get. The database allows no second one. */
    public static function inUse(): ?self
    {
        return self::query()->where('is_active', true)->with('items')->first();
    }

    /** Use this list for new service jobs, instead of the one in use now. */
    public function putInUse(): void
    {
        DB::transaction(function () {
            // One at a time, so that two managers choosing at once end with one list in use.
            DB::select("select pg_advisory_xact_lock(hashtext('checklist_templates.in_use'))");
            self::query()->where('is_active', true)->whereKeyNot($this->id)->update(['is_active' => false]);
            $this->save();
            // Not through save(): this copy may still say "in use" after someone else chose another list.
            self::query()->whereKey($this->id)->update(['is_active' => true]);
            $this->refresh();
        });
    }
}
