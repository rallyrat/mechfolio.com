<?php

namespace App\Console\Commands;

use App\Mail\EmailPreview;
use App\Mail\EmailSamples;
use App\Mail\Theme;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class PreviewEmailsCommand extends Command
{
    protected $signature = 'mechfolio:preview-emails {folder : Where to write the gallery}';

    protected $description = 'Write a gallery of every email with sample values. Sends nothing';

    public function handle(): int
    {
        $folder = rtrim($this->argument('folder'), '/');
        $public = base_path('../client/public');
        File::ensureDirectoryExists($folder);

        // The page swaps these addresses for the files themselves, so it also works before a release and offline.
        $assets = [];
        foreach ([...File::glob("{$public}/email/v1/*.png"), ...File::glob("{$public}/assets/fonts/v1/*.woff2")] as $file) {
            $type = str_ends_with($file, '.png') ? 'image/png' : 'font/woff2';
            $assets[Theme::site().substr($file, strlen($public))] = "data:{$type};base64,".base64_encode(File::get($file));
        }

        $emails = array_map(function (array $sample) {
            $preview = EmailPreview::of($sample['mail']);
            unset($sample['mail']);

            return $sample + [
                'from' => $preview->from, 'subject' => $preview->subject, 'preheader' => $preview->preheader(),
                'html' => $preview->html, 'text' => $preview->text,
            ];
        }, EmailSamples::all());

        $json = json_encode(['emails' => $emails, 'assets' => $assets], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_PRETTY_PRINT);
        File::put("{$folder}/emails.js", "window.GALLERY = {$json};\n");
        File::copy(resource_path('email-gallery/index.html'), "{$folder}/index.html");
        $this->info(count($emails)." emails written to {$folder}. Open index.html in a browser.");

        return self::SUCCESS;
    }
}
