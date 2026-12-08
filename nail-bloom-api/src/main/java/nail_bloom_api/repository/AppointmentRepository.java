package nail_bloom_api.repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.model.Appointment;
import nail_bloom_api.model.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AppointmentRepository extends JpaRepository<Appointment, UUID> {
    List<Appointment> findAllByOrderByStartAtAsc();

    List<Appointment> findByStaffIdOrderByStartAtAsc(UUID staffId);

    @Query("""
            select count(a) from Appointment a
            where a.staff.id = :staffId
              and a.startAt < :endAt
              and a.endAt > :startAt
              and a.status not in :ignoredStatuses
              and (:excludedId is null or a.id <> :excludedId)
            """)
    long countOverlappingAppointments(
            @Param("staffId") UUID staffId,
            @Param("startAt") OffsetDateTime startAt,
            @Param("endAt") OffsetDateTime endAt,
            @Param("ignoredStatuses") List<AppointmentStatus> ignoredStatuses,
            @Param("excludedId") UUID excludedId);
}
