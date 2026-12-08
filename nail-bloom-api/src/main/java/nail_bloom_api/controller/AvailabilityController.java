package nail_bloom_api.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.AvailabilityRequest;
import nail_bloom_api.dto.ApiDtos.AvailabilityResponse;
import nail_bloom_api.service.AvailabilityService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/availability")
public class AvailabilityController {
    private final AvailabilityService availability;

    public AvailabilityController(AvailabilityService availability) {
        this.availability = availability;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AvailabilityResponse create(@Valid @RequestBody AvailabilityRequest request) {
        return availability.create(request);
    }

    @GetMapping
    public List<AvailabilityResponse> findAll(@RequestParam(required = false) UUID staffId) {
        return availability.findAll(staffId);
    }

    @GetMapping("/{id}")
    public AvailabilityResponse findById(@PathVariable UUID id) {
        return availability.findById(id);
    }

    @PutMapping("/{id}")
    public AvailabilityResponse update(@PathVariable UUID id, @Valid @RequestBody AvailabilityRequest request) {
        return availability.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        availability.delete(id);
    }
}
