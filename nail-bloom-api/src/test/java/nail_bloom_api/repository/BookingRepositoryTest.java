package nail_bloom_api.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.model.Appointment;
import nail_bloom_api.model.AppointmentStatus;
import nail_bloom_api.model.Availability;
import nail_bloom_api.model.Customer;
import nail_bloom_api.model.NailService;
import nail_bloom_api.model.Staff;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class BookingRepositoryTest {
    @Autowired private AppointmentRepository appointments;
    @Autowired private AvailabilityRepository availabilities;
    @Autowired private CustomerRepository customers;
    @Autowired private NailServiceRepository services;
    @Autowired private StaffRepository staffRepository;

    @Test
    void overlapQueriesDetectConflictsAndIgnoreExcludedOrNonBlockingAppointments() {
        Staff staff = staffRepository.saveAndFlush(new Staff("Nail Artist", "artist@example.com", "555-0101", true));
        Customer customer = customers.saveAndFlush(new Customer("Customer", "client@example.com", "555-0102"));
        NailService service = services.saveAndFlush(
                new NailService("Gel Polish", null, 60, new BigDecimal("45.00"), true));
        OffsetDateTime start = OffsetDateTime.now().plusDays(2).withHour(10).withMinute(0).withSecond(0).withNano(0);
        Appointment appointment = appointments.saveAndFlush(new Appointment(customer, service, staff, start,
                start.plusMinutes(60), AppointmentStatus.CONFIRMED, null));
        List<AppointmentStatus> ignored = List.of(AppointmentStatus.CANCELLED, AppointmentStatus.COMPLETED);

        assertEquals(1, appointments.countOverlappingAppointments(staff.getId(), start.plusMinutes(30),
                start.plusMinutes(90), ignored, null));
        assertEquals(0, appointments.countOverlappingAppointments(staff.getId(), start.plusMinutes(30),
                start.plusMinutes(90), ignored, appointment.getId()));
        assertEquals(0, appointments.countOverlappingAppointments(staff.getId(), start.plusMinutes(60),
                start.plusMinutes(90), ignored, null));

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointments.saveAndFlush(appointment);
        assertEquals(0, appointments.countOverlappingAppointments(staff.getId(), start.plusMinutes(30),
                start.plusMinutes(90), ignored, null));
    }

    @Test
    void availabilityOverlapQueryTreatsAdjacentWindowsAsNonOverlapping() {
        Staff staff = staffRepository.saveAndFlush(new Staff("Nail Artist", "artist@example.com", "555-0103", true));
        Availability window = availabilities.saveAndFlush(new Availability(staff, DayOfWeek.MONDAY,
                LocalTime.of(9, 0), LocalTime.of(10, 0)));

        assertEquals(1, availabilities.countOverlappingAvailability(staff.getId(), DayOfWeek.MONDAY,
                LocalTime.of(9, 30), LocalTime.of(10, 30), null));
        assertEquals(0, availabilities.countOverlappingAvailability(staff.getId(), DayOfWeek.MONDAY,
                LocalTime.of(10, 0), LocalTime.of(11, 0), null));
        assertEquals(0, availabilities.countOverlappingAvailability(staff.getId(), DayOfWeek.MONDAY,
                LocalTime.of(9, 30), LocalTime.of(10, 30), window.getId()));
    }
}
