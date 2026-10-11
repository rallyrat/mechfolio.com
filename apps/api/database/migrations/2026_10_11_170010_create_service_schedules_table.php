<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vehicle_id')->unique()->constrained('vehicles')->restrictOnDelete();
            $table->date('next_due_on')->nullable();
            $table->unsignedSmallInteger('interval_months');
            $table->foreignId('last_service_job_id')->nullable()->constrained('work_jobs')->nullOnDelete();
            $table->text('override_reason')->nullable();
            $table->unsignedInteger('revision')->default(1);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_schedules');
    }
};
