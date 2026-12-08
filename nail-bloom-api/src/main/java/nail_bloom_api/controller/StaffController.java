package nail_bloom_api.controller;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.StaffRequest;
import nail_bloom_api.dto.ApiDtos.StaffResponse;
import nail_bloom_api.service.StaffService;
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
@RequestMapping("/api/staff")
public class StaffController {
    private final StaffService staff;

    public StaffController(StaffService staff) {
        this.staff = staff;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StaffResponse create(@Valid @RequestBody StaffRequest request) {
        return staff.create(request);
    }

    @GetMapping
    public List<StaffResponse> findAll() {
        return staff.findAll();
    }

    @GetMapping("/{id}")
    public StaffResponse findById(@PathVariable UUID id) {
        return staff.findById(id);
    }

    @PutMapping("/{id}")
    public StaffResponse update(@PathVariable UUID id, @Valid @RequestBody StaffRequest request) {
        return staff.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        staff.delete(id);
    }
}
