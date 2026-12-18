# 06 — Business Entity Relationships

Suy ra từ DTO/route trong FE (INFERRED trừ khi ghi khác). Phân biệt rõ để không nhầm phạm vi thông báo.

| ID | Entity | Định danh | Ghi chú |
|---|---|---|---|
| E-TENANT | Tenant (trung tâm) | tenantId:string (auth store) | Không có màn quản trị tenant trong FE ngoài chọn tenant |
| E-BRANCH | Branch (cơ sở) | branchId:number | status OPERATING/MAINTENANCE/CLOSED |
| E-CLASSSCHEDULE | ClassSchedule (khung giờ định kỳ của cơ sở) | scheduleId:UUID | weekday, startTime, endTime, branch |
| E-COURSE | Course (khóa học) | courseId:UUID | name, level, capacity, status, nhiều CourseSchedule |
| E-COURSESCHEDULE | CourseSchedule (lịch của khóa = Course × ClassSchedule) | courseScheduleId:UUID | sessionType REQUIRED/STANDARD, startDate/endDate, staffAssignments |
| E-CLASSSESSION | ClassSession (buổi tập cụ thể) | classSessionId:UUID | sessionDate, start/end, status, attendanceClosed, primaryCoach |
| E-TRAININGPLAN | TrainingPlan (gói học) | trainingPlanId:UUID | thuộc 1 Course; giá, số buổi, add-on |
| E-ADDON | TrainingPlanAddon | trainingPlanAddonId:UUID | thuộc TrainingPlan |
| E-ENROLLMENT | StudentEnrollment (ghi danh) | studentEnrollmentId/enrollmentId:UUID | học viên × gói |
| E-PERSON | Person (học viên/HLV/phụ huynh) | personId:UUID; studentCode | personType student\|coach |
| E-USER | User (tài khoản) | userId:UUID | roles, permissions |
| E-USERPERSON | UserPerson (liên kết user–person) | userPersonId:UUID | relationshipType OWNER\|GUARDIAN\|MANAGER |
| E-ROLE | Role | roleCode:string | gắn permission |
| E-POSITION | Position (chức vụ) | positionId:UUID | nhân sự theo chức vụ |
| E-LEAVE | LeaveRequest | leaveRequestId:UUID | gắn classSessionId, personId |
| E-ATTENDANCE | SessionAttendance | — | person × session |
| E-TRIAL | TrialRegistration | trialRegistrationId:UUID | gắn Lead + buổi |
| E-LEAD | Lead (khách tiềm năng) | leadId:UUID | không có tài khoản |
| E-WALLET | Wallet / WalletTransaction / TopUpRequest | requestId:UUID | tài chính |
| E-BELTEXAM | BeltExam (kỳ thi đai) | beltExamId:UUID | công bố kết quả; KHÔNG gắn Course trong FE |
| E-STAFFASSIGN | CourseStaffAssignment | courseStaffAssignmentId:UUID | HLV/trợ giảng ↔ CourseSchedule |
| E-DEVICE | Device (thiết bị IoT) | deviceId | cảnh báo thiết bị |
| E-MKT | Marketing (Team/Content/SocialAccount/Target) | id | không liên quan người học |
| E-NOTIF | Notification / NotificationRecipient | notificationId, notificationRecipientId | inbox |
| E-ANNOUNCE | Announcement (thông báo thủ công) | announcementId (BE); FE chưa có model | BE: preview/send/history/retry |
| E-EVENT | Sự kiện (event) | — | KHÔNG có entity sự kiện độc lập trong FE: UNKNOWN |

## Quan hệ

```mermaid
erDiagram
  BRANCH ||--o{ CLASSSCHEDULE : "1-N"
  CLASSSCHEDULE ||--o{ COURSESCHEDULE : "1-N"
  COURSE ||--o{ COURSESCHEDULE : "1-N"
  COURSE ||--o{ CLASSSESSION : "1-N"
  COURSE ||--o{ TRAININGPLAN : "1-N"
  TRAININGPLAN ||--o{ ADDON : "1-N"
  TRAININGPLAN ||--o{ ENROLLMENT : "1-N"
  PERSON ||--o{ ENROLLMENT : "1-N"
  COURSESCHEDULE ||--o{ STAFFASSIGN : "1-N"
  PERSON ||--o{ STAFFASSIGN : "1-N"
  CLASSSESSION ||--o{ ATTENDANCE : "1-N"
  PERSON ||--o{ ATTENDANCE : "1-N"
  CLASSSESSION ||--o{ LEAVE : "1-N"
  PERSON ||--o{ LEAVE : "1-N"
  USER ||--o{ USERPERSON : "1-N"
  PERSON ||--o{ USERPERSON : "1-N"
  USER ||--o{ ROLE : "N-N"
  PERSON ||--o{ POSITION : "N-1"
  LEAD ||--o{ TRIAL : "1-N"
  CLASSSESSION ||--o{ TRIAL : "1-N"
  PERSON ||--o{ WALLET : "1-1"
  TENANT ||--o{ BRANCH : "1-N"
  NOTIF ||--o{ USER : "N-N (qua NotificationRecipient)"
  ANNOUNCE ||--o{ NOTIF : "1-1 (notificationId==announcementId)"
```

## Phân biệt bắt buộc cho Notification

| Khái niệm | Là gì (evidence) | Hệ quả khi làm target |
|---|---|---|
| Course | Khóa học: name, level, capacity (course.dto.ts:76-87) | COURSE = tất cả lịch của khóa |
| CourseSchedule | Course × ClassSchedule + sessionType + staffAssignments (course.dto.ts:10-22) | Lịch con của khóa; target COURSE_SCHEDULE |
| ClassSchedule | Khung giờ định kỳ của cơ sở (class-schedule.dto.ts:36-43) | Target CLASS_SCHEDULE; KHÁC CourseSchedule |
| ClassSession | Buổi cụ thể có ngày (class-session.dto.ts:21-42) | Target CLASS_SESSION; một lần |
| TrainingPlan ("gói học"/package) | Gói đăng ký của một Course (training-plan.dto.ts:15-18) | Target TRAINING_PLAN; KHÔNG phải Course |
| StudentEnrollment | Ghi danh học viên × gói | KHÔNG có target type riêng ở BE → dùng PERSON |
| Event | Không có entity trong FE | UNKNOWN |

BE có `AnnouncementTargetType`: TENANT, BRANCH, COURSE, COURSE_SCHEDULE, CLASS_SCHEDULE, CLASS_SESSION, TRAINING_PLAN, PERSON, USER, ROLE (notification-mobile-guide.md §4.1). Không có ENROLLMENT/EVENT/LEAD/POSITION/TEAM.
