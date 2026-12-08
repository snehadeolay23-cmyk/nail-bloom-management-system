package nail_bloom_api.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.AppointmentRequest;
import nail_bloom_api.dto.ApiDtos.AppointmentResponse;
import nail_bloom_api.dto.ApiDtos.AppointmentStatusRequest;
import nail_bloom_api.service.AppointmentService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {
    private final AppointmentService appointments;

    public AppointmentController(AppointmentService appointments) {
        this.appointments = appointments;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse create(@Valid @RequestBody AppointmentRequest request) {
        return appointments.create(request);
    }

    @GetMapping
    public List<AppointmentResponse> findAll(@RequestParam(required = false) UUID staffId) {
        return appointments.findAll(staffId);
    }

    @GetMapping("/{id}")
    public AppointmentResponse findById(@PathVariable UUID id) {
        return appointments.findById(id);
    }

    @PutMapping("/{id}")
    public AppointmentResponse update(@PathVariable UUID id, @Valid @RequestBody AppointmentRequest request) {
        return appointments.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public AppointmentResponse changeStatus(@PathVariable UUID id,
            @Valid @RequestBody AppointmentStatusRequest request) {
        return appointments.changeStatus(id, request.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        appointments.delete(id);
    }
}
