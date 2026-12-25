<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /** Sign-in looks addresses up in lower case. Two accounts that differ only in capitals are left for a person to sort out. */
    public function up(): void
    {
        DB::update('UPDATE users SET email = lower(trim(email))
            WHERE email <> lower(trim(email))
            AND NOT EXISTS (SELECT 1 FROM users other WHERE other.id <> users.id AND lower(trim(other.email)) = lower(trim(users.email)))');
    }

    public function down(): void
    {
        // Nothing to undo: the address is the same one.
    }
};
