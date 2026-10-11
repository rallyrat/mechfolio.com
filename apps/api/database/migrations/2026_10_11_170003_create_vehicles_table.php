<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vehicles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->restrictOnDelete();
            $table->string('plate_display');
            $table->string('plate_normalized', 32);
            $table->string('make');
            $table->string('model');
            $table->string('body_type')->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('vin', 32)->nullable();
            $table->unsignedInteger('odometer_value')->default(0);
            $table->string('odometer_unit', 8)->default('km');
            $table->text('notes')->nullable();
            $table->timestamp('archived_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index('client_id');
            $table->index('plate_normalized');
            $table->index('make');
            $table->index('model');
            $table->index('archived_at');
        });

        DB::statement('CREATE UNIQUE INDEX vehicles_plate_active_unique ON vehicles (plate_normalized) WHERE archived_at IS NULL');
    }

    public function down(): void
    {
        Schema::dropIfExists('vehicles');
    }
};
