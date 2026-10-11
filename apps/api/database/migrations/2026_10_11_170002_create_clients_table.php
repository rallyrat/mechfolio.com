<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('first_name');
            $table->string('surname');
            $table->text('address')->nullable();
            $table->string('email')->nullable();
            $table->string('phone', 64)->nullable();
            $table->text('notes')->nullable();
            $table->string('service_email_preference', 16)->default('enabled');
            $table->timestamp('archived_at')->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->timestamps();

            $table->index(['first_name', 'surname']);
            $table->index('email');
            $table->index('phone');
            $table->index('archived_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clients');
    }
};
