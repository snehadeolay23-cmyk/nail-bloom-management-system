package nail_bloom_api.service;

import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.NailServiceRequest;
import nail_bloom_api.dto.ApiDtos.NailServiceResponse;
import nail_bloom_api.exception.ConflictException;
import nail_bloom_api.exception.NotFoundException;
import nail_bloom_api.model.NailService;
import nail_bloom_api.repository.NailServiceRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class NailServiceService {
    private final NailServiceRepository services;

    public NailServiceService(NailServiceRepository services) {
        this.services = services;
    }

    public NailServiceResponse create(NailServiceRequest request) {
        String name = request.name().trim();
        if (services.existsByNameIgnoreCase(name)) {
            throw new ConflictException("A service with this name already exists");
        }
        return toResponse(services.save(toEntity(request, name)));
    }

    @Transactional(readOnly = true)
    public List<NailServiceResponse> findAll() {
        return services.findAll().stream().map(NailServiceService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public NailServiceResponse findById(UUID id) {
        return toResponse(getService(id));
    }

    public NailServiceResponse update(UUID id, NailServiceRequest request) {
        NailService service = getService(id);
        String name = request.name().trim();
        if (services.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new ConflictException("A service with this name already exists");
        }
        service.setName(name);
        service.setDescription(request.description());
        service.setDurationMinutes(request.durationMinutes());
        service.setPrice(request.price());
        service.setActive(request.active() == null || request.active());
        return toResponse(save(service));
    }

    public void delete(UUID id) {
        services.delete(getService(id));
    }

    private NailService save(NailService service) {
        try {
            return services.save(service);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException("Service cannot be saved because its name is already in use");
        }
    }

    private NailService getService(UUID id) {
        return services.findById(id).orElseThrow(() -> new NotFoundException("Service not found: " + id));
    }

    private static NailService toEntity(NailServiceRequest request, String name) {
        return new NailService(name, request.description(), request.durationMinutes(), request.price(),
                request.active() == null || request.active());
    }

    private static NailServiceResponse toResponse(NailService service) {
        return new NailServiceResponse(service.getId(), service.getName(), service.getDescription(),
                service.getDurationMinutes(), service.getPrice(), service.isActive());
    }
}
