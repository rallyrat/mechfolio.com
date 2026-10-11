<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('job_checklist_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('work_job_id')->constrained('work_jobs')->cascadeOnDelete();
            $table->string('label');
            $table->string('status', 32)->default('pending');
            $table->text('notes')->nullable();
            $table->foreignId('completed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('completed_at')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $table->boolean('is_custom')->default(false);
            $table->timestamps();

            $table->index(['work_job_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('job_checklist_items');
    }
};
