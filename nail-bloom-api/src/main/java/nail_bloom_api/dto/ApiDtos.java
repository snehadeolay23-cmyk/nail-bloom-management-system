package nail_bloom_api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.UUID;
import nail_bloom_api.model.AppointmentStatus;

public final class ApiDtos {
    private ApiDtos() {
    }

    public record CustomerRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 30) String phone) {
    }

    public record CustomerResponse(UUID id, String fullName, String email, String phone) {
    }

    public record NailServiceRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 1000) String description,
            @Positive int durationMinutes,
            @NotNull @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal price,
            Boolean active) {
    }

    public record NailServiceResponse(
            UUID id, String name, String description, int durationMinutes, BigDecimal price, boolean active) {
    }

    public record StaffRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 30) String phone,
            Boolean active) {
    }

    public record StaffResponse(UUID id, String fullName, String email, String phone, boolean active) {
    }

    public record AvailabilityRequest(
            @NotNull UUID staffId,
            @NotNull DayOfWeek dayOfWeek,
            @NotNull LocalTime startTime,
            @NotNull LocalTime endTime) {
    }

    public record AvailabilityResponse(
            UUID id, UUID staffId, DayOfWeek dayOfWeek, LocalTime startTime, LocalTime endTime) {
    }

    public record AppointmentRequest(
            @NotNull UUID customerId,
            @NotNull UUID serviceId,
            @NotNull UUID staffId,
            @NotNull OffsetDateTime startAt,
            AppointmentStatus status,
            @Size(max = 1000) String notes) {
    }

    public record AppointmentStatusRequest(@NotNull AppointmentStatus status) {
    }

    public record AppointmentResponse(
            UUID id,
            UUID customerId,
            String customerName,
            UUID serviceId,
            String serviceName,
            UUID staffId,
            String staffName,
            OffsetDateTime startAt,
            OffsetDateTime endAt,
            AppointmentStatus status,
            String notes) {
    }

    public record ApiError(
            OffsetDateTime timestamp,
            int status,
            String error,
            String message,
            java.util.Map<String, String> fieldErrors) {
    }
}
