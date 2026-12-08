package nail_bloom_api.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.NailServiceRequest;
import nail_bloom_api.dto.ApiDtos.NailServiceResponse;
import nail_bloom_api.service.NailServiceService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/services")
public class NailServiceController {
    private final NailServiceService services;

    public NailServiceController(NailServiceService services) {
        this.services = services;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NailServiceResponse create(@Valid @RequestBody NailServiceRequest request) {
        return services.create(request);
    }

    @GetMapping
    public List<NailServiceResponse> findAll() {
        return services.findAll();
    }

    @GetMapping("/{id}")
    public NailServiceResponse findById(@PathVariable UUID id) {
        return services.findById(id);
    }

    @PutMapping("/{id}")
    public NailServiceResponse update(@PathVariable UUID id, @Valid @RequestBody NailServiceRequest request) {
        return services.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        services.delete(id);
    }
}
