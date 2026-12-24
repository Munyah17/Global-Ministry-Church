# Dashboard portal role and feature guide

## Plan

- **Content type**: Reference and implementation roadmap
- **Goal**: Define the features, settings, dashboard priorities, access rules, and implementation order for every portal role
- **Audience**: Ministry leadership, administrators, developers, and future designers working on the portal
- **Content plan**: Audit the current product, define the target role model, map capabilities and settings, then sequence the work
- **Open questions**: Listed in [Decisions leadership needs to make](#decisions-leadership-needs-to-make)

This guide reviews the codebase at commit `bee490d` on 24 December 2026. It is a product blueprint and access-control reference, not a frozen release audit.

## TL;DR

The admin dashboard already has a strong operational foundation: role-aware navigation, statistics, work alerts, charts, content management, finance tools, mail, and school administration. The member and student portals are useful but much thinner. The main improvement is not more widgets. It is a clearer access model, task-first dashboards for each role, complete account settings, persistent audit trails, scoped staff permissions, safer destructive actions, and deeper member self-service.

Keep the current public, member, editor, admin, and super admin structure for the first implementation phase. Treat **student** as an enrollment state rather than a separate login role. Add capability scopes later so a staff member can receive finance, school, people, communication, or website access without receiving every admin power.

## What the research says

The recommendations below combine the current codebase with these established product and security principles:

- Dashboards should communicate critical information at a glance and support action, not become a collection of every available chart. Operational dashboards belong in front of time-sensitive work. Analytical views belong behind them. This follows Nielsen Norman Group's dashboard guidance
- Complex applications should reduce clutter without reducing capability, make important information visible, help users resume interrupted work, and offer flexible paths through multi-step work
- Access design should start with actors, tasks, resources, conditions, and damage potential. A permission matrix should exist before the screens are built
- Permissions need least privilege, deny-by-default enforcement, validation on every request, logging, and tests. This follows OWASP authorization guidance
- Mature products explain who can do what, why a person has access, and what happens when a role changes. GitLab's public permission matrix is a useful model for transparent access
- Church management systems commonly provide member self-service for profile, family, giving, events, volunteering, groups, documents, prayer, and communication preferences. ChurchCRM and comparable products validate that direction
- Student portals work best when the home page answers urgent questions first: what is due, what class is next, what do I owe, what result did I receive, and where do I continue learning
- Settings need scope separation: personal account, security, privacy, notifications, workspace, finance, integrations, and administrative policy should not sit in one long form

## Current product audit

| Surface | What exists now | Main gap |
| --- | --- | --- |
| Public website | Giving, prayer requests, GSOM application, application status, certificate verification, portal registration | Weak application-reference protection, no account continuity for anonymous applicants, no CAPTCHA or visible abuse controls |
| Member portal | Announcements, sermons, giving history, pledges, ministry sign-up, name and phone editing, school area | No forgot-password flow, voluntary password change, notification preferences, security settings, event RSVP, prayer tracking, receipts, family profile, or privacy controls |
| Student portal | Enrollment identity, timetable, materials, assignments, submissions, marker feedback, results, awards, fees, payment history, Stripe and Paynow tuition checkout | No task-ordered academic home, rubric display, separate feedback notifications, attendance, downloadable invoices and receipts, document upload, or progress tracking |
| Editor admin | Content sections for hero, posts, events, programmes, media, sermons, notices, devotions, Power Hour, and parts of school content | Editors see some links that lead to access-denied cards, sermons and notices cannot be edited, and there is no content work queue or revision history |
| Admin dashboard | Operational statistics, alerts, charts, activity, content, people, prayer, finance, mail, payments, site builder, raw settings, school administration | The single admin role spans too many sensitive domains, most deletes lack confirmation outside posts, sensitive data is fetched before display filtering, and settings are split across two surfaces |
| Super admin | Staff lifecycle, role assignment, leadership management, protected super-admin seats | No audit log, no security center, no session visibility, no login-attempt history, no formal break-glass process |
| Authentication | Supabase Auth for portal users, signed admin cookie for staff, forced password change for provisioned staff, per-request staff suspension and role revalidation | In-memory rate limiting, shared passcode identity, no MFA, no individual passcode-session revocation, `user_metadata` still participates in the forced-change check |

Important implementation references:

- `src/components/admin/admin-nav.tsx`: Admin navigation and role minimums
- `src/components/admin/guard.tsx`: Page-level authorization guard
- `src/lib/auth.ts`: Admin cookie, role rank, passcode handling, and session validation
- `src/app/api/admin/login/route.ts`: Staff and passcode sign-in
- `src/app/portal/(authed)/layout.tsx`: Portal guard and forced password-change redirect
- `src/app/portal/actions.ts`: Member profile, pledge, ministry, tuition, and password actions
- `src/app/portal/(authed)/school/page.tsx`: Student portal
- `src/app/admin/page.tsx`: Admin dashboard
- `supabase/schema.sql`: Tables, triggers, and row-level security policies

## Role model

Use these definitions consistently in product copy, code, database design, and documentation.

| Role or state | Type | Meaning |
| --- | --- | --- |
| Visitor | Anonymous | A person using public pages without an account |
| Applicant | Visitor or member state | A person who submitted a GSOM application but is not enrolled |
| Member | Base authenticated role | A person with a portal account. Members control only their own data |
| Student | Member state, not a separate login role | A member linked to a `school_students` row |
| Editor | Staff role | A public content publisher without access to people, finance, prayer requests, or security settings. School curriculum access requires the `school_content` scope |
| Admin | Senior operations role | A trusted operations user for members, care, communication, finance, school decisions, and website configuration |
| Super admin | Security owner | A protected staff role for staff lifecycle, access control, audit review, and system policy |
| Passcode admin | Break-glass access, not a role | Emergency shared access that currently receives admin powers. It should not be treated as a person or used for routine work |

Student status should remain separate from role because a person can be both a student and a staff member. The current single `profiles.role` column cannot represent overlapping assignments. Introduce scoped staff permissions before the ministry needs combinations such as “editor and school officer”.

## Target capability matrix

This matrix describes the recommended target, not only the current implementation. “Own” means the person can act only on their own records. “Scoped” means the person needs an explicit permission scope in addition to a staff role.

| Capability | Visitor | Member | Student | Editor | Admin | Super admin |
| --- | --- | --- | --- | --- | --- | --- |
| Read public content | Yes | Yes | Yes | Yes | Yes | Yes |
| Give through public checkout | Yes | Yes | Yes | Yes | Yes | Yes |
| Submit a prayer request | Yes | Yes | Yes | Yes | Yes | Yes |
| Apply to GSOM | Yes | Yes | Yes | Yes | Yes | Yes |
| Check public application status | Yes | Yes | Yes | Yes | Yes | Yes |
| Verify a certificate | Yes | Yes | Yes | Yes | Yes | Yes |
| Manage own profile | No | Own | Own | Own | Own | Own |
| Manage account security | No | Own | Own | Own | Own | Own |
| Manage notification preferences | No | Own | Own | Own | Own | Own |
| View giving history and receipts | No | Own | Own | Own | Own | Own |
| Create and cancel pledges | No | Own | Own | Own | Own | Own |
| Join ministries | No | Own | Own | Own | Own | Own |
| RSVP to events | No | Own | Own | Own | Own | Own |
| Track own prayer requests | No | Own | Own | Own | Own | Own |
| View own student timetable and materials | No | No | Own | No | No | No |
| Submit assignments | No | No | Own | No | No | No |
| View own results and certificates | No | No | Own | No | No | No |
| Pay tuition and view own fee balance | No | No | Own | No | No | No |
| Manage public content | No | No | No | Yes | Yes | Yes |
| Manage school curriculum content | No | No | No | Scoped | Yes | Yes |
| Grade submissions | No | No | No | No | Yes | Yes |
| Decide applications and enrol students | No | No | No | No | Yes | Yes |
| View and manage members | No | No | No | No | Yes | Yes |
| Manage prayer-care workflow | No | No | No | No | Yes | Yes |
| Manage enquiries and mail | No | No | No | No | Yes | Yes |
| Record giving and donations | No | No | No | No | Yes | Yes |
| Manage payment methods and reconciliation | No | No | No | No | Yes | Yes |
| Manage website identity and navigation | No | No | No | No | Yes | Yes |
| Manage staff accounts and roles | No | No | No | No | No | Yes |
| Manage security policy and integrations | No | No | No | No | No | Yes |
| View audit and security history | No | No | No | No | Limited | Yes |

The matrix preserves admin as a broad senior operations role during the transition because that matches the current product. Scopes let leadership delegate narrower work to staff who should not become full admins. Editors currently manage school curriculum, materials, schedules, and assignment briefs without a separate scope. The target model preserves that capability through `school_content` rather than making it automatic for every editor.

## Recommended staff scopes

Do not create many login roles too early. Add scopes that describe work areas. This mirrors mature permission systems without making the first implementation difficult.

| Scope | Work included | Recommended default |
| --- | --- | --- |
| `content` | Hero, posts, events, programmes, media, sermons, notices, devotions, Power Hour | Editor |
| `school_content` | Programmes, modules, intakes, materials, schedule, assignment briefs | Editor or school officer |
| `school_operations` | Applications, enrolment, grading, results, awards, student fees | Admin or school officer |
| `people` | Member records, household data, ministry assignment, member communications | Admin or pastoral operations staff |
| `care` | Prayer requests, follow-up status, pastoral notes | Admin or care team leader |
| `finance` | Giving, donations, payment methods, reconciliation, exports | Admin or finance officer |
| `communication` | Enquiries, mailbox, announcements, member messaging | Admin or communications officer |
| `website` | Identity, navigation, theme, contact, page content | Admin or web officer |
| `security` | Staff, roles, sessions, audit, policies, integrations | Super admin only |

A future `staff_scopes` table can connect one staff account to several scopes. Store scope grants with `granted_by`, `granted_at`, and optional expiry. Show an “effective access” view so a super admin can answer why a person has access.

## Public visitor and applicant guide

### Purpose

Help a visitor learn, give, request prayer, contact the ministry, apply to GSOM, and verify a certificate without creating an account.

### Features

- Browse public pages, events, sermons, devotions, ministries, leadership, and the Statement of Faith
- Give through Stripe or Paynow, or follow direct-transfer instructions
- Submit a contact enquiry or prayer request
- Apply to GSOM through `/school/apply`
- Receive a clear application reference and instructions for checking status
- Check application status through `/school/status`
- Verify a certificate through `/school/verify`
- Register for a member account or sign in

### Settings

Visitors have no account settings. Public forms still need clear choices:

- Contact consent and preferred reply channel
- Prayer-request privacy choice, where appropriate
- Donor receipt email
- Application email and phone confirmation

### Required improvements

1. Increase application-reference entropy and add persistent throttling to status lookups
2. Send or display a confirmation that tells the applicant exactly how to keep the reference safe
3. Add spam protection to public forms without blocking low-end devices
4. Explain what happens after application submission, including review stages and expected evidence
5. Keep certificate verification minimal so verification does not expose extra student data

## Member guide

### Purpose

Give each member one place to manage their participation in church life. The member portal should answer: what is happening, what needs my attention, where am I serving, what have I given, and how do I stay connected?

### Recommended home order

1. **Attention needed**: unread important announcements, open pledges, incomplete profile, or sign-in security issues
2. **Next gathering**: next service, event, or ministry commitment
3. **My giving**: recent gift, open pledge total, receipt download, and giving action
4. **My ministries**: joined ministries, leader contact, serving schedule, or join action
5. **My school**: application or enrollment summary when relevant
6. **Grow**: latest sermon, devotion, and Power Hour
7. **Prayer and care**: submit a request and track previous requests

### Feature catalog

| Area | Member features |
| --- | --- |
| Profile | Name, photo, phone, address, emergency contact, household or family links, contact visibility |
| Ministries | Join or leave ministries, view ministry leaders, see serving assignments, receive schedule reminders |
| Giving | Online giving, giving history, pledges, receipts, recurring gifts if supported, downloadable annual statement |
| Events | View events, RSVP, add to calendar, cancel RSVP, receive reminders |
| Prayer | Submit requests, choose privacy, track status, mark answered testimony if invited |
| Media | Sermons, devotions, Power Hour, bookmarks, continue listening or reading |
| Communication | Announcements, targeted ministry notices, read state, archive |
| Help | Contact support, request correction, ask for account help |

### Member settings

| Group | Controls |
| --- | --- |
| Profile and identity | Name, photo, phone, address, household details, preferred name |
| Security | Password, email change, MFA or passkey, active sessions, sign-out everywhere, sign-in alerts |
| Notifications | Announcements, events, ministry schedules, giving receipts, prayer updates, school notices, channel selection |
| Privacy | Directory visibility, contact visibility, prayer-request visibility, personalization choices |
| Data | Export own data, request correction, request account deletion |
| Accessibility and display | Theme, text size preference if supported, reduced-motion preference |

### Restrictions

Members must never see staff queues, other members' giving, prayer requests marked private, applications they do not own, payment configuration, or admin metadata. Member-facing actions should use row-level security directly wherever practical.

## Student guide

### Purpose

A student portal extends the member portal. It should answer: what class is next, what is due, what feedback did I receive, what do I owe, what materials do I need, and how do I prove completion?

### Recommended student home order

1. **Next class**: date, time, venue, join link, and calendar action
2. **Assignments due**: unsubmitted work, due date, late state, and submit action
3. **Feedback waiting**: newly graded work, comments, score, and revision instructions
4. **Fees**: balance, next deadline, payment action, and receipt history
5. **My programme**: progress, modules completed, current modules, required materials
6. **Materials**: notes, books, links, required reading, and downloads
7. **Results and awards**: released results, certificate download, verification link
8. **Notices**: intake updates, graduation information, schedule changes

### Feature catalog

| Area | Student features |
| --- | --- |
| Application | Draft continuation if added, submitted application, review status, decision note, required next step |
| Enrollment | Student number, programme, intake, enrollment date, status, academic contact |
| Schedule | Timetable, venue, meeting link, calendar export, cancellation notices |
| Materials | Programme materials, required reading, downloads, external links |
| Assignments | Briefs, due dates, submission status, draft save if added, file or text submission, withdrawal before grading |
| Exams | Schedule, instructions, results, retake status where applicable |
| Feedback | Score, grade, marker comments, rubric, graded date, revision guidance |
| Finance | Invoices, balance, payment history, receipts, payment plan if offered |
| Awards | Certificate download, certificate number, verification link, graduation status |
| Support | Academic contact, technical help, correction request |

### Student settings

Students use all member settings plus academic preferences:

- Assignment and grading notifications
- Schedule-change notifications
- Fee and receipt notifications
- Preferred learning-material download format where relevant
- Certificate name verification request

### Restrictions

Students can submit or withdraw only ungraded work that belongs to them. They cannot edit grades, alter ownership, view other students, change fees, or release certificates. The existing submission triggers are the right direction and should be covered by tests.

## Editor guide

### Purpose

Let trusted communicators publish accurate content without exposing pastoral, financial, or security-sensitive data.

### Recommended editor home order

1. **Drafts and work in progress**: content saved but not published
2. **Publishing queue**: upcoming events, devotions, Power Hour sessions, sermons, and notices
3. **Content health**: missing media, missing dates, hidden items, broken links, unpublished required materials
4. **Recent publishing activity**: what changed, who published it, and when
5. **Quick actions**: new post, event, devotion, sermon, announcement, media item

### Feature catalog

| Area | Editor features |
| --- | --- |
| Hero | Create, edit, reorder, publish, hide, and preview slides |
| Posts | Create, edit, publish, unpublish, preview, and manage metadata |
| Events | Create, edit, schedule, publish, cancel, and manage locations |
| Programmes | Manage recurring public programmes and service descriptions |
| Media | Add, edit, categorize, and audit media items. Add real upload support if storage is configured |
| Sermons | Create, edit, publish, and attach media |
| Notices | Create, edit, publish, expire, and target audience where needed |
| Devotions | Create, edit, schedule, and publish daily readings |
| Power Hour | Create, edit, and attach audio or video |
| School content | Curriculum, modules, materials, schedules, and assignment briefs only when granted `school_content` |

### Editor restrictions

Editors should not access member lists, giving, donations, prayer requests, applications, student records, grades, mail, payment methods, staff management, security settings, or raw system settings. If leadership decides editors should manage school curriculum, grant the narrower `school_content` scope rather than widening access to students.

### Editor settings

Editors use personal account, security, and notification settings. Staff-specific notification choices can include publishing reminders, failed media links, and content review assignments. Editors do not need organization-level settings.

### Required improvements

1. Add edit support for sermons and notices so editors do not delete and recreate content
2. Add preview and publish-state clarity across content types
3. Add destructive-action confirmation with the object name in the dialog
4. Align navigation with actual access so editors never see links that lead to access-denied cards
5. Add content audit history for create, update, publish, hide, and delete actions

## Admin guide

### Purpose

Support daily ministry operations. Admins coordinate people, care, communication, finance, school operations, and website configuration. This role requires strong accountability because it crosses sensitive domains.

### Recommended admin home order

1. **Needs action**: new prayer requests, pending donation verification, open applications, unread enquiries, failed mail or configuration problems
2. **Today**: events, classes, deadlines, meetings, and scheduled publications
3. **People**: new members, incomplete records, ministry changes, care follow-up
4. **School pipeline**: applications by status, enrolments, grading queue, unpaid fees
5. **Finance snapshot**: received gifts, pending verification, monthly trend, reconciliation exceptions
6. **Communication**: unread mail, recent enquiries, announcements requiring approval
7. **System health**: missing SMTP, IMAP, Stripe, Paynow, Supabase, or storage configuration

### Feature catalog

| Area | Admin features |
| --- | --- |
| Members | Search, view, correct, activate, deactivate, assign ministries, manage member-facing access |
| Care | Review prayer requests, assign follow-up, update status, record pastoral notes with strict privacy |
| Enquiries | Read, assign, mark resolved, reply, and retain contact history |
| Mail | Read inbox, compose, reply, track sent mail, manage signatures |
| School operations | Decide applications, enrol students, grade submissions, release results, issue awards, manage student fees |
| Giving | Record gifts, correct mistakes with audit history, manage pledges, produce statements |
| Donations | Verify transfers, mark received or refunded, reconcile checkouts, export finance reports |
| Payments | Manage bank, mobile, card, and manual payment instructions |
| Website | Identity, contact, navigation, theme, service times, page content, giving settings |
| Reports | Membership, giving, school, attendance, communication, and export views |

### Admin restrictions

Admins should not manage staff accounts, change super-admin access, alter security policy, rotate secrets, view authentication secrets, or erase audit history. Routine admin work should happen in a named staff account rather than the shared passcode.

### Admin settings

| Group | Controls |
| --- | --- |
| Personal account | Profile, password, MFA, active sessions |
| Staff notifications | Prayer requests, applications, donations, enquiries, grading, system failures |
| Communication | Mail signature, reply-to identity, mailbox preferences |
| Operations preferences | Default filters, dashboard density, preferred report period |
| Website and ministry configuration | Site identity, contact details, navigation, service times, giving instructions |
| Finance configuration | Payment methods, proof-of-payment destination, reconciliation preferences |

### Required improvements

1. Split personal staff preferences from organization settings in the interface
2. Add persistent audit records for every create, update, delete, role change, payment correction, application decision, grade release, and settings change
3. Replace remaining one-click deletes with named confirmation or an undo window
4. Move enquiries from the local JSONL file into durable database storage, then add read, assigned, resolved, and archived states
5. Make dashboard queries permission-aware before fetching sensitive data, including the school-application count currently visible to editors
6. Add finance export and reconciliation states rather than treating donation status as the whole finance workflow

## Super admin guide

### Purpose

Protect the platform. The super admin governs staff access, security policy, audit review, protected configuration, and account recovery. This is not a daily content or finance role.

### Recommended security-center home order

1. **Security alerts**: failed sign-in spikes, new staff grants, passcode use, suspicious sessions, disabled integrations
2. **Staff access**: active staff, suspended staff, pending password changes, role grants, scope grants
3. **Audit review**: recent sensitive actions with actor, target, before and after values, timestamp, and IP where appropriate
4. **Session control**: active admin sessions, forced sign-out, token revocation, passcode rotation status
5. **Integration health**: Supabase, SMTP, IMAP, Stripe, Paynow, storage, backup status
6. **Policy**: MFA enforcement, session lifetime, password policy, break-glass process, retention rules

### Feature catalog

| Area | Super-admin features |
| --- | --- |
| Staff lifecycle | Create, edit, suspend, reactivate, demote, delete, reset password, require password change |
| Roles and scopes | Assign roles, grant scopes, revoke scopes, inspect effective access |
| Security policy | Require MFA, set session lifetime, manage login throttling, configure passkeys when available |
| Break glass | Rotate passcode, review passcode use, disable passcode access, document emergency use |
| Audit | Search and export audit events, investigate actor and target history |
| Integrations | Check integration status without exposing secret values |
| Data governance | Export, retention, deletion requests, backups, restore coordination |
| Protected leadership content | Manage leadership profiles when leadership data remains restricted |

### Super-admin restrictions and safeguards

- Do not use the super-admin account for routine publishing or finance work
- Require MFA before enabling full super-admin access
- Keep at least two protected super-admin seats to reduce lockout risk
- Never create or grant super-admin access through ordinary application actions
- Alert other super admins when a super-admin session signs in or changes access
- Log every super-admin action

### Passcode policy

The shared passcode should become explicit break-glass access or be removed in production. If leadership keeps it:

- Store it only in deployment secrets
- Rotate it on a documented schedule and after any staff departure
- Alert super admins after every passcode sign-in
- Show “break-glass admin” in the interface rather than a person’s name
- Log every action under a distinct passcode session identifier
- Prefer disabling it when named staff accounts and recovery are reliable

## Settings architecture

Separate settings by scope and risk. Do not put personal preferences, ministry configuration, finance configuration, and security policy into one long page.

| Settings area | Member | Student | Editor | Admin | Super admin |
| --- | --- | --- | --- | --- | --- |
| Profile and identity | Own | Own | Own | Own | Own |
| Password, MFA, sessions | Own | Own | Own | Own | Own |
| Personal notifications | Own | Own | Own | Own | Own |
| Academic notifications | No | Own | No | No | No |
| Privacy and data choices | Own | Own | Own | Own | Own |
| Staff work notifications | No | No | Own | Own | Own |
| Website identity and navigation | No | No | No | Yes | Yes |
| Ministry and people configuration | No | No | No | Yes | Yes |
| School configuration | No | No | No | Yes | Yes |
| Finance and payment configuration | No | No | No | Yes | Yes |
| Mail and communication configuration | No | No | No | Yes | Yes |
| Staff, roles, and scopes | No | No | No | No | Yes |
| Security policy | No | No | No | No | Yes |
| Integrations and deployment health | No | No | No | Read-only health | Yes |
| Audit and access review | No | No | No | Limited | Yes |

Every settings section should follow the same pattern:

1. A heading that names the scope
2. A short explanation of who is affected
3. Grouped controls with current state visible
4. Local save behavior or a clear staged review
5. Confirmation for risky or irreversible changes
6. Feedback after saving, including errors and recovery guidance
7. Audit history for security, finance, access, and organization-level changes

## Navigation architecture

### Member portal navigation

Use task language and keep the menu short:

- **Home**
- **Church life**: announcements, events, ministries, prayer
- **School**
- **Giving**
- **Media**: sermons, devotions, Power Hour
- **Account**: profile, settings, sign out

The current flat menu can remain during the first phase, but “Profile” should become “Account” once security, notifications, privacy, and data settings exist.

### Admin navigation

Group the current large navigation into work areas:

- **Overview**
- **Content**: hero, posts, events, programmes, media, sermons, notices, devotions, Power Hour
- **People and care**: members, healing, enquiries
- **School**: overview, applications, students, programmes, intakes, schedule, assignments, materials
- **Finance**: giving, donations, payment methods, reports
- **Communication**: mail, announcements, contact settings
- **Website**: identity, appearance, navigation, pages, service times
- **System**: staff, roles, audit, integrations, security, settings

This structure reduces scanning effort while preserving direct access. Show only entries the signed-in person can use. If an item is visible but read-only because of scope, label it “View” rather than letting the person discover the restriction after opening it.

## Experience quality bar

Apply these rules across all dashboards and portals.

### Dashboard design

- Put the three most important role-specific answers at the top
- Prefer work queues and exceptions over decorative charts
- Use charts only when they answer a recurring operational or analytical question
- Make every metric clickable when it represents records the person can manage
- Show time period, data freshness, and filtering context near metrics
- Do not show editors financial or pastoral counts they cannot act on

### Tables and queues

- Support search, filter, sort, pagination, and deep links for state
- Keep filters in the URL, continuing the pattern already used by many admin pages
- Use clear workflow states such as submitted, reviewing, waiting, approved, rejected, paid, pending, and archived
- Distinguish empty, filtered-empty, loading, partial, and error states
- Give every empty state one useful next action
- Support bulk actions only with selection count, scope confirmation, progress, and partial-failure reporting

### Forms

- Use labels, correct input types, autocomplete, inline validation, and clear save feedback
- Warn before navigation when a form has unsaved changes
- Keep sensitive actions behind confirmation or recent authentication
- Use specific button labels such as “Publish sermon”, “Save payment method”, or “Delete event”
- Never use a silent save for high-impact changes

### Destructive actions

- Name the object and consequence: “Delete the 24 December sermon?”
- Use a real confirmation dialog, not an unlabeled browser submit
- Prefer archive or reversible states where the domain allows it
- Record actor, action, target, previous value, new value, and timestamp

### Accessibility and mobile

- Support keyboard operation and visible focus everywhere
- Do not communicate status by color alone
- Use semantic tables, buttons, links, labels, and headings
- Make high-value member and student tasks complete on a phone, including application, payment, assignment submission, and schedule viewing
- Respect reduced-motion preferences
- Test long names, long announcements, missing images, and low-bandwidth media

## Security and privacy requirements

These requirements should govern every implementation phase.

1. **Enforce access server-side**: Hidden links are not authorization. Every page, server action, API route, and database policy must check permission independently
2. **Deny by default**: New admin pages should fail closed until a role or scope is explicitly granted
3. **Use named staff accounts**: Shared access prevents accountability
4. **Move sensitive flags to trusted metadata**: `must_change_password` enforcement should rely on `app_metadata`, not user-editable `user_metadata`
5. **Add MFA**: Prioritize super admins and admins, then offer it to all members
6. **Persist login protection**: In-memory throttling does not survive serverless cold starts or scale across instances
7. **Audit sensitive actions**: Record authentication events, authorization failures, role changes, staff lifecycle, payment corrections, application decisions, grading, settings changes, deletes, exports, and passcode use
8. **Protect pastoral data**: Prayer requests and care notes can contain sensitive personal information. Restrict scope, log access where appropriate, and avoid exposing them in broad activity feeds
9. **Protect financial data**: Limit finance access, separate verification from reconciliation where possible, and export only through audited actions
10. **Keep service keys server-only**: Continue using Supabase row-level security for member reads and writes. Use the service role only in tightly controlled server paths
11. **Test authorization**: Add integration tests for every role and sensitive resource before expanding the permission system

## Implementation roadmap

### Phase 1: Safety and consistency

Complete these items before adding large new feature areas.

1. Add an `admin_audit_log` table and write audit events in server actions
2. Align navigation, guards, and server-action permissions for school applications, students, prayer points, and members
3. Stop fetching sensitive dashboard data for roles that cannot view it
4. Require confirmation for destructive actions
5. Add edit support for sermons and announcements
6. Make Supabase write errors visible rather than silently ignoring failed mutations
7. Add forgot-password and self-service password reset for members
8. Restrict forced password-change checks to `app_metadata`
9. Replace in-memory login throttling with persistent throttling or infrastructure protection
10. Add `/admin` authorization coverage in middleware or an equivalent defense-in-depth layer
11. Move enquiries from the local JSONL file into durable database storage so assignment, resolution, audit history, and multi-instance deployment can work

### Phase 2: Role-aware dashboard work queues

1. Rebuild the admin home around role-specific attention queues
2. Group admin navigation into overview, content, people and care, school, finance, communication, website, and system
3. Add editor-specific drafts, publishing queue, and content-health cards
4. Add admin-specific school, care, finance, and communication queues
5. Add super-admin security alerts and staff-access summary
6. Make all empty, filtered-empty, error, loading, and partial states explicit

### Phase 3: Member self-service and settings

1. Add account settings sections for security, notifications, privacy, data, and active sessions
2. Add forgot-password recovery, email-change flow, and sign-out-everywhere support
3. Add event RSVP and member-facing prayer tracking
4. Add giving receipts and downloadable statements
5. Expand profile management with photo, household, and contact preferences
6. Add read states or archive behavior for announcements

### Phase 4: Student experience depth

1. Reorder the student home around next class, due work, feedback, fees, progress, and materials
2. Add due-date and grading notifications
3. Add rubric display and clearer feedback notifications
4. Add downloadable invoices, receipts, and clearer balance summaries
5. Add copyable certificate verification URLs alongside the existing certificate download and verification code
6. Add application document upload if GSOM requires evidence
7. Add attendance tracking only after leadership defines the attendance policy

### Phase 5: Scoped staff permissions and governance

1. Add staff scopes for content, school content, school operations, people, care, finance, communication, website, and security
2. Build an effective-access screen for each staff member
3. Show affected-user counts before changing a role or scope
4. Add MFA enforcement for admin and super-admin roles
5. Convert the shared passcode into audited break-glass access or disable it in production
6. Add scheduled access reviews and exports for leadership

## Acceptance criteria

Use these criteria to decide whether the portal improvement is complete.

- A member can update profile details, manage security, control notifications, review giving, join a ministry, and find help without staff assistance
- A student can answer what class is next, what is due, what feedback was released, what is owed, and where the certificate is from the first screen
- An editor can complete all publishing work without seeing finance, pastoral, member, student, or security data
- An admin can process the daily queue without opening unrelated sections
- A super admin can answer who has access, why they have it, what changed, who changed it, and how to revoke it
- Every sensitive mutation has an audit record
- Every destructive action names the affected object and requires confirmation or supports undo
- Every unauthorized request fails server-side, even when the interface hides the action
- Every settings control explains its scope, consequence, state, and save behavior
- Core member and student tasks can be completed on a phone
- Permission tests cover at least one allowed and one denied case for every sensitive resource

## Decisions leadership needs to make

1. Should editors manage school curriculum, or should school content belong only to a school officer?
2. Should finance access be separated from general admin access now or after scoped permissions arrive?
3. Should public self-registration remain open, or should new member accounts require approval?
4. Which channels matter most for notifications: email, WhatsApp, SMS, or in-app notices?
5. Should members appear in a directory, and what privacy controls should the ministry offer?
6. Should the shared admin passcode remain as break-glass access after named staff accounts and recovery become reliable?
7. Should prayer requests be visible to all admins, a smaller care team, or only assigned pastoral staff?
8. Does GSOM need attendance, document upload, payment plans, or certificates before other student features?

## Research sources

- [Nielsen Norman Group: Dashboards: Making Charts and Graphs Easier to Understand](https://www.nngroup.com/articles/dashboards-preattentive/)
- [Nielsen Norman Group: 8 Design Guidelines for Complex Applications](https://www.nngroup.com/articles/complex-application-design/)
- [OWASP: Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP: Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [GitLab Docs: Roles and permissions](https://docs.gitlab.com/user/permissions/)
- [GitLab Docs: Custom roles](https://docs.gitlab.com/user/custom_roles/)
- [ChurchCRM Docs: Features overview](https://docs.churchcrm.io/getting-started/features-overview)
- [Settings Page Information Architecture Guide](https://setting.page/settings-page-information-architecture-ux-guide-template-checklist)
- [Higher Education Marketing: Student portal best practices](https://www.higher-education-marketing.com/blog/student-portal-best-practices-for-schools-to-follow)
- [UITOP: Role-Based Access Control in SaaS](https://uitop.design/blog/role-based-access-control-in-saas-ux-and-development-best-practices)
