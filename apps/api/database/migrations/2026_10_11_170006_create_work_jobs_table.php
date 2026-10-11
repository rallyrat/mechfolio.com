<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('work_jobs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->constrained('vehicles')->restrictOnDelete();
            $table->foreignId('client_id')->constrained('clients')->restrictOnDelete();
            $table->string('type', 32);
            $table->date('performed_on');
            $table->unsignedInteger('mileage')->nullable();
            $table->string('mileage_unit', 8)->nullable();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reported_issue')->nullable();
            $table->text('notes')->nullable();
            $table->string('status', 32)->default('draft');
            $table->text('cancel_reason')->nullable();
            $table->boolean('resets_service_schedule')->default(false);
            $table->timestamp('completed_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index(['vehicle_id', 'status']);
            $table->index(['client_id', 'performed_on']);
            $table->index('performed_on');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('work_jobs');
    }
};
