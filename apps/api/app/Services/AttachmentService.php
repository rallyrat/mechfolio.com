<?php

namespace App\Services;

use App\Enums\AttachmentCategory;
use App\Models\Attachment;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class AttachmentService
{
    private const BLOCKED_EXTENSIONS = ['php', 'phar', 'exe', 'sh', 'bat', 'cmd', 'js', 'html', 'htm'];

    public function store(Model $attachable, UploadedFile $file, AttachmentCategory $category, User $uploader, ?string $caption = null): Attachment
    {
        $maxBytes = (int) Config::get('mechfolio.file_upload_max_mb', 15) * 1024 * 1024;
        if ($file->getSize() > $maxBytes) {
            throw new InvalidArgumentException('File exceeds maximum upload size.');
        }

        $mime = $file->getMimeType() ?: 'application/octet-stream';
        $allowed = Config::get('mechfolio.allowed_attachment_mimes', []);
        if (! in_array($mime, $allowed, true)) {
            throw new InvalidArgumentException('File type is not allowed.');
        }

        $extension = strtolower($file->getClientOriginalExtension());
        if (in_array($extension, self::BLOCKED_EXTENSIONS, true)) {
            throw new InvalidArgumentException('Executable file types are not allowed.');
        }

        $disk = 'private';
        $directory = sprintf(
            '%s/%s/%s',
            class_basename($attachable),
            $attachable->getKey(),
            $category->value
        );
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = $file->storeAs($directory, $filename, $disk);

        return Attachment::query()->create([
            'attachable_type' => $attachable->getMorphClass(),
            'attachable_id' => $attachable->getKey(),
            'category' => $category,
            'disk' => $disk,
            'path' => $path,
            'original_name' => $file->getClientOriginalName(),
            'mime' => $mime,
            'size' => $file->getSize(),
            'caption' => $caption,
            'uploaded_by' => $uploader->id,
        ]);
    }

    public function download(Attachment $attachment): StreamedResponse
    {
        return Storage::disk($attachment->disk)->download($attachment->path, $attachment->original_name, [
            'Content-Type' => $attachment->mime,
        ]);
    }
}
