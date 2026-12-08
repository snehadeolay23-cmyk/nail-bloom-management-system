package nail_bloom_api.service;

import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.AvailabilityRequest;
import nail_bloom_api.dto.ApiDtos.AvailabilityResponse;
import nail_bloom_api.exception.BadRequestException;
import nail_bloom_api.exception.ConflictException;
import nail_bloom_api.exception.NotFoundException;
import nail_bloom_api.model.Availability;
import nail_bloom_api.model.Staff;
import nail_bloom_api.repository.AvailabilityRepository;
import nail_bloom_api.repository.StaffRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AvailabilityService {
    private final AvailabilityRepository availabilityRepository;
    private final StaffRepository staffRepository;

    public AvailabilityService(AvailabilityRepository availabilityRepository, StaffRepository staffRepository) {
        this.availabilityRepository = availabilityRepository;
        this.staffRepository = staffRepository;
    }

    public AvailabilityResponse create(AvailabilityRequest request) {
        validateRange(request);
        Staff staff = getLockedStaff(request.staffId());
        ensureNoOverlap(request, null);
        return toResponse(availabilityRepository.save(
                new Availability(staff, request.dayOfWeek(), request.startTime(), request.endTime())));
    }

    @Transactional(readOnly = true)
    public List<AvailabilityResponse> findAll(UUID staffId) {
        List<Availability> entries = staffId == null
                ? availabilityRepository.findAll()
                : availabilityRepository.findByStaffIdOrderByDayOfWeekAscStartTimeAsc(staffId);
        return entries.stream().map(AvailabilityService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse findById(UUID id) {
        return toResponse(getAvailability(id));
    }

    public AvailabilityResponse update(UUID id, AvailabilityRequest request) {
        validateRange(request);
        Availability entry = getAvailability(id);
        Staff staff = getLockedStaff(request.staffId());
        ensureNoOverlap(request, id);
        entry.setStaff(staff);
        entry.setDayOfWeek(request.dayOfWeek());
        entry.setStartTime(request.startTime());
        entry.setEndTime(request.endTime());
        return toResponse(availabilityRepository.save(entry));
    }

    public void delete(UUID id) {
        availabilityRepository.delete(getAvailability(id));
    }

    private Staff getLockedStaff(UUID id) {
        Staff staff = staffRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Staff member not found: " + id));
        if (!staff.isActive()) {
            throw new BadRequestException("Availability cannot be assigned to inactive staff");
        }
        return staff;
    }

    private Availability getAvailability(UUID id) {
        return availabilityRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Availability not found: " + id));
    }

    private void ensureNoOverlap(AvailabilityRequest request, UUID excludedId) {
        if (availabilityRepository.countOverlappingAvailability(request.staffId(), request.dayOfWeek(),
                request.startTime(), request.endTime(), excludedId) > 0) {
            throw new ConflictException("Availability windows for the same staff member cannot overlap");
        }
    }

    private static void validateRange(AvailabilityRequest request) {
        if (!request.startTime().isBefore(request.endTime())) {
            throw new BadRequestException("Availability startTime must be before endTime");
        }
    }

    private static AvailabilityResponse toResponse(Availability entry) {
        return new AvailabilityResponse(entry.getId(), entry.getStaff().getId(), entry.getDayOfWeek(),
                entry.getStartTime(), entry.getEndTime());
    }
}
