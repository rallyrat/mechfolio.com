<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('reminder_deliveries', function (Blueprint $table) {
            $table->unsignedSmallInteger('attempts')->default(0);
            $table->timestamp('next_attempt_at')->nullable();
            $table->timestamp('dismissed_at')->nullable();
        });

        // Reminders used to be set aside for good when they fell due while sending was off. They now wait.
        DB::table('reminder_deliveries')
            ->where('status', 'needs_attention')
            ->where('failure_reason', 'Automatic sending disabled.')
            ->update(['status' => 'pending', 'failure_reason' => null, 'claimed_at' => null]);
    }

    public function down(): void
    {
        Schema::table('reminder_deliveries', function (Blueprint $table) {
            $table->dropColumn(['attempts', 'next_attempt_at', 'dismissed_at']);
        });
    }
};
