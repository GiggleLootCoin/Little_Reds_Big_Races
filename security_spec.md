# Security Specification — Little Red's Big Races App Counter

## 1. Data Invariants
1. **Singleton Path**: Only `/appStats/global` may be read, created, or updated. No other document IDs or collections are accessible.
2. **No Collection Listing or Deletion**: `allow list` and `allow delete` are permanently `false`.
3. **Strict Schema**: Documents in `/appStats/global` must contain exact keys `['visitCount', 'raceCount', 'launchedAt', 'updatedAt']` with no shadow/extra fields.
4. **Immutable Origin Timestamp**: `launchedAt` must equal `request.time` on creation and can never change on update (`incoming().launchedAt == existing().launchedAt`).
5. **Strict Server Update Timestamp**: `updatedAt` must always equal `request.time` on both create and update.
6. **Monotonic +1 Increments Only**:
   - Create must initialize `visitCount == 1` and `raceCount == 0`.
   - Update Action `recordVisit`: only `visitCount` and `updatedAt` may change, and `visitCount == existing().visitCount + 1`.
   - Update Action `recordRace`: only `raceCount` and `updatedAt` may change, and `raceCount == existing().raceCount + 1`.
7. **Bounds**: `visitCount` and `raceCount` must be integers in `[0, 1000000000]`.
8. **Path ID Hardening**: `statId` must satisfy `isValidId(statId)` (`^[a-zA-Z0-9_\-]+$`, length `<= 128`).

## 2. The "Dirty Dozen" Adversarial Payloads
All 12 payloads below MUST evaluate to `PERMISSION_DENIED`:

1. **Extra Shadow Field on Create**: `{ "visitCount": 1, "raceCount": 0, "launchedAt": "<serverTime>", "updatedAt": "<serverTime>", "isAdmin": true }`
2. **Inflated Initial Visit Count**: `{ "visitCount": 999999, "raceCount": 0, "launchedAt": "<serverTime>", "updatedAt": "<serverTime>" }`
3. **Inflated Initial Race Count**: `{ "visitCount": 1, "raceCount": 500, "launchedAt": "<serverTime>", "updatedAt": "<serverTime>" }`
4. **Spoofed Past `launchedAt` on Create**: `{ "visitCount": 1, "raceCount": 0, "launchedAt": "2000-01-01T00:00:00Z", "updatedAt": "<serverTime>" }`
5. **Mutating `launchedAt` on Update**: `{ "visitCount": 2, "raceCount": 0, "launchedAt": "2010-01-01T00:00:00Z", "updatedAt": "<serverTime>" }`
6. **Jumping `visitCount` by +100 on Update**: `{ "visitCount": 101, "raceCount": 0, "launchedAt": "<existing>", "updatedAt": "<serverTime>" }`
7. **Decrementing `visitCount` to 0**: `{ "visitCount": 0, "raceCount": 0, "launchedAt": "<existing>", "updatedAt": "<serverTime>" }`
8. **String Poisoning on `visitCount`**: `{ "visitCount": "100", "raceCount": 0, "launchedAt": "<existing>", "updatedAt": "<serverTime>" }`
9. **Dual Counter Mutation in One Update**: `{ "visitCount": 2, "raceCount": 1, "launchedAt": "<existing>", "updatedAt": "<serverTime>" }`
10. **Creating Non-Singleton Document (`/appStats/fake`)**: valid fields written to wrong document ID.
11. **Deleting `/appStats/global`**: `DELETE /appStats/global`.
12. **Listing Collection `/appStats`**: `LIST /appStats` (or writing to `/users/evil` or `/test/connection`).
