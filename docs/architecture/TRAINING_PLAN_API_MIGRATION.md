# Mobile Training Plan API migration

## Active contracts

- Registration uses `GET /training-plans/registration-catalog`, then `GET /training-plans/{planId}/registration-options?startDate=...`.
- Payment uses `POST /wallets/training-plan-purchases` with `trainingPlanId`, `startDate`, and `recurringSchedules` containing requirement/schedule IDs.
- Purchase history remains `/course-purchases`. Java still exposes this resource; its request and response DTOs now carry `trainingPlanId`.
- Plan administration remains `/admin/training-plans`, backed by `/training-plans` and its requirement, access-rule, and addon APIs.

## Removed surfaces

Deleted the entire `src/features/course-price` feature, its API/DTO/domain/query code and tests, old package routes under `src/app/(app)/courses/[courseId]/packages`, the fixture-backed `PackageDetailScreen` and `PackageSheet`, and the unused legacy registration screen and purchase command. Removed course-specific package models, fixture prices, price helpers, and retired permissions.

## Updated files and ownership

- Course detail actions now open the existing Training Plan administration route. Course views no longer pretend to own prices or packages.
- Registration entries under account, students and courses mount `TrainingPlanRegistrationScreen` directly. Account registration derives the person from the authenticated context; student routes pass the real route ID without a sample-person fallback.
- Student lookup remains owned by student commerce in `queries/registrationStudentQueries.ts`; obsolete course and price queries were removed.
- Wallet and CoursePurchase adapters use the current Java contracts. Their existing purchase IDs, authorization permissions and cache invalidation remain valid.
- API contract, navigation and pure helper tests were updated. Transport regression tests cover catalog, schedule options, plan payment with abort support, and purchase history requests.

## Retained

Kept the canonical Training Plan screens, enrollment and booking APIs, wallet ledger, staff/schedule workflows, and unrelated commerce fixtures. CoursePurchase is still a Java domain and must not be deleted merely because CoursePrice was retired.

## Course-grouped plan administration

The “Gói học” list now reads `/training-plan-access-rules` rather than `/training-plans`. Each list row additionally embeds `trainingPlan` (the pricing/duration SimpleResponse) and `targetCourse` (only courseId/name). Existing flat IDs and names are retained for the rule-management callers. The list fetches all pages, groups by course ID, deduplicates plans within each course, and filters plan status and course/plan names locally. The same plan can appear under multiple eligible courses. Plans without access rules appear after course configuration is completed.

The existing repository fetches both to-one relations in the paged query, so embedded summaries do not require per-item requests or loading course schedules. Rule and plan mutations invalidate the catalog through the shared training-plan query key.

## Brief course student roster

Course member navigation now mounts a dedicated `CourseStudentsScreen` for students and keeps staff assignment UI in the staff roster. Student data comes from `GET /student-enrollments/course/{courseId}/students`; the query key lives under `student-enrollments`, so plan purchases invalidate it. Student search filters the returned person list locally. Removed enrollment-to-roster grouping and student pagination/schedule rows from this flow. The enrollment list API is retained for its other consumers.

All three course member screens render the existing shared `UserAvatar` using `faceImagePath`. The server roster query returns distinct active/effective students visible under the existing access scope, using only brief person columns. Image paths are resolved to signed URLs through the existing avatar resolver. Staff schedule/role/date rows remain meaningful and are retained; course-detail data for staff creation is loaded only when its sheet opens.
