package nail_bloom_api.repository;

import java.time.DayOfWeek;
import java.util.List;
import java.util.UUID;
import nail_bloom_api.model.Availability;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AvailabilityRepository extends JpaRepository<Availability, UUID> {
    List<Availability> findByStaffIdOrderByDayOfWeekAscStartTimeAsc(UUID staffId);
    List<Availability> findByStaffIdAndDayOfWeek(UUID staffId, DayOfWeek dayOfWeek);
    @Query("""
            select count(a) from Availability a
            where a.staff.id = :staffId and a.dayOfWeek = :dayOfWeek
              and a.startTime < :endTime and a.endTime > :startTime
              and (:excludedId is null or a.id <> :excludedId)
            """)
    long countOverlappingAvailability(
            @Param("staffId") UUID staffId,
            @Param("dayOfWeek") DayOfWeek dayOfWeek,
            @Param("startTime") java.time.LocalTime startTime,
            @Param("endTime") java.time.LocalTime endTime,
            @Param("excludedId") UUID excludedId);
}
