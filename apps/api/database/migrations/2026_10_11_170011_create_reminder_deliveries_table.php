<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reminder_deliveries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_schedule_id')->constrained('service_schedules')->restrictOnDelete();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->foreignId('client_id')->constrained('clients')->restrictOnDelete();
            $table->string('recipient_email');
            $table->date('due_on');
            $table->date('scheduled_send_on');
            $table->string('status', 32)->default('pending');
            $table->timestamp('claimed_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->text('failure_reason')->nullable();
            $table->unsignedInteger('schedule_revision');
            $table->timestamps();

            $table->unique(
                ['service_schedule_id', 'schedule_revision', 'due_on', 'recipient_email'],
                'reminder_deliveries_dedupe_unique'
            );
            $table->index(['status', 'scheduled_send_on']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reminder_deliveries');
    }
};
