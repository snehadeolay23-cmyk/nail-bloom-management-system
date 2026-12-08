package nail_bloom_api.service;

import java.util.List;
import java.util.Locale;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.StaffRequest;
import nail_bloom_api.dto.ApiDtos.StaffResponse;
import nail_bloom_api.exception.ConflictException;
import nail_bloom_api.exception.NotFoundException;
import nail_bloom_api.model.Staff;
import nail_bloom_api.repository.StaffRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class StaffService {
    private final StaffRepository staffRepository;

    public StaffService(StaffRepository staffRepository) {
        this.staffRepository = staffRepository;
    }

    public StaffResponse create(StaffRequest request) {
        String email = normalizeEmail(request.email());
        if (staffRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A staff member with this email already exists");
        }
        return toResponse(staffRepository.save(new Staff(request.fullName().trim(), email, request.phone().trim(),
                request.active() == null || request.active())));
    }

    @Transactional(readOnly = true)
    public List<StaffResponse> findAll() {
        return staffRepository.findAll().stream().map(StaffService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public StaffResponse findById(UUID id) {
        return toResponse(getStaff(id));
    }

    public StaffResponse update(UUID id, StaffRequest request) {
        Staff member = getStaff(id);
        String email = normalizeEmail(request.email());
        if (staffRepository.existsByEmailIgnoreCaseAndIdNot(email, id)) {
            throw new ConflictException("A staff member with this email already exists");
        }
        member.setFullName(request.fullName().trim());
        member.setEmail(email);
        member.setPhone(request.phone().trim());
        member.setActive(request.active() == null || request.active());
        return toResponse(save(member));
    }

    public void delete(UUID id) {
        staffRepository.delete(getStaff(id));
    }

    private Staff save(Staff member) {
        try {
            return staffRepository.save(member);
        } catch (DataIntegrityViolationException exception) {
            throw new ConflictException("Staff member cannot be saved because its email is already in use");
        }
    }

    private Staff getStaff(UUID id) {
        return staffRepository.findById(id).orElseThrow(() -> new NotFoundException("Staff member not found: " + id));
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static StaffResponse toResponse(Staff member) {
        return new StaffResponse(member.getId(), member.getFullName(), member.getEmail(), member.getPhone(),
                member.isActive());
    }
}
