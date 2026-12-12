<?php

namespace App\Console\Commands;

use App\Models\Role;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;

/**
 * Creates (or promotes) an admin account so the admin app can be used.
 * The admin signs in with this password, then sets up an authenticator
 * app on first login (MFA is required for every admin route).
 */
class CreateAdminUser extends Command
{
    protected $signature = 'admin:create
        {email : Admin email address}
        {--name= : Display name (defaults to the part before @)}
        {--role=super_admin : super_admin, content_admin or support_admin}';

    protected $description = 'Create an admin user (password is asked for, never passed on the command line)';

    public function handle(): int
    {
        $email = mb_strtolower(trim((string) $this->argument('email')));
        $role = (string) $this->option('role');
        $name = trim((string) ($this->option('name') ?: strstr($email, '@', true)));

        $validator = Validator::make(
            ['email' => $email, 'role' => $role, 'name' => $name],
            ['email' => ['required', 'email'], 'name' => ['required', 'string', 'max:255'], 'role' => ['required', 'string']],
        );
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $message) {
                $this->error($message);
            }

            return self::FAILURE;
        }

        if (! Role::query()->where('key', $role)->where('is_admin', true)->exists()) {
            $this->error("Unknown admin role: {$role}");

            return self::FAILURE;
        }

        $existing = User::query()->where('email', $email)->first();
        if ($existing && ! $this->confirm("A user with {$email} already exists. Make them {$role} and reset their password?")) {
            return self::FAILURE;
        }

        $password = (string) $this->secret('Password (at least 12 characters)');
        if (mb_strlen($password) < 12) {
            $this->error('Password must be at least 12 characters.');

            return self::FAILURE;
        }
        if ($password !== (string) $this->secret('Repeat password')) {
            $this->error('Passwords do not match.');

            return self::FAILURE;
        }

        $user = $existing ?? new User;
        $user->forceFill([
            'name' => $existing?->name ?? $name,
            'email' => $email,
            'password' => Hash::make($password),
            'role' => $role,
            'email_verified_at' => $existing?->email_verified_at ?? now(),
        ])->save();

        $this->info("Admin ready: {$email} ({$role}). Sign in to the admin app; you will be asked to set up an authenticator app.");

        return self::SUCCESS;
    }
}
