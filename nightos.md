You are a senior full stack engineer, product architect, UX designer, database engineer, and QA lead working inside the NightOps OS repository.

The ORA Staff Command section is currently unacceptable.

Multiple pages are nearly empty, show weak placeholder messages, have no creation actions, use poor typography, waste most of the screen, and fail to behave like a real venue operations platform.

Fix the entire ORA Staff Command experience completely.

Do not only redesign the empty states.

Build the actual operational workflows, forms, tables, filters, actions, database connections, permissions, loading states, mobile layouts, and error handling required for every page.

Do not stop after creating an implementation plan.

Inspect the repository, understand the existing architecture, then implement and test everything.

1. Pages that must be fixed

Audit and rebuild all of these routes:

Workforce Command
Team Directory
Departments and Roles
Schedule and Rotas
Attendance
Live Deployment
Tasks and Checklists
Performance
Payroll Inputs
Uniforms and Assets
Documents and Compliance
Time Off
Training
Workforce Reports
Staff Settings
Promoters
Approvals
Incidents
Social Command
Show Command
Reports
White Label

No route may remain as an empty black screen with a single line of text.

Every route must provide real operational value even when the database contains zero records.

2. Fix the typography immediately

The current sidebar text looks oversized, cramped, inconsistent, and unfinished.

Create a disciplined ORA typography system.

Use the existing project font when suitable. Otherwise use Inter, Geist, or another professional sans serif already available in the repository.

Desktop typography:

Page title between 22px and 26px
Section title between 16px and 18px
Sidebar navigation text between 13px and 14px
Table text between 13px and 14px
Labels between 11px and 12px
Supporting text between 12px and 13px
Proper line height between 1.4 and 1.6

Mobile typography:

Page title between 20px and 22px
Navigation text between 14px and 15px
Body text no smaller than 13px
Buttons must remain readable and touch friendly

Remove default browser font styling.

Remove oversized plain white text.

Use clear hierarchy with white, muted grey, ORA gold, green, amber, and red only where meaningful.

3. Rebuild the sidebar

The sidebar is currently too narrow, visually crowded, difficult to scan, and poor on mobile.

Desktop sidebar requirements:

Width between 250px and 280px
ORA logo and venue command identity at the top
Venue selector with proper spacing
Live venue status directly below
Collapsible navigation groups
Consistent icons
Clear active state using ORA gold
Hover states
Tooltips when collapsed
User account card fixed at the bottom
Smooth collapse animation
Preserve selected route after refresh
Prevent text clipping
Do not use visible default browser outlines around active links
Use an intentional active background, left accent, and text treatment

Mobile sidebar requirements:

Replace permanent sidebar with a slide over drawer
Add a visible menu button in the header
Drawer width should use approximately 86 percent of the screen
Add a dark backdrop
Close when the user selects a route
Close with Escape
Lock body scrolling while open
Keep venue selector and user account accessible
Do not allow horizontal overflow
Ensure every menu item has at least a 44px touch target
4. Create a shared page structure

Every operational page must use the same professional structure.

Top area:

Eyebrow label
Page title
Short explanation
Relevant primary action
Optional secondary action
Search
Notifications
Quick actions

Main content:

KPI summary cards
Filters
Tabs where required
Data table, board, timeline, calendar, or analytics view
Proper empty state when no records exist
Loading skeleton only while data is loading
Error state with retry action
Pagination when required

Do not display loading skeletons indefinitely.

Skeletons must disappear when the request succeeds, returns empty data, or fails.

5. Empty state standard

Every empty state must contain:

Relevant icon
Clear title
Helpful explanation
Primary creation action
Optional secondary action
Example of what will appear after records are added

Example:

Title: No checklists created yet

Description: Create opening, closing, safety, cleaning, and event checklists for ORA teams.

Primary action: Create checklist

Secondary action: Use template

Do not use vague messages such as “No records for ORA.”

Do not leave the user trapped with no action.

6. Tasks and Checklists

Build a complete checklist management workspace.

Include:

Overview cards for total tasks, overdue, completed today, and completion rate
Tabs for All, Today, Overdue, Templates, and Archived
Create task button
Create checklist button
Template library
Filters for department, assignee, priority, status, date, and shift
Table and board view
Recurring task support
Opening and closing checklist templates
Assignment to staff, role, department, or venue
Due time
Priority
Notes
Attachments
Photo proof
Completion approval
Activity history
Real time status updates

Create modal or drawer forms with validation.

Do not use static sample cards unless clearly labelled as template previews.

7. Attendance

Build a real attendance command centre.

Include:

Today summary
Checked in staff
Late staff
Absent staff
On break
Overtime
From and to date filters
Department filter
Staff filter
Shift filter
Export button
Manual check in
Manual check out
Correct attendance
Add attendance record
Attendance detail drawer
Location or device information when available
Correction approval flow
Daily table
Weekly summary

The empty state must provide:

Add attendance record
Create shift
Import attendance

Do not leave only date fields and an empty page.

8. Staff Performance

Build a real performance workspace.

Include:

Overall performance score
Attendance score
Task completion rate
Punctuality
Guest feedback
Manager evaluations
Incident involvement
Training completion
Recognition and warnings
Trends over time
Department comparison
Staff ranking
Create evaluation
Add note
Set performance goal
Review history
Export report

Performance must not depend only on attendance records.

Allow managers to create evaluations manually.

9. Uniforms and Assets

Build a complete inventory and staff asset system.

Include:

Total inventory
Assigned assets
Available assets
Low stock
Damaged items
Asset categories
Uniform sizes
Issue item to staff
Return item
Transfer item
Mark damaged
Retire item
Add inventory item
Import inventory
Asset history
Staff assignment history
Barcode or QR field
Cost
Supplier
Condition
Storage location

The primary action must be visible immediately.

10. Time Off

Build a complete leave management system.

Include:

Pending requests
Approved requests
Declined requests
Upcoming leave
Calendar view
List view
Request time off
Create request for employee
Approve
Decline
Request changes
Leave balance
Leave type
Partial day support
Attachment support
Manager notes
Conflict detection with shifts
Team coverage warning
Approval history

Managers must not be forced to wait for staff to create the first record.

11. Documents and Compliance

Build a compliance command centre.

Include:

Total documents
Expiring soon
Expired
Missing
Verified
Upload document
Add certification
Request document from staff
Document categories
Expiry date
Issue date
Verification status
Staff association
Department association
Preview
Download
Replace
Archive
Reminder configuration
Compliance matrix
Audit history

Support drag and drop upload.

Validate file size and type.

Use secure storage and signed URLs where appropriate.

12. Incidents

Fix the screen that remains stuck on “Loading incidents.”

Implement:

Correct loading lifecycle
Query timeout protection
Error state
Retry action
Empty state
Create incident
Open, investigating, resolved, and closed statuses
Severity
Category
Location
Date and time
People involved
Witnesses
Description
Attachments
Photos
Assigned investigator
Corrective actions
Resolution
Activity timeline
Export incident report

The counters must be calculated from real records.

Never show loading forever.

13. Promoters

Build a full promoter management and commission workspace.

Include:

Active promoters
Tonight bookings
Guests generated
Revenue generated
Commission due
Promoter table
Add promoter
Invite promoter
Assign commission plan
Promoter profile
Referral or booking code
Guest list performance
Booking conversion
Spend generated
Payment status
Commission calculation
Settlement history
Notes
Suspension
Archive
Export statement

The top right action must not be partially hidden or clipped.

14. Departments and Roles

Build:

Department list
Role list
Add department
Add role
Edit
Archive
Permissions
Staff count
Reporting structure
Venue access
Default shift rules
Department head
Role hierarchy
Permission matrix

Confirm that role creation actually writes to the database.

15. Schedule and Rotas

Build:

Day view
Week view
Month view
Shift creation
Drag and drop scheduling
Copy previous week
Shift templates
Publish schedule
Draft schedule
Staff availability
Conflicts
Overtime warning
Understaffing warning
Department filters
Role filters
Mobile schedule list
Staff notification after publishing
16. Live Deployment

Build a live venue floor staffing view.

Include:

Current shift
Staff by zone
Staff by department
Checked in status
Break status
Assignment status
Reassign staff
Send instruction
Request backup
Mark unavailable
Floor or zone layout
Incident shortcut
Live updates
Operations timeline
17. Payroll Inputs

Build:

Payroll period
Regular hours
Overtime
Late deductions
Absence deductions
Bonuses
Commissions
Adjustments
Approval status
Add adjustment
Import payroll data
Export payroll file
Lock payroll period
Audit history

Do not build payroll payments unless already part of the product scope.

This page manages verified payroll inputs.

18. Training

Build:

Training catalogue
Assigned training
Completion rate
Expiring certifications
Create training
Assign training
Upload training material
Quiz or assessment
Completion record
Due date
Reminder
Staff progress
Department progress
Certificates
Training history
19. Workforce Reports

Build reports for:

Attendance
Scheduling
Overtime
Absence
Performance
Task completion
Staff turnover
Training
Compliance
Payroll inputs
Assets
Time off

Add date filters, venue filters, department filters, export, and print support.

20. Staff Settings

Build real settings for:

Attendance rules
Late tolerance
Overtime rules
Break rules
Shift rules
Leave policies
Approval routing
Notification channels
Document expiry reminders
Performance scoring
Task defaults
Staff invite settings
Data retention
Permission defaults
21. Mobile requirements

This is mandatory.

Test all pages at:

360px
390px
430px
768px
1024px
1440px
1920px

Mobile layout rules:

No horizontal page scrolling
Tables transform into cards or horizontally scroll inside their own container
Filters open inside a bottom sheet or drawer
Primary action remains visible
Header controls do not overflow
Modals fit the viewport
Forms use one column
Inputs use at least 44px height
Buttons use at least 44px touch targets
Sticky mobile action bar where useful
Sidebar becomes a drawer
KPI cards stack correctly
Charts remain readable
Empty states remain centred and compact
Long labels wrap correctly
No clipped content
No tiny text
No hidden actions
22. Database and API rules

Inspect the existing Supabase schema before creating anything.

Reuse existing normalized tables and helper functions wherever possible.

Do not invent duplicate tables when a correct table already exists.

All data must be scoped by:

Organization
Venue
User permissions
Staff role where required

Implement or verify:

Row level security
Insert policies
Update policies
Delete or archive policies
Venue membership checks
Organization membership checks
Platform owner access
Audit logs
Created by fields
Updated by fields
Timestamps
Soft deletion where appropriate

Do not use the service role key in browser code.

Do not expose secrets.

Do not disable row level security to make features work.

23. Forms and interactions

Every create and edit action must:

Open a modal, drawer, or dedicated form
Validate required fields
Show helpful validation messages
Disable submission while saving
Prevent duplicate submissions
Show success feedback
Show failure feedback
Refresh the relevant data
Close only after success
Preserve user input after a recoverable failure

All destructive actions require confirmation.

Use archive instead of permanent deletion where appropriate.

24. Loading and error states

Fix all infinite loading problems.

Every query must have:

Loading state
Success state
Empty state
Error state
Retry action
Timeout handling
Logging in development
User friendly message in production

Never silently swallow errors.

Never show skeletons after data has finished loading.

Never show “Loading” forever.

25. Design quality

The experience must feel like a premium nightlife operations command system.

Use:

Deep black and charcoal surfaces
Controlled ORA gold accents
Thin subtle borders
Layered panels
Consistent spacing
Clear hierarchy
Refined hover effects
Smooth 150ms to 250ms transitions
Status colours with strong contrast
Professional icons
Compact but readable information density

Avoid:

Giant empty black areas
Oversized text
Default HTML controls
Random border boxes
Excessive gold
Excessive gradients
Fake data presented as real
Dead buttons
Placeholder pages
Layout shifts
Hidden primary actions
Tiny mobile controls
26. Shared components

Create reusable components instead of duplicating UI.

Required shared components should include:

StaffPageHeader
MetricCard
EmptyState
ErrorState
LoadingState
DataTable
MobileRecordCard
FilterBar
FilterDrawer
StatusBadge
ConfirmationDialog
FormDrawer
ActivityTimeline
ExportMenu
DateRangePicker
VenueScopeSelector
PermissionGate
MobileActionBar

Use the existing design system where possible.

Do not create conflicting component systems.

27. Quick actions

Make the Quick Action button functional.

It should open context aware actions based on the current page.

Examples:

Add staff
Create shift
Add attendance
Create checklist
Report incident
Upload document
Issue asset
Create time off request
Add promoter
Send staff announcement
28. Acceptance tests

The work is not complete until all of these pass.

Every sidebar route opens successfully
Every page has a meaningful zero data state
Every page has at least one useful creation action
Creation forms save real records
Edited records persist
Archived records disappear from active views
Loading states finish
Errors show retry actions
Venue scoping works
Permissions work
Platform owner access works
Desktop sidebar is readable
Mobile navigation works
No horizontal page overflow
No clipped buttons
No default browser typography
No dead controls
No console errors
No TypeScript errors
No lint failures
Production build succeeds
Vercel deployment succeeds
29. Required execution process

Work in this order:

Audit all staff routes and components
Audit the database schema and policies
Fix shared shell, typography, header, sidebar, and responsive system
Fix loading and error handling
Build shared operational components
Implement each staff route
Connect real database mutations
Test permissions and venue scope
Test desktop
Test mobile
Run lint
Run type checking
Run production build
Fix every issue found
Commit and push the completed work

Do not tell me the pages are empty because the database has no records.

A professional application must still provide controls, guidance, templates, creation flows, and useful summaries when the database is empty.

Do not return only an explanation.

Implement the system.

At completion, report:

Files changed
Routes completed
Database changes
Policies added or changed
Mobile fixes
Tests performed
Build result
Remaining blockers
Commit hash
Deployment URL
You have not enough Humanizer words left. Upgrade your Surfer plan.