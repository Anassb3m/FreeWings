<?php

// app/Http/Controllers/API/ProfessionalServiceController.php
namespace App\Http\Controllers;

use App\Models\ProfessionalService;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;

class ProfessionalServiceController extends Controller
{
    public function index(Request $request)
    {
        $services = ProfessionalService::query()
            ->with(['professional'])
            ->when($request->type, fn($q) => $q->where('service_type', $request->type))
            ->when($request->professional_id, fn($q) => $q->where('professional_id', $request->professional_id))
            ->paginate(10);

        return response()->json($services);
    }

    public function show($id)
    {
        return response()->json(
            ProfessionalService::with(['reviews'])->findOrFail($id)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'professional_id' => 'required|exists:professionals,id',
            'price' => 'required|numeric',
            'duration' => 'required|integer',
            'service_type' => 'required|in:tour,guide,consultation'
        ]);

        return response()->json(ProfessionalService::create($validated), 201);
    }

    public function update(Request $request, $id)
    {
        $service = ProfessionalService::findOrFail($id);
        $service->update($request->all());
        return response()->json($service);
    }

    public function destroy($id)
    {
        ProfessionalService::findOrFail($id)->delete();
        return response()->json(null, 204);
    }
}
