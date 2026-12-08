# Nail Bloom API

Spring Boot REST API for managing customers, services, staff, staff availability, and appointments. PostgreSQL is used by default; configure `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` before starting the application.

Base path: `/api`. JSON request bodies are validated. IDs are UUIDs. Successful creates return `201`, reads and updates return `200`, and deletes return `204`.

## Shared request/response conventions

- `PUT` replaces all editable fields and requires the same payload as `POST`.
- Emails are normalized to lowercase and must be unique.
- Service and staff `active` fields default to `true` when omitted.
- Validation errors return `400`; missing resources return `404`; duplicate or conflicting data returns `409`.
- Error responses have the shape:

  ```json
  {
    "timestamp": "2026-12-08T08:30:00Z",
    "status": 400,
    "error": "Bad Request",
    "message": "Request validation failed",
    "fieldErrors": { "email": "must be a well-formed email address" }
  }
  ```

## Customers

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/customers` | Create a customer |
| `GET` | `/api/customers` | List customers |
| `GET` | `/api/customers/{id}` | Get one customer |
| `PUT` | `/api/customers/{id}` | Replace customer details |
| `DELETE` | `/api/customers/{id}` | Delete a customer |

`POST` and `PUT` payload:

```json
{
  "fullName": "Ava Patel",
  "email": "ava@example.com",
  "phone": "+1-555-0100"
}
```

`fullName` and `phone` are required; `email` must be valid. A customer referenced by an appointment cannot be deleted.

## Services

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/services` | Create a salon service |
| `GET` | `/api/services` | List services |
| `GET` | `/api/services/{id}` | Get one service |
| `PUT` | `/api/services/{id}` | Replace service details |
| `DELETE` | `/api/services/{id}` | Delete a service |

`POST` and `PUT` payload:

```json
{
  "name": "Gel Polish with Nail Art",
  "description": "Gel polish with custom nail art",
  "durationMinutes": 90,
  "price": 65.00,
  "active": true
}
```

`name` is required and unique, `durationMinutes` must be positive, and `price` must be zero or greater. Omit `active` to default it to `true`. Inactive services cannot be booked.

## Staff

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/staff` | Add a staff member |
| `GET` | `/api/staff` | List staff |
| `GET` | `/api/staff/{id}` | Get one staff member |
| `PUT` | `/api/staff/{id}` | Replace staff details |
| `DELETE` | `/api/staff/{id}` | Delete a staff member |

`POST` and `PUT` payload:

```json
{
  "fullName": "Jordan Lee",
  "email": "jordan@example.com",
  "phone": "+1-555-0120",
  "active": true
}
```

`fullName`, valid `email`, and `phone` are required. Email must be unique. Omit `active` to default to `true`. Inactive staff cannot receive new appointments or availability.

## Availability

Availability repeats weekly in the staff member's local schedule. Times use 24-hour `HH:mm:ss` formatting (for example, `09:00:00`). Windows for the same staff member and weekday cannot overlap.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/availability` | Add an availability window |
| `GET` | `/api/availability` | List all windows; optionally filter with `?staffId={uuid}` |
| `GET` | `/api/availability/{id}` | Get one window |
| `PUT` | `/api/availability/{id}` | Replace a window |
| `DELETE` | `/api/availability/{id}` | Delete a window |

`POST` and `PUT` payload:

```json
{
  "staffId": "a5b11171-c5c2-48f4-96df-4de6e96c7c25",
  "dayOfWeek": "MONDAY",
  "startTime": "09:00:00",
  "endTime": "17:00:00"
}
```

`staffId`, `dayOfWeek`, `startTime`, and `endTime` are required. `dayOfWeek` is one of `MONDAY` through `SUNDAY`; `startTime` must be earlier than `endTime`.

## Appointments

Appointments use the service's configured duration: the client supplies `startAt`, and the API calculates and returns `endAt`. Use an ISO-8601 timestamp with an offset for `startAt`. The local date/time expressed by that offset is checked against staff availability.

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/appointments` | Book an appointment |
| `GET` | `/api/appointments` | List appointments; optionally filter with `?staffId={uuid}` |
| `GET` | `/api/appointments/{id}` | Get one appointment |
| `PUT` | `/api/appointments/{id}` | Replace appointment details |
| `PATCH` | `/api/appointments/{id}/status` | Change status only |
| `DELETE` | `/api/appointments/{id}` | Delete an appointment |

`POST` and `PUT` payload:

```json
{
  "customerId": "258e54cf-8ae3-42ee-9d6a-7ac192db7ad0",
  "serviceId": "9e4014b7-0495-45d3-bc03-3ca8d45f77b3",
  "staffId": "a5b11171-c5c2-48f4-96df-4de6e96c7c25",
  "startAt": "2026-12-14T10:00:00-05:00",
  "status": "PENDING",
  "notes": "Short natural nails"
}
```

`customerId`, `serviceId`, `staffId`, and `startAt` are required. `status` and `notes` are optional; status defaults to `PENDING`. Valid statuses are `PENDING`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, and `CANCELLED`. The calculated appointment must fit entirely inside one availability window, start in the future, and not overlap another blocking appointment for that staff member. `CANCELLED` and `COMPLETED` appointments do not block a slot. The staff row is locked during booking so concurrent requests for the same staff member cannot both claim an overlapping slot.

`PATCH /api/appointments/{id}/status` payload:

```json
{ "status": "CANCELLED" }
```

When an appointment is moved to a blocking status (`PENDING`, `CONFIRMED`, or `IN_PROGRESS`), the API rechecks availability and overlap.
