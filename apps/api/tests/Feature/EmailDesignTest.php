<?php

namespace Tests\Feature;

use App\Mail\EmailPreview;
use App\Mail\EmailSamples;
use App\Mail\LibraryEmail;
use App\Mail\LibraryMail;
use Illuminate\Support\Facades\Mail;
use InvalidArgumentException;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class EmailDesignTest extends TestCase
{
    public function test_every_email_has_both_versions_a_subject_and_a_preview_line(): void
    {
        foreach (EmailSamples::all() as $sample) {
            $email = EmailPreview::of($sample['mail']);
            $id = $sample['id'];

            $this->assertNotSame('', $email->subject, $id);
            $this->assertNotSame('', $email->preheader(), $id);
            $this->assertStringContainsString('@media (prefers-color-scheme: dark) {', $email->html, $id);
            $this->assertStringNotContainsString('x-mail', $email->html, $id);
            // Gmail cuts off anything over 102 KB.
            $this->assertLessThan(60_000, strlen($email->html), $id);
            foreach (['/<[a-z!\/]/i', '/&[a-z#0-9]+;/i', '/\n{3}/'] as $leftover) {
                $this->assertDoesNotMatchRegularExpression($leftover, $email->text, $id);
            }
        }
    }

    public function test_every_link_in_the_design_is_also_in_the_text(): void
    {
        foreach (EmailSamples::all() as $sample) {
            $email = EmailPreview::of($sample['mail']);
            preg_match_all('/<a href="(http[^"]+)"/', $email->html, $links);
            foreach ($links[1] as $link) {
                $this->assertStringContainsString(html_entity_decode($link), $email->text, $sample['id']);
            }
        }
    }

    public function test_the_samples_cover_the_whole_library(): void
    {
        $ids = array_column(EmailSamples::all(), 'id');
        $this->assertSame([], array_diff(array_column(LibraryEmail::cases(), 'value'), $ids));
        $this->assertSame($ids, array_unique($ids));
    }

    public function test_pictures_and_fonts_exist_in_the_web_app(): void
    {
        foreach (EmailSamples::all() as $sample) {
            preg_match_all('~/((?:email|assets)/[^\'")]+\.(?:png|woff2))~', EmailPreview::of($sample['mail'])->html, $files);
            $this->assertNotEmpty($files[1]);
            foreach (array_unique($files[1]) as $file) {
                $this->assertFileExists(base_path('../client/public/'.$file));
            }
        }
    }

    public function test_names_are_escaped_in_the_design_and_as_typed_in_the_text(): void
    {
        $email = EmailPreview::of(new LibraryMail(LibraryEmail::AccountOff, ['name' => '<b>Tara</b> O\'Brien & Żeża', 'garageName' => 'A&B']));

        $this->assertStringNotContainsString('<b>Tara', $email->html);
        $this->assertStringContainsString("Hello <b>Tara</b> O'Brien & Żeża,", $email->text);
    }

    public function test_marketing_can_be_stopped_and_account_emails_have_no_such_link(): void
    {
        foreach (EmailSamples::all() as $sample) {
            if (! $sample['mail'] instanceof LibraryMail) {
                continue;
            }
            $marketing = $sample['mail']->libraryEmail->isMarketing();
            $this->assertSame($marketing, isset($sample['mail']->headers()->text['List-Unsubscribe']), $sample['id']);
            $this->assertSame($marketing, str_contains(EmailPreview::of($sample['mail'])->html, 'Unsubscribe'), $sample['id']);
        }
    }

    #[DataProvider('marketing')]
    public function test_marketing_without_an_unsubscribe_link_is_refused(LibraryEmail $email): void
    {
        $this->expectException(InvalidArgumentException::class);
        new LibraryMail($email, ['heading' => 'News']);
    }

    public static function marketing(): array
    {
        return array_map(fn (LibraryEmail $e) => [$e], array_filter(LibraryEmail::cases(), fn (LibraryEmail $e) => $e->isMarketing()));
    }

    public function test_the_gallery_sends_nothing(): void
    {
        Mail::fake();
        $folder = sys_get_temp_dir().'/mechfolio-emails-'.getmypid();
        $this->artisan('mechfolio:preview-emails', ['folder' => $folder])->assertSuccessful();

        Mail::assertNothingOutgoing();
        $this->assertFileExists($folder.'/index.html');
        $this->assertStringStartsWith('window.GALLERY = ', file_get_contents($folder.'/emails.js'));
        array_map(unlink(...), glob($folder.'/*'));
        rmdir($folder);
    }
}
