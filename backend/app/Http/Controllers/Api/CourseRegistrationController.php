<?php

namespace App\Http\Controllers\Api;

use App\Models\CourseRegistrationLog;
use App\Models\CourseRegistrationSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CourseRegistrationController extends ApiController
{
    public function show(): JsonResponse
    {
        return $this->ok($this->payload($this->setting()), 'Status registrasi matakuliah');
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'is_open' => ['required', 'boolean'],
        ]);

        $setting = $this->setting();
        $changed = $setting->is_open !== $validated['is_open'];

        $setting->update([
            'is_open' => $validated['is_open'],
            'updated_by' => $request->user()->id,
        ]);

        if ($changed) {
            CourseRegistrationLog::create([
                'is_open' => $validated['is_open'],
                'changed_by' => $request->user()->id,
            ]);
        }

        return $this->ok(
            $this->payload($setting->fresh()),
            $validated['is_open'] ? 'Registrasi matakuliah dibuka' : 'Registrasi matakuliah ditutup'
        );
    }

    public function history(): JsonResponse
    {
        $logs = CourseRegistrationLog::query()
            ->with('changer:id,name')
            ->latest('id')
            ->get();

        return $this->ok($logs, 'Riwayat registrasi matakuliah');
    }

    private function setting(): CourseRegistrationSetting
    {
        return CourseRegistrationSetting::query()->firstOrCreate(
            ['id' => 1],
            ['is_open' => true],
        );
    }

    private function payload(CourseRegistrationSetting $setting): array
    {
        $setting->loadMissing('updater:id,name');

        return [
            'is_open' => $setting->is_open,
            'updated_by' => $setting->updater?->name,
            'updated_at' => $setting->updated_at,
        ];
    }
}
