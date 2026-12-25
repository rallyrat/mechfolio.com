<?php

namespace Database\Seeders;

use App\Models\ChecklistTemplate;
use App\Models\ChecklistTemplateItem;
use Illuminate\Database\Seeder;

class ChecklistTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $template = ChecklistTemplate::query()->firstOrCreate(
            ['name' => 'Standard Service'],
            // Seeding again must not take over from a list the garage chose.
            ['is_active' => ChecklistTemplate::inUse() === null],
        );

        $labels = [
            'Engine oil replacement',
            'Oil filter replacement',
            'Air filter check/replacement',
            'Cabin filter check/replacement',
            'Brake inspection',
            'Tyre pressure/condition check',
            'Coolant check',
            'Battery test',
            'Belt inspection',
            'Lights check',
            'Road test',
        ];

        foreach ($labels as $index => $label) {
            ChecklistTemplateItem::query()->updateOrCreate(
                [
                    'checklist_template_id' => $template->id,
                    'label' => $label,
                ],
                [
                    'position' => $index + 1,
                    'is_required' => true,
                ],
            );
        }

        ChecklistTemplateItem::query()
            ->where('checklist_template_id', $template->id)
            ->whereNotIn('label', $labels)
            ->delete();
    }
}
