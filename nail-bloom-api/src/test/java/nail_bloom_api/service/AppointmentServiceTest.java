package nail_bloom_api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import nail_bloom_api.dto.ApiDtos.AppointmentRequest;
import nail_bloom_api.dto.ApiDtos.AppointmentResponse;
import nail_bloom_api.exception.ConflictException;
import nail_bloom_api.model.Appointment;
import nail_bloom_api.model.Availability;
import nail_bloom_api.model.Customer;
import nail_bloom_api.model.NailService;
import nail_bloom_api.model.Staff;
import nail_bloom_api.repository.AppointmentRepository;
import nail_bloom_api.repository.AvailabilityRepository;
import nail_bloom_api.repository.CustomerRepository;
import nail_bloom_api.repository.NailServiceRepository;
import nail_bloom_api.repository.StaffRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {
    @Mock private AppointmentRepository appointments;
    @Mock private AvailabilityRepository availabilities;
    @Mock private CustomerRepository customers;
    @Mock private NailServiceRepository services;
    @Mock private StaffRepository staffRepository;
    @Mock private Staff staff;
    @Mock private Customer customer;
    @Mock private NailService nailService;
    @Mock private Availability availability;

    private final UUID staffId = UUID.randomUUID();
    private final UUID customerId = UUID.randomUUID();
    private final UUID serviceId = UUID.randomUUID();
    private AppointmentService appointmentService;
    private OffsetDateTime startAt;

    @BeforeEach
    void setUp() {
        appointmentService = new AppointmentService(
                appointments, availabilities, customers, services, staffRepository);
        startAt = OffsetDateTime.now().plusDays(3).withHour(10).withMinute(0).withSecond(0).withNano(0);
        when(staffRepository.findByIdForUpdate(staffId)).thenReturn(Optional.of(staff));
        when(staff.getId()).thenReturn(staffId);
        when(staff.isActive()).thenReturn(true);
        when(customers.findById(customerId)).thenReturn(Optional.of(customer));
        when(services.findById(serviceId)).thenReturn(Optional.of(nailService));
        when(nailService.getDurationMinutes()).thenReturn(60);
        when(nailService.isActive()).thenReturn(true);
        when(availabilities.findByStaffIdAndDayOfWeek(eq(staffId), eq(startAt.getDayOfWeek())))
                .thenReturn(List.of(availability));
        when(availability.getStartTime()).thenReturn(LocalTime.of(9, 0));
        when(availability.getEndTime()).thenReturn(LocalTime.of(18, 0));
    }

    @Test
    void rejectsAppointmentWhenStaffAlreadyHasAnOverlap() {
        when(appointments.countOverlappingAppointments(
                eq(staffId), eq(startAt), eq(startAt.plusMinutes(60)), anyList(), isNull()))
                .thenReturn(1L);

        assertThrows(ConflictException.class,
                () -> appointmentService.create(new AppointmentRequest(customerId, serviceId, staffId, startAt, null, null)));

        verify(appointments, never()).save(any(Appointment.class));
    }

    @Test
    void createsAppointmentWhenStaffIsAvailableAndSlotDoesNotOverlap() {
        when(customer.getId()).thenReturn(customerId);
        when(customer.getFullName()).thenReturn("Customer");
        when(nailService.getId()).thenReturn(serviceId);
        when(nailService.getName()).thenReturn("Gel Polish");
        when(staff.getFullName()).thenReturn("Nail Artist");
        when(appointments.countOverlappingAppointments(
                eq(staffId), eq(startAt), eq(startAt.plusMinutes(60)), anyList(), isNull()))
                .thenReturn(0L);
        when(appointments.save(any(Appointment.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        AppointmentResponse response = appointmentService.create(
                new AppointmentRequest(customerId, serviceId, staffId, startAt, null, null));

        assertEquals(startAt, response.startAt());
        assertEquals(startAt.plusMinutes(60), response.endAt());
        assertEquals("PENDING", response.status().name());
    }
}
