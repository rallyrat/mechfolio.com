<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('garage_settings', function (Blueprint $table) {
            $table->id();
            $table->string('garage_name');
            $table->text('address')->nullable();
            $table->string('phone', 64)->nullable();
            $table->string('email')->nullable();
            $table->boolean('reminder_copy_enabled')->default(false);
            $table->string('reminder_copy_email')->nullable();
            $table->unsignedSmallInteger('default_service_interval_months')->default(12);
            $table->unsignedSmallInteger('reminder_lead_days')->default(30);
            $table->string('odometer_unit', 8)->default('km');
            $table->boolean('vin_override_enabled')->default(false);
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('garage_settings');
    }
};
