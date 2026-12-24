export const USER_ROLES = [
  "member",
  "viewer",
  "editor",
  "media_manager",
  "events_coordinator",
  "communications_officer",
  "care_coordinator",
  "school_officer",
  "school_facilitator",
  "finance_officer",
  "department_leader",
  "auditor",
  "admin",
  "super_admin",
] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type AdminRole = Exclude<UserRole, "member">;

export const STAFF_ROLES = USER_ROLES.filter((role) => role !== "member") as AdminRole[];

export const ROLE_LABELS: Record<UserRole, string> = {
  member: "Member",
  viewer: "Viewer",
  editor: "Editor",
  media_manager: "Media manager",
  events_coordinator: "Events coordinator",
  communications_officer: "Communications officer",
  care_coordinator: "Care coordinator",
  school_officer: "School officer",
  school_facilitator: "School facilitator",
  finance_officer: "Finance officer",
  department_leader: "Department leader",
  auditor: "Auditor",
  admin: "Admin",
  super_admin: "Super admin",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  member: "Portal member with no staff access.",
  viewer: "Read-only observer for selected administration areas.",
  editor: "Publishes public content and learning content.",
  media_manager: "Manages media, sermons, devotions and Power Hour content.",
  events_coordinator: "Manages events, programmes and related public communication.",
  communications_officer: "Handles enquiries, mail, notices and member communication.",
  care_coordinator: "Coordinates prayer requests, follow-up and pastoral care records.",
  school_officer: "Runs GSOM admissions, students, operations, awards and fees.",
  school_facilitator: "Prepares learning content, marks work and supports students.",
  finance_officer: "Manages giving, donations, payment methods and finance exports.",
  department_leader: "Oversees members and ministry coordination for a department.",
  auditor: "Read-only governance access across operational records and audit history.",
  admin: "Senior operations access across content, people, school, finance and communication.",
  super_admin: "Protected security owner with full access, including users and access control.",
};

export const PERMISSION_GROUPS = [
  {
    key: "system",
    label: "System and access control",
    permissions: [
      { key: "system.dashboard.view", label: "View admin dashboard", description: "Open the staff dashboard and operational summary." },
      { key: "users.view", label: "View users", description: "See user profiles, status, roles and access summaries." },
      { key: "users.create", label: "Create users", description: "Create portal and staff accounts." },
      { key: "users.edit", label: "Edit user details", description: "Change profile, contact, address and administrative details." },
      { key: "users.activate", label: "Activate users", description: "Reactivate suspended or deactivated accounts." },
      { key: "users.suspend", label: "Suspend users", description: "Temporarily block account access." },
      { key: "users.delete", label: "Delete users", description: "Permanently remove unprotected accounts." },
      { key: "users.roles.assign", label: "Assign user roles", description: "Change member and staff role assignments." },
      { key: "users.delegate", label: "Delegate users", description: "Assign oversight responsibility and time-bound delegated access." },
      { key: "users.password.reset", label: "Reset user passwords", description: "Set temporary passwords and require a password change." },
      { key: "users.permissions.manage", label: "Manage permission overrides", description: "Grant or remove individual permissions for a user." },
      { key: "users.status.manage", label: "Manage account status", description: "Change lifecycle, membership and account status fields." },
      { key: "users.kyc.manage", label: "Manage KYC", description: "Review and update identity-verification status and notes." },
      { key: "users.audit.view", label: "View audit log", description: "Inspect sensitive administration history." },
      { key: "security.settings.manage", label: "Manage security settings", description: "Control security policy and privileged configuration." },
      { key: "access.review.manage", label: "Run access reviews", description: "Record periodic access reviews and remediation notes." },
    ],
  },
  {
    key: "content",
    label: "Public content",
    permissions: [
      { key: "hero.view", label: "View hero slides", description: "See homepage hero slide configuration." },
      { key: "hero.manage", label: "Manage hero slides", description: "Create, edit and delete homepage hero slides." },
      { key: "posts.view", label: "View posts", description: "See news and article drafts." },
      { key: "posts.create", label: "Create posts", description: "Create news and article drafts." },
      { key: "posts.edit", label: "Edit posts", description: "Edit news and article content." },
      { key: "posts.publish", label: "Publish posts", description: "Publish or unpublish posts." },
      { key: "posts.delete", label: "Delete posts", description: "Remove posts permanently." },
      { key: "events.view", label: "View events", description: "See events and schedules." },
      { key: "events.create", label: "Create events", description: "Create events." },
      { key: "events.edit", label: "Edit events", description: "Edit event details and visibility." },
      { key: "events.delete", label: "Delete events", description: "Remove events." },
      { key: "programmes.view", label: "View programmes", description: "See recurring ministry programmes." },
      { key: "programmes.manage", label: "Manage programmes", description: "Create, edit and remove ministry programmes." },
      { key: "media.view", label: "View media", description: "See the media library." },
      { key: "media.upload", label: "Upload media", description: "Add images and videos to the media library." },
      { key: "media.edit", label: "Edit media", description: "Edit media details and visibility." },
      { key: "media.delete", label: "Delete media", description: "Remove media records." },
      { key: "sermons.view", label: "View sermons", description: "See sermon entries." },
      { key: "sermons.manage", label: "Manage sermons", description: "Create, edit and remove sermon entries." },
      { key: "announcements.view", label: "View notices", description: "See member announcements." },
      { key: "announcements.manage", label: "Manage notices", description: "Create, edit and remove member announcements." },
      { key: "devotions.view", label: "View devotions", description: "See daily devotion entries." },
      { key: "devotions.manage", label: "Manage devotions", description: "Create, edit and remove devotions." },
      { key: "power_hours.view", label: "View Power Hour", description: "See Power Hour sessions." },
      { key: "power_hours.manage", label: "Manage Power Hour", description: "Create, edit and remove Power Hour sessions." },
      { key: "leaders.view", label: "View leaders", description: "See public leadership profiles." },
      { key: "leaders.manage", label: "Manage leaders", description: "Create, edit and remove public leadership profiles." },
    ],
  },
  {
    key: "website",
    label: "Website configuration",
    permissions: [
      { key: "site.view", label: "View site settings", description: "See website configuration." },
      { key: "site.identity.manage", label: "Manage identity", description: "Edit ministry name, contact details and identity settings." },
      { key: "site.appearance.manage", label: "Manage appearance", description: "Edit logo, theme and visual settings." },
      { key: "site.navigation.manage", label: "Manage navigation", description: "Edit menus and navigation structure." },
      { key: "site.pages.manage", label: "Manage page content", description: "Edit structured page content and site copy." },
    ],
  },
  {
    key: "people",
    label: "People and care",
    permissions: [
      { key: "members.view", label: "View members", description: "See member profiles and directory information." },
      { key: "members.edit", label: "Edit members", description: "Update member records and ministry details." },
      { key: "members.notes.manage", label: "Manage member notes", description: "Create and update pastoral or administrative notes." },
      { key: "healing.view", label: "View prayer requests", description: "See healing and deliverance requests." },
      { key: "healing.manage", label: "Manage prayer requests", description: "Update, follow up and close prayer requests." },
      { key: "prayer_points.manage", label: "Manage prayer points", description: "Create and edit public prayer points." },
      { key: "enquiries.view", label: "View enquiries", description: "See contact-form enquiries." },
      { key: "enquiries.assign", label: "Assign enquiries", description: "Assign enquiry ownership and follow-up." },
      { key: "enquiries.resolve", label: "Resolve enquiries", description: "Update resolution status and notes." },
      { key: "enquiries.delete", label: "Delete enquiries", description: "Remove enquiry records where permitted." },
    ],
  },
  {
    key: "communication",
    label: "Communication",
    permissions: [
      { key: "mail.view", label: "View mailbox", description: "Read the shared ministry mailbox." },
      { key: "mail.send", label: "Send mail", description: "Send email from the ministry mailbox." },
      { key: "mail.manage", label: "Manage mailbox", description: "Manage mailbox state and message organization." },
    ],
  },
  {
    key: "finance",
    label: "Finance",
    permissions: [
      { key: "giving.view", label: "View giving", description: "See member giving records." },
      { key: "giving.record", label: "Record giving", description: "Create member giving records." },
      { key: "giving.manage", label: "Manage giving", description: "Edit or remove giving records." },
      { key: "donations.view", label: "View donations", description: "See donation and checkout records." },
      { key: "donations.manage", label: "Manage donations", description: "Create, verify, edit and remove donation records." },
      { key: "payments.view", label: "View payment methods", description: "See payment methods and instructions." },
      { key: "payments.manage", label: "Manage payment methods", description: "Edit banks, mobile money and checkout instructions." },
      { key: "finance.export", label: "Export finance data", description: "Download finance reports and reconciliation data." },
    ],
  },
  {
    key: "school",
    label: "School of ministry",
    permissions: [
      { key: "school.view", label: "View school overview", description: "Open GSOM operational dashboards." },
      { key: "school.curriculum.manage", label: "Manage curriculum", description: "Manage programmes, modules and course structure." },
      { key: "school.intakes.manage", label: "Manage intakes", description: "Create and update intakes and intake communication." },
      { key: "school.schedule.manage", label: "Manage class schedule", description: "Create and update class sessions." },
      { key: "school.materials.manage", label: "Manage learning materials", description: "Publish notes, books and learning links." },
      { key: "school.assignments.manage", label: "Manage assignments", description: "Create and update assignments and exams." },
      { key: "school.applications.view", label: "View applications", description: "See GSOM applications." },
      { key: "school.applications.decide", label: "Decide applications", description: "Accept, reject and enrol applicants." },
      { key: "school.students.view", label: "View students", description: "See student records and progress." },
      { key: "school.students.manage", label: "Manage students", description: "Edit enrolment and student administration records." },
      { key: "school.grading.manage", label: "Grade submissions", description: "Mark assignments, tests and exams." },
      { key: "school.results.manage", label: "Manage results", description: "Release and correct academic results." },
      { key: "school.awards.manage", label: "Manage awards", description: "Issue and revoke certificates and awards." },
      { key: "school.fees.manage", label: "Manage school fees", description: "Record, verify and reconcile tuition fees." },
    ],
  },
] as const;

export type Permission = (typeof PERMISSION_GROUPS)[number]["permissions"][number]["key"];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) =>
  group.permissions.map((permission) => permission.key)
) as Permission[];

export const PERMISSION_COUNT = ALL_PERMISSIONS.length;

const CONTENT_VIEW: Permission[] = [
  "hero.view", "posts.view", "events.view", "programmes.view", "media.view",
  "sermons.view", "announcements.view", "devotions.view", "power_hours.view", "leaders.view",
];

const CONTENT_MANAGE: Permission[] = [
  "hero.manage", "posts.create", "posts.edit", "posts.publish", "posts.delete",
  "events.create", "events.edit", "events.delete", "programmes.manage",
  "media.upload", "media.edit", "media.delete", "sermons.manage",
  "announcements.manage", "devotions.manage", "power_hours.manage",
];

const SCHOOL_CONTENT: Permission[] = [
  "school.view", "school.curriculum.manage", "school.intakes.manage",
  "school.schedule.manage", "school.materials.manage", "school.assignments.manage",
];

const SCHOOL_OPERATIONS: Permission[] = [
  "school.view", "school.applications.view", "school.applications.decide",
  "school.students.view", "school.students.manage", "school.grading.manage",
  "school.results.manage", "school.awards.manage", "school.fees.manage",
];

const FINANCE_ACCESS: Permission[] = [
  "giving.view", "giving.record", "giving.manage", "donations.view",
  "donations.manage", "payments.view", "payments.manage", "finance.export",
];

const COMMUNICATION_ACCESS: Permission[] = [
  "announcements.view", "announcements.manage", "enquiries.view", "enquiries.assign",
  "enquiries.resolve", "enquiries.delete", "mail.view", "mail.send", "mail.manage",
];

const WEBSITE_ACCESS: Permission[] = [
  "site.view", "site.identity.manage", "site.appearance.manage",
  "site.navigation.manage", "site.pages.manage",
];

const READ_ONLY_OPERATIONS: Permission[] = [
  "system.dashboard.view", ...CONTENT_VIEW, "site.view", "members.view",
  "healing.view", "enquiries.view", "mail.view", "giving.view", "donations.view",
  "payments.view", "school.view", "school.applications.view", "school.students.view",
];

const ADMIN_OPERATIONS: Permission[] = [
  "system.dashboard.view", ...CONTENT_VIEW, ...CONTENT_MANAGE, ...WEBSITE_ACCESS,
  "members.view", "members.edit", "members.notes.manage", "healing.view",
  "healing.manage", "prayer_points.manage", ...COMMUNICATION_ACCESS,
  ...FINANCE_ACCESS, ...SCHOOL_CONTENT, ...SCHOOL_OPERATIONS,
];

function uniquePermissions(permissions: Permission[]): Permission[] {
  return [...new Set(permissions)];
}

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  member: [],
  viewer: uniquePermissions([
    "system.dashboard.view", "hero.view", "posts.view", "events.view", "programmes.view",
    "media.view", "sermons.view", "announcements.view", "devotions.view", "power_hours.view", "school.view",
  ]),
  editor: uniquePermissions(["system.dashboard.view", ...CONTENT_VIEW, ...CONTENT_MANAGE, ...SCHOOL_CONTENT]),
  media_manager: uniquePermissions([
    "system.dashboard.view", "media.view", "media.upload", "media.edit", "media.delete",
    "sermons.view", "sermons.manage", "devotions.view", "devotions.manage",
    "power_hours.view", "power_hours.manage", "posts.view", "events.view", "announcements.view",
  ]),
  events_coordinator: uniquePermissions([
    "system.dashboard.view", "events.view", "events.create", "events.edit", "events.delete",
    "programmes.view", "programmes.manage", "announcements.view", "announcements.manage",
    "media.view", "media.upload", "hero.view",
  ]),
  communications_officer: uniquePermissions([
    "system.dashboard.view", "members.view", ...COMMUNICATION_ACCESS, "posts.view", "events.view",
  ]),
  care_coordinator: uniquePermissions([
    "system.dashboard.view", "members.view", "members.edit", "members.notes.manage",
    "healing.view", "healing.manage", "prayer_points.manage",
    "enquiries.view", "enquiries.assign", "enquiries.resolve",
  ]),
  school_officer: uniquePermissions(["system.dashboard.view", "members.view", ...SCHOOL_CONTENT, ...SCHOOL_OPERATIONS]),
  school_facilitator: uniquePermissions([
    "system.dashboard.view", ...SCHOOL_CONTENT, "school.applications.view",
    "school.students.view", "school.grading.manage", "school.results.manage",
  ]),
  finance_officer: uniquePermissions(["system.dashboard.view", "members.view", ...FINANCE_ACCESS]),
  department_leader: uniquePermissions([
    "system.dashboard.view", "members.view", "members.edit", "members.notes.manage",
    "events.view", "events.create", "events.edit", "announcements.view", "healing.view", "school.view",
  ]),
  auditor: uniquePermissions([...READ_ONLY_OPERATIONS, "users.audit.view", "finance.export"]),
  admin: uniquePermissions(ADMIN_OPERATIONS),
  super_admin: ALL_PERMISSIONS,
};

export function isUserRole(role: string): role is UserRole {
  return (USER_ROLES as readonly string[]).includes(role);
}

export function isStaffRole(role: string): role is AdminRole {
  return role !== "member" && isUserRole(role);
}

export function roleBasePermissions(role: UserRole | AdminRole): Permission[] {
  return [...(ROLE_PERMISSIONS[role as UserRole] ?? [])];
}

export function effectivePermissions(
  role: UserRole | AdminRole,
  grants: readonly string[] = [],
  revokes: readonly string[] = []
): Permission[] {
  if (role === "super_admin") return [...ALL_PERMISSIONS];
  const valid = new Set<string>(ALL_PERMISSIONS);
  const effective = new Set<string>(ROLE_PERMISSIONS[role as UserRole] ?? []);
  for (const permission of grants) if (valid.has(permission)) effective.add(permission);
  for (const permission of revokes) effective.delete(permission);
  return [...effective] as Permission[];
}

export function hasPermission(
  session: { role: UserRole | AdminRole; permissions?: readonly Permission[] } | null,
  permission: Permission
): boolean {
  if (!session) return false;
  if (session.role === "super_admin") return true;
  return (session.permissions ?? roleBasePermissions(session.role)).includes(permission);
}

export function permissionLabel(permission: Permission): string {
  for (const group of PERMISSION_GROUPS) {
    const found = group.permissions.find((item) => item.key === permission);
    if (found) return found.label;
  }
  return permission;
}
