<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** With several lists switched on, new service jobs got the oldest. Keep that one, then allow only one. */
    public function up(): void
    {
        DB::update('UPDATE checklist_templates SET is_active = false, updated_at = now()
            WHERE is_active AND id <> (SELECT min(id) FROM checklist_templates WHERE is_active)');
        DB::statement('CREATE UNIQUE INDEX checklist_templates_one_in_use ON checklist_templates (is_active) WHERE is_active');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS checklist_templates_one_in_use');
    }
};
