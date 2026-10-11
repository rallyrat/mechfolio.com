<?php

namespace App\Console\Commands;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

class CreateDeveloperCommand extends Command
{
    protected $signature = 'mechfolio:create-developer';

    protected $description = 'Create the first developer account interactively';

    public function handle(): int
    {
        $name = $this->ask('Developer name');
        $email = $this->ask('Email address');
        $password = $this->secret('Password (min 12 characters)');
        $passwordConfirm = $this->secret('Confirm password');

        $validator = Validator::make([
            'name' => $name,
            'email' => $email,
            'password' => $password,
            'password_confirmation' => $passwordConfirm,
        ], [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'unique:users,email'],
            'password' => ['required', 'confirmed', 'min:12'],
        ]);

        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }

        User::query()->create([
            'name' => $name,
            'email' => mb_strtolower($email),
            'password' => Hash::make($password),
            'role' => UserRole::Developer,
            'is_active' => true,
        ]);

        $this->info('Developer account created.');

        return self::SUCCESS;
    }
}
