package nail_bloom_api.service;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.AppointmentRequest;
import nail_bloom_api.dto.ApiDtos.AppointmentResponse;
import nail_bloom_api.exception.BadRequestException;
import nail_bloom_api.exception.ConflictException;
import nail_bloom_api.exception.NotFoundException;
import nail_bloom_api.model.Appointment;
import nail_bloom_api.model.AppointmentStatus;
import nail_bloom_api.model.Availability;
import nail_bloom_api.model.Customer;
import nail_bloom_api.model.NailService;
import nail_bloom_api.model.Staff;
import nail_bloom_api.repository.AppointmentRepository;
import nail_bloom_api.repository.AvailabilityRepository;
import nail_bloom_api.repository.CustomerRepository;
import nail_bloom_api.repository.NailServiceRepository;
import nail_bloom_api.repository.StaffRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AppointmentService {
    private static final List<AppointmentStatus> NON_BLOCKING_STATUSES =
            List.of(AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED);

    private final AppointmentRepository appointments;
    private final AvailabilityRepository availabilities;
    private final CustomerRepository customers;
    private final NailServiceRepository services;
    private final StaffRepository staffRepository;

    public AppointmentService(AppointmentRepository appointments, AvailabilityRepository availabilities,
                              CustomerRepository customers, NailServiceRepository services,
                              StaffRepository staffRepository) {
        this.appointments = appointments;
        this.availabilities = availabilities;
        this.customers = customers;
        this.services = services;
        this.staffRepository = staffRepository;
    }

    public AppointmentResponse create(AppointmentRequest request) {
        Booking booking = resolveBooking(request);
        AppointmentStatus status = statusOrDefault(request.status());
        if (isBlockingStatus(status)) {
            validateBooking(booking, null);
        }
        Appointment appointment = new Appointment(booking.customer(), booking.service(), booking.staff(),
                booking.startAt(), booking.endAt(), status, request.notes());
        return toResponse(appointments.save(appointment));
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> findAll(UUID staffId) {
        List<Appointment> results = staffId == null
                ? appointments.findAllByOrderByStartAtAsc()
                : appointments.findByStaffIdOrderByStartAtAsc(staffId);
        return results.stream().map(AppointmentService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public AppointmentResponse findById(UUID id) {
        return toResponse(getAppointment(id));
    }

    public AppointmentResponse update(UUID id, AppointmentRequest request) {
        Appointment appointment = getAppointment(id);
        Booking booking = resolveBooking(request);
        AppointmentStatus status = statusOrDefault(request.status());
        if (isBlockingStatus(status)) {
            validateBooking(booking, id);
        }
        appointment.setCustomer(booking.customer());
        appointment.setService(booking.service());
        appointment.setStaff(booking.staff());
        appointment.setStartAt(booking.startAt());
        appointment.setEndAt(booking.endAt());
        appointment.setStatus(status);
        appointment.setNotes(request.notes());
        return toResponse(appointments.save(appointment));
    }

    public AppointmentResponse changeStatus(UUID id, AppointmentStatus status) {
        Appointment appointment = getAppointment(id);
        Staff lockedStaff = staffRepository.findByIdForUpdate(appointment.getStaff().getId())
                .orElseThrow(() -> new NotFoundException("Staff member not found: " + appointment.getStaff().getId()));
        if (isBlockingStatus(status)) {
            if (!lockedStaff.isActive() || !appointment.getService().isActive()) {
                throw new BadRequestException("Appointments cannot be reactivated for inactive staff or services");
            }
            validateBooking(new Booking(appointment.getCustomer(), appointment.getService(), lockedStaff,
                    appointment.getStartAt(), appointment.getEndAt()), id);
        }
        appointment.setStaff(lockedStaff);
        appointment.setStatus(status);
        return toResponse(appointments.save(appointment));
    }

    public void delete(UUID id) {
        appointments.delete(getAppointment(id));
    }

    private Booking resolveBooking(AppointmentRequest request) {
        Staff staff = staffRepository.findByIdForUpdate(request.staffId())
                .orElseThrow(() -> new NotFoundException("Staff member not found: " + request.staffId()));
        if (!staff.isActive()) {
            throw new BadRequestException("Appointments cannot be assigned to inactive staff");
        }
        Customer customer = customers.findById(request.customerId())
                .orElseThrow(() -> new NotFoundException("Customer not found: " + request.customerId()));
        NailService service = services.findById(request.serviceId())
                .orElseThrow(() -> new NotFoundException("Service not found: " + request.serviceId()));
        if (!service.isActive()) {
            throw new BadRequestException("Inactive services cannot be booked");
        }
        OffsetDateTime startAt = request.startAt();
        OffsetDateTime endAt = startAt.plusMinutes(service.getDurationMinutes());
        if (!startAt.toLocalDate().equals(endAt.toLocalDate())) {
            throw new BadRequestException("Appointment must start and end on the same local date");
        }
        return new Booking(customer, service, staff, startAt, endAt);
    }

    private void validateBooking(Booking booking, UUID excludedId) {
        if (booking.startAt().isBefore(OffsetDateTime.now())) {
            throw new BadRequestException("Appointment startAt must be in the future");
        }
        List<Availability> windows = availabilities.findByStaffIdAndDayOfWeek(
                booking.staff().getId(), booking.startAt().getDayOfWeek());
        boolean withinAvailability = windows.stream().anyMatch(window ->
                !booking.startAt().toLocalTime().isBefore(window.getStartTime())
                        && !booking.endAt().toLocalTime().isAfter(window.getEndTime()));
        if (!withinAvailability) {
            throw new BadRequestException("Appointment must fit within one of the staff member's availability windows");
        }
        long overlapCount = appointments.countOverlappingAppointments(booking.staff().getId(),
                booking.startAt(), booking.endAt(), NON_BLOCKING_STATUSES, excludedId);
        if (overlapCount > 0) {
            throw new ConflictException("The staff member already has an overlapping appointment");
        }
    }

    private Appointment getAppointment(UUID id) {
        return appointments.findById(id).orElseThrow(() -> new NotFoundException("Appointment not found: " + id));
    }

    private static AppointmentStatus statusOrDefault(AppointmentStatus status) {
        return status == null ? AppointmentStatus.PENDING : status;
    }

    private static boolean isBlockingStatus(AppointmentStatus status) {
        return !NON_BLOCKING_STATUSES.contains(status);
    }

    private static AppointmentResponse toResponse(Appointment appointment) {
        return new AppointmentResponse(appointment.getId(), appointment.getCustomer().getId(),
                appointment.getCustomer().getFullName(), appointment.getService().getId(),
                appointment.getService().getName(), appointment.getStaff().getId(),
                appointment.getStaff().getFullName(), appointment.getStartAt(), appointment.getEndAt(),
                appointment.getStatus(), appointment.getNotes());
    }

    private record Booking(Customer customer, NailService service, Staff staff,
                           OffsetDateTime startAt, OffsetDateTime endAt) {
    }
}
