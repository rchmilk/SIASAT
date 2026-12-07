<?php

namespace App\Http\Controllers\Api;

use App\Models\AcademicYear;
use App\Models\CourseRequest;
use App\Models\Invoice;
use App\Models\Registration;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AcademicYearController extends ApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = AcademicYear::query()->orderByDesc('year')->orderByDesc('semester');

        if ($request->filled('is_active')) {
            $query->where('is_active', filter_var($request->query('is_active'), FILTER_VALIDATE_BOOLEAN));
        }

        return $this->paginate($query, $request, function (Builder $q, string $term) {
            $q->where('year', 'like', "%{$term}%");
        });
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validated($request);

        $academicYear = DB::transaction(function () use ($validated) {
            if ($validated['is_active'] ?? false) {
                AcademicYear::query()->update(['is_active' => false]);
            }

            return AcademicYear::create($validated);
        });

        return $this->created($academicYear, 'Periode kuliah tersimpan');
    }

    public function show(AcademicYear $academicYear): JsonResponse
    {
        return $this->ok($academicYear, 'Detail periode kuliah');
    }

    public function update(Request $request, AcademicYear $academicYear): JsonResponse
    {
        $validated = $this->validated($request, $academicYear);

        DB::transaction(function () use ($academicYear, $validated) {
            if ($validated['is_active'] ?? false) {
                AcademicYear::where('id', '!=', $academicYear->id)->update(['is_active' => false]);
            }

            $academicYear->update($validated);
        });

        return $this->ok($academicYear, 'Periode kuliah diperbarui');
    }

    public function registration(Request $request, AcademicYear $academicYear): JsonResponse
    {
        $validated = $request->validate([
            'registration_open' => ['required', 'boolean'],
        ]);

        $academicYear->update(['registration_open' => $validated['registration_open']]);

        return $this->ok(
            $academicYear,
            $validated['registration_open'] ? 'Registrasi dibuka' : 'Registrasi ditutup'
        );
    }

    public function destroy(AcademicYear $academicYear): JsonResponse|Response
    {
        $used = $academicYear->courseClasses()->exists()
            || $academicYear->ksts()->exists()
            || Invoice::where('academic_year_id', $academicYear->id)->exists()
            || Registration::where('academic_year_id', $academicYear->id)->exists()
            || CourseRequest::where('academic_year_id', $academicYear->id)->exists();

        if ($used) {
            return $this->fail('Periode kuliah masih dipakai kelas atau KST sehingga tidak dapat dihapus', 422);
        }

        $academicYear->delete();

        return $this->deleted();
    }

    private function validated(Request $request, ?AcademicYear $academicYear = null): array
    {
        return $request->validate([
            'year' => ['required', 'integer', 'min:2000', 'max:2100'],
            'semester' => ['required', Rule::in(['ganjil', 'genap'])],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'is_active' => ['boolean'],
            'registration_open' => ['sometimes', 'boolean'],
        ]);
    }
}
