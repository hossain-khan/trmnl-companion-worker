# Android Companion API Contract (`companion.trmnl.us`)

Authoritative backend API specification for the **TRMNL Companion** Android app (`trmnl-companion`).
The official service uses **`https://companion.trmnl.us`**. [Self-hosted Workers](SELF_HOSTING.md) use the same paths on a separate origin.

---

## 1. Base URL & QR Pairing Deep Link

- **Default Production Base URL:** `https://companion.trmnl.us`
- **QR / Deep-Link URI Format:**
  ```text
  trmnlcompanion://pair?code=XXXX-XXXX&api=https%3A%2F%2Fcompanion.trmnl.us
  ```
- **Android Parsing Rules:**
  - `scheme`: `trmnlcompanion`
  - `host`: `pair`
  - `code` query param: 8-character Crockford-style code (e.g., `K7M9-P2QR`, unambiguous alphabet `23456789ABCDEFGHJKMNPQRSTUVWXYZ`). Hyphens/spaces/lowercase are normalized server-side.
  - `api` query param: URL-encoded API origin (e.g., `https://companion.trmnl.us`). Validate scheme is `https` (allow `http` only for local emulator/debug builds) and persist it alongside the credentials so staging/self-hosted Workers also work.
  - For custom servers, show the exact HTTPS origin and require approval before sending the code. Keep sync credentials bound to that origin. Pair again when switching servers. Verify support in the Android build before using this flow.
  - Support manual 8-char code entry in case the user cannot scan a QR code (default `api` to `https://companion.trmnl.us`).

---

## 2. Authentication & Local Storage Rules

- **No TRMNL OAuth or `user_uuid` on Android.** The app uses the pairing and sync endpoints. Device revocation is a separate portal operation.
- After `POST /api/v1/pair` succeeds, store `{ apiBaseUrl, deviceId, ingestToken }` encrypted at rest (Android Keystore / EncryptedSharedPreferences).
- Send `Authorization: Bearer <ingestToken>` on all `/sync` calls.
- Send `Content-Type: application/json` for pairing and sync. A request that reaches body validation with an unsupported media type returns `415`.
- All request schemas are **strict** (`.strict()`): unknown or extra JSON keys return `400 VALIDATION_ERROR`.

---

## 3. Endpoints

### A. `POST /api/v1/pair`
Atomically exchanges a single-use pairing code for a long-lived opaque device Bearer token. Codes expire after 10 minutes by default. Self-hosted Workers can override `PAIR_CODE_TTL_SECONDS`.

- **Auth:** None
- **Rate Limit:** `10 requests / minute` per IP (`429` + `Retry-After`)
- **Max Body Size:** `1024 bytes` (`1 KB`, else `413`)

**Request Body:**
```json
{
  "code": "K7M9-P2QR",
  "deviceName": "Pixel 9"
}
```
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `code` | `string` | Required. 8-16 characters after trimming. The Worker uppercases the value and strips non-alphanumeric characters. The normalized code must be exactly 8 characters. |
| `deviceName` | `string` | Optional (defaults to `"Android Device"`). Trimmed, 1–64 chars (e.g. `Build.MODEL`). |

**Success Response (`201 Created`):**
```json
{
  "deviceId": "550e8400-e29b-41d4-a716-446655440000",
  "ingestToken": "tc_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
}
```

**Common Errors:**
- `400 INVALID_PAIR_CODE` - Code is unknown, past its configured expiry, or already consumed.
- `429 RATE_LIMITED` - Exceeded 10 attempts/min; inspect `Retry-After` header (seconds).

---

### B. `POST /api/v1/health/sync`
Idempotently upserts daily aggregated Health Connect metrics for `date`, optionally seeds missing prior days from `steps.last7Days`, and prunes rows older than `RETENTION_DAYS` (30 by default).

- **Auth:** `Authorization: Bearer <ingestToken>`
- **Rate Limit:** `20 requests / hour` per `deviceId` (shared with screen time sync; `429` + `Retry-After`)
- **Max Body Size:** `4096 bytes` (`4 KB`, else `413`)

**Request Body:**
```json
{
  "schemaVersion": 1,
  "date": "2026-12-23",
  "timezone": "America/New_York",
  "capturedAt": "2026-12-23T21:00:00-05:00",
  "steps": {
    "today": 8420,
    "last7Days": [9100, 10250, 7400, 11020, 6800, 9540, 8420]
  },
  "activeCaloriesKcal": 465,
  "totalCaloriesKcal": 2180,
  "distanceMeters": 6420,
  "floorsClimbed": 14,
  "sleep": {
    "totalMinutes": 438,
    "stages": {
      "awake": 24,
      "light": 212,
      "deep": 96,
      "rem": 106
    }
  },
  "heartRate": {
    "restingBpm": 58,
    "minBpm": 51,
    "maxBpm": 146,
    "avgBpm": 68,
    "peakBpm": 146
  },
  "hrvRmssdMs": 52.4,
  "spo2Percent": 97.2,
  "respiratoryRateBpm": 14.5,
  "workouts": [
    {
      "type": "running",
      "durationMinutes": 35,
      "caloriesKcal": 340,
      "distanceMeters": 5200
    }
  ]
}
```

**Field Constraints (`.strict()`):**
| Field | Required | Type / Constraints |
| :--- | :--- | :--- |
| `schemaVersion` | Yes | Literal `1` |
| `date` | Yes | `YYYY-MM-DD` for the Android local reporting day. See the shared date rules below. |
| `timezone` | No | Optional client metadata, trimmed to a supplied value of 1-64 characters. See the shared date rules below. |
| `capturedAt` | No | ISO-8601 datetime **with offset** (e.g. `2026-12-23T21:00:00-05:00` or `...Z`) |
| `steps` | No | `{ today: int [0..250000], last7Days?: int[1..7] each [0..250000] }` (oldest -> today) |
| `activeCaloriesKcal` | No | `int [0..25000]` |
| `totalCaloriesKcal` | No | `int [0..25000]` |
| `distanceMeters` | No | `int [0..500000]` |
| `floorsClimbed` | No | `int [0..1000]` |
| `sleep` | No | `{ totalMinutes: int [0..1440], stages?: { awake, light, deep, rem: int [0..1440] } }` |
| `heartRate` | No | `{ restingBpm?: int [20..240], minBpm?: int [20..260], maxBpm?: int [20..260], avgBpm?: int [20..260], peakBpm?: int [20..260] }` (`restingBpm` from `RestingHeartRateRecord` when available) |
| `hrvRmssdMs` | No | `number [0..500]` |
| `spo2Percent` | No | `number [50.0..100.0]` |
| `respiratoryRateBpm` | No | `number [4.0..60.0]` |
| `workouts` | No | Array of max **7** items: `{ type: string [1..32], durationMinutes: int [1..1440], caloriesKcal?: int [0..20000], distanceMeters?: int [0..500000] }`. `title` and `notes` are intentionally excluded for privacy. |

> [!NOTE]
> Omit any metric block the user hasn't granted Health Connect permission for (do **not** send `null` for optional object fields). Server-side upsert uses `COALESCE`, so partial updates preserve previously synced fields for that day.

**Success Response (`200 OK`):**
```json
{
  "ok": true,
  "date": "2026-12-23",
  "nextRecommendedSyncMinutes": 60
}
```

---

### C. `POST /api/v1/screen-time/sync`
Idempotently upserts daily aggregated Android Screen Time metrics for `date`, optionally seeds missing prior-day totals and unlock counts from `last7DaysMinutes` and `last7DaysUnlocks`, and prunes rows older than `RETENTION_DAYS` (30 by default).

- **Auth:** `Authorization: Bearer <ingestToken>`
- **Rate Limit:** `20 requests / hour` per `deviceId` (shared `sync` bucket with health sync)
- **Max Body Size:** `2048 bytes` (`2 KB`, else `413`)

**Request Body:**
```json
{
  "schemaVersion": 1,
  "date": "2026-12-23",
  "timezone": "America/New_York",
  "capturedAt": "2026-12-23T21:00:00-05:00",
  "screenTime": {
    "todayMinutes": 142,
    "unlocks": 34,
    "notificationsCount": 68,
    "last7DaysMinutes": [185, 160, 128, 210, 149, 133, 142],
    "last7DaysUnlocks": [42, 38, 29, 51, 36, 31, 34],
    "firstUnlockAt": "2026-12-23T07:12:00-05:00",
    "lastActiveAt": "2026-12-23T21:44:00-05:00",
    "categories": [
      { "name": "Social", "minutes": 48 },
      { "name": "Video", "minutes": 36 },
      { "name": "Productivity", "minutes": 31 },
      { "name": "Other", "minutes": 27 }
    ]
  }
}
```

**Field Constraints (`.strict()`):**
| Field | Required | Type / Constraints |
| :--- | :--- | :--- |
| `schemaVersion` | Yes | Literal `1` |
| `date` | Yes | `YYYY-MM-DD` for the Android local reporting day. See the shared date rules below. |
| `timezone` | No | Optional client metadata, trimmed to a supplied value of 1-64 characters. See the shared date rules below. |
| `capturedAt` | No | ISO-8601 datetime with offset |
| `screenTime.todayMinutes` | Yes | `int [0..1440]` |
| `screenTime.unlocks` | No | `int [0..5000]` |
| `screenTime.notificationsCount` | No | `int [0..10000]` - daily integer count from `NOTIFICATION_INTERRUPTION` (zero text or sender) |
| `screenTime.last7DaysMinutes` | No | Array of 1-7 ints `[0..1440]` (oldest -> today) |
| `screenTime.last7DaysUnlocks` | No | Array of 1-7 ints `[0..5000]` (oldest -> today) |
| `screenTime.firstUnlockAt` | No | ISO-8601 datetime with offset (calm daily rhythm marker) |
| `screenTime.lastActiveAt` | No | ISO-8601 datetime with offset (calm daily rhythm marker) |
| `screenTime.categories` | No | Best-effort array of max **7** items: `{ name: string [1..32], minutes: int [0..1440] }`. Without `QUERY_ALL_PACKAGES`, Android 11+ hides most third-party app categories and reports `"Other"`, so primary e-paper views must not assume 100% categorized minutes. |

**Success Response (`200 OK`):**
```json
{
  "ok": true,
  "date": "2026-12-23",
  "nextRecommendedSyncMinutes": 60
}
```

---

### Shared date rules

Both sync endpoints use the submitted local `date` as the daily key. They accept dates from `todayUTC - (RETENTION_DAYS + 1)` through `todayUTC + 1`, inclusive. With the default retention, that is 31 days back through tomorrow UTC. Rows older than `todayUTC - RETENTION_DAYS` are pruned, including an accepted date on the extra boundary day.

The request accepts `timezone` and `capturedAt` as optional metadata. The Worker validates their shape but does not use them to reassign daily keys or store them in telemetry rows. The portal separately shows the account timezone saved at installation. Daily rhythm displays use the wall-clock times supplied in `firstUnlockAt` and `lastActiveAt`.

### D. `DELETE /api/v1/devices/:id` (portal only)

This operation requires a signed portal session cookie and the portal's same-origin checks. It revokes a device only for the signed-in account and returns `200` with `{ "ok": true, "deviceId": "…" }`. An unknown device or one outside the account returns `404 DEVICE_NOT_FOUND`. A revoked device's token can no longer sync. Android clients should handle sync rejection instead of calling this route.

---

## 4. Error Envelope & Client Retry Policy

All `/api/v1/*` error responses share this exact JSON envelope:
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid or revoked device token."
  }
}
```

| HTTP Status | Error `code` | Required Android Behavior |
| :--- | :--- | :--- |
| `400` | `INVALID_PAIR_CODE` | Show "Code invalid or expired" on pairing screen. Do not retry. |
| `400` | `VALIDATION_ERROR`, `INVALID_DATE`, `INVALID_JSON` | Bug / clock skew; log non-PII diagnostic and do not retry in a tight loop. |
| `401` | `UNAUTHORIZED` | Device was revoked in `/portal` or plugin was uninstalled in TRMNL. **Immediately clear stored `ingestToken`**, mark app state **Unpaired**, and cancel periodic `WorkManager` sync until re-paired. |
| `413` | `PAYLOAD_TOO_LARGE` | Trim optional arrays (`workouts` / `categories`) and ensure body stays well under 4 KB (health) / 2 KB (screen time). |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Ensure `Content-Type: application/json` header is set. |
| `429` | `RATE_LIMITED` | Read `Retry-After` header (seconds) and schedule WorkManager retry with backoff (`5m → 15m → 45m → 2h`). |
| `5xx` / Network | `INTERNAL_ERROR` | Return `Result.retry()` in `WorkManager`. |

---

## 5. Recommended Android Sync Behavior

- **Periodic interval:** 1–2 hours via `WorkManager` (`NetworkType.CONNECTED`), respecting `nextRecommendedSyncMinutes` from the response.
- **Content-hash deduplication:** Hash the serialized JSON payload locally before uploading; skip the HTTP call if identical to the last successful sync for that source (saves battery and respects the `20 req/hr` per-device rate limit).
- **Rate-limit headers:** Responses that reach the pairing or sync rate limiter include `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` (Unix epoch seconds). Sync authentication runs first, so an invalid device token can return `401` without those headers.

---

## 6. Kotlinx Serialization DTO Reference

```kotlin
import kotlinx.serialization.Serializable

@Serializable
data class PairRequest(
    val code: String,
    val deviceName: String,
)

@Serializable
data class PairResponse(
    val deviceId: String,
    val ingestToken: String,
)

@Serializable
data class SyncResponse(
    val ok: Boolean,
    val date: String,
    val nextRecommendedSyncMinutes: Int,
)

@Serializable
data class ApiErrorEnvelope(
    val error: ApiErrorDetail,
)

@Serializable
data class ApiErrorDetail(
    val code: String,
    val message: String,
)

@Serializable
data class HealthSyncRequest(
    val schemaVersion: Int = 1,
    val date: String,
    val timezone: String? = null,
    val capturedAt: String? = null,
    val steps: StepsPayload? = null,
    val activeCaloriesKcal: Int? = null,
    val totalCaloriesKcal: Int? = null,
    val distanceMeters: Int? = null,
    val floorsClimbed: Int? = null,
    val sleep: SleepPayload? = null,
    val heartRate: HeartRatePayload? = null,
    val hrvRmssdMs: Double? = null,
    val spo2Percent: Double? = null,
    val respiratoryRateBpm: Double? = null,
    val workouts: List<WorkoutPayload>? = null,
)

@Serializable
data class StepsPayload(
    val today: Int,
    val last7Days: List<Int>? = null,
)

@Serializable
data class SleepPayload(
    val totalMinutes: Int,
    val stages: SleepStagesPayload? = null,
)

@Serializable
data class SleepStagesPayload(
    val awake: Int,
    val light: Int,
    val deep: Int,
    val rem: Int,
)

@Serializable
data class HeartRatePayload(
    val restingBpm: Int? = null,
    val minBpm: Int? = null,
    val maxBpm: Int? = null,
    val avgBpm: Int? = null,
    val peakBpm: Int? = null,
)

@Serializable
data class WorkoutPayload(
    val type: String,
    val durationMinutes: Int,
    val caloriesKcal: Int? = null,
    val distanceMeters: Int? = null,
)

@Serializable
data class ScreenTimeSyncRequest(
    val schemaVersion: Int = 1,
    val date: String,
    val timezone: String? = null,
    val capturedAt: String? = null,
    val screenTime: ScreenTimePayload,
)

@Serializable
data class ScreenTimePayload(
    val todayMinutes: Int,
    val unlocks: Int? = null,
    val notificationsCount: Int? = null,
    val last7DaysMinutes: List<Int>? = null,
    val last7DaysUnlocks: List<Int>? = null,
    val firstUnlockAt: String? = null,
    val lastActiveAt: String? = null,
    val categories: List<ScreenTimeCategoryPayload>? = null,
)

@Serializable
data class ScreenTimeCategoryPayload(
    val name: String,
    val minutes: Int,
)
```

> [!IMPORTANT]
> Configure `Json { encodeDefaults = true; explicitNulls = false }` in Kotlinx Serialization so `schemaVersion = 1` is always included while unset nullable fields are omitted rather than serialized as `null`.
