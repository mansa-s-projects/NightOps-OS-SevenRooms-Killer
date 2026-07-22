GO GOD MODE MASTER FIX PROMPT

You are now acting as a senior product engineer, UX architect, QA lead, and nightlife operations software specialist.

You are working inside the NightOps OS codebase.

Your mission is to fully repair, redesign, connect, and production harden the entire Floor and Tables module, global navigation actions, user account menu, notification system, and Staff Command experience.

Do not make cosmetic mockups.

Do not create fake buttons.

Do not leave placeholder interactions.

Every visible control must work, persist data correctly, respect venue permissions, and behave correctly on desktop, tablet, and mobile.

1. Start With a Full Audit

Before changing anything, inspect the existing implementation and identify:

Every page involved
Every component involved
Every Supabase table involved
Every server action and API route involved
Every button without a working handler
Every button using placeholder alerts
Every form that does not save
Every mutation that does not refresh the UI
Every database query missing venue isolation
Every drag and drop issue
Every notification control that does nothing
Every empty state that provides no useful next action
Every desktop layout that breaks on mobile
Every hardcoded user name
Every route that exists visually but is not operational

Create a temporary internal audit checklist, then resolve every confirmed issue.

Do not stop after listing problems.

Fix them.

2. Global Header and Top Action Buttons

The global top navigation currently contains controls such as:

Search
Refresh
Calendar
Floor View
New Reservation
Quick action buttons
Notification bell

Make every control fully operational.

Search

The search field must support global search across:

Guests
Reservations
Tables
Staff
Promoters
Incidents
Tasks

Use a command palette style result panel.

Results must show:

Record type
Record name
Venue
Relevant status
Direct navigation action

Add loading, empty, error, and keyboard navigation states.

Support:

Arrow keys
Enter
Escape
Ctrl K or Command K
Refresh

The refresh button must:

Refetch current page data
Display a rotating loading icon
Prevent duplicate refresh clicks
Show a success toast
Show an error toast if refresh fails

Do not reload the full browser page unless absolutely required.

Calendar

The Calendar button must navigate to the active venue calendar.

Floor View

The Floor View button must navigate to the current venue live floor.

New Reservation

The New Reservation button must open a fully functional reservation drawer or modal.

Required fields:

Guest name
Guest phone
Guest email
Date
Arrival time
Party size
Table
Zone
Minimum spend
Deposit
Host
Promoter
Notes
Reservation source
Special requests
Status

The form must:

Validate inputs
Load tables based on availability
Prevent conflicting bookings
Save to Supabase
Update the live floor
Update the reservation list
Log the action
Display success or failure feedback
Notification Bell

The notification button currently does not work.

Build a real notification system.

The bell must open a polished notification panel containing:

Unread notifications count
New reservations
Reservation changes
VIP arrivals
Table status changes
Staff attendance alerts
Shift changes
Incident alerts
Approval requests
System alerts

Each notification must support:

Mark as read
Mark all as read
Open related record
Delete notification
Timestamp
Notification category
Unread visual state

Persist notifications in the database.

Do not use hardcoded sample notifications in production.

3. User Profile Menu

The bottom left user section currently shows a hardcoded name and has almost no useful functionality.

Replace it with a real authenticated user account menu.

It must display:

User avatar or initials
Authenticated user full name
Current role
Current venue or organization
Online status

Clicking the user area must open a premium dropdown containing:

View Profile
My Account
Personal Settings
Notification Preferences
Appearance
Switch Venue
Security
Help and Support
Keyboard Shortcuts
Sign Out

The displayed user name must come from the authenticated user profile.

Never hardcode Mansa Musa or any other user name.

Sign out must:

End the Supabase session
Clear protected cached state
Redirect to login
Prevent access through browser back navigation

The menu must close when:

Clicking outside
Pressing Escape
Selecting an option
Navigating to another route
4. Live Floor Repair

The Live Floor page must become a real operational control surface.

The current version is too empty, visually weak, and disconnected from the floor editor.

Fix the following:

Load the currently published floor plan
Render every table and section in its correct position
Maintain scale and position consistently
Support browser resizing
Support mobile and tablet
Display table status in real time
Display reservation information
Display guest information
Display minimum spend
Display capacity
Display host and promoter
Display arrival status
Display spend progress where available

Table status colors must be clear and consistent:

Available
Reserved
Arriving Soon
Seated
Occupied
On Hold
Cleaning
Blocked
No Show
Completed

Selecting a table must open a useful detail panel.

The detail panel must include:

Table name
Table code
Zone
Capacity
Minimum spend
Current status
Reservation
Guest
Party size
Host
Promoter
Deposit status
Spend progress
Notes
Activity history

Make these actions functional:

Create Reservation
Seat Walk In
Place Hold
Mark Occupied
Block Table
Release Table
Change Table
Complete Table
Mark No Show
Add Guest Notes

Every action must:

Require valid data
Write to the database
Update the UI immediately
Create an activity log
Respect venue permissions
Display confirmation where destructive
5. Floor Plan Editor Drag and Drop Repair

The floor editor has critical interaction bugs.

Two tables cannot be moved.

Some objects overlap.

Some elements rotate incorrectly.

Some items appear outside the visible canvas.

Fix the editor completely.

Dragging

Every movable element must support:

Mouse dragging
Touch dragging
Pointer events
Smooth movement
Grid snapping
Optional free movement
Collision awareness
Canvas boundaries
Accurate coordinate persistence

Do not rely only on HTML drag events.

Use a robust pointer based drag implementation or the existing drag library correctly.

Investigate why the two tables cannot move.

Potential causes to inspect:

Locked state
Parent pointer events
Incorrect z index
Overlay intercepting input
Duplicate element IDs
Stale state
Incorrect transform calculations
Nested draggable conflict
Canvas zoom calculation
Database values being overwritten
Selection layer blocking pointer events
Mouse and touch handlers conflicting

Fix the root cause.

Do not patch around it.

Selection

Selected elements must show:

Clear outline
Resize handles
Rotation handle
Element details
Lock status
Layer position

Support:

Single select
Multi select
Shift select
Click outside to deselect
Delete key
Copy
Duplicate
Lock
Unlock
Bring forward
Send backward
Bring to front
Send to back
Positioning

Fix all position and rotation issues shown in the screenshots.

Entrance markers must not become vertical accidentally unless deliberately rotated.

Elements must remain inside the canvas after:

Save
Reload
Publish
Browser resize
Zoom
Venue switching

Store position using a consistent coordinate model.

Do not mix raw pixels, percentages, and transformed coordinates without a conversion layer.

Resizing

Allow controlled resizing for:

Tables
Booths
Bars
Stages
Entrances
VIP areas
Sections
Partitions

Respect minimum dimensions.

Do not allow negative width or height.

Canvas Controls

Add working controls for:

Zoom In
Zoom Out
Reset Zoom
Fit to Screen
Center Layout
Grid Toggle
Snap Toggle
Undo
Redo
Save Draft
Publish
Export
Import
Duplicate Plan

Display the current zoom percentage.

Undo and Redo

Undo and redo must support:

Move
Resize
Rotate
Create
Delete
Duplicate
Lock
Layer order change
Property change

Keyboard support:

Ctrl Z or Command Z
Ctrl Shift Z or Command Shift Z
Ctrl Y where supported
Delete or Backspace
Ctrl S or Command S
6. Floor Plan Data Synchronization

The Floor Plan Editor, Table Inventory, Zones and Sections, Live Floor, and Plan Versions are currently disconnected or inconsistent.

Create one reliable source of truth.

The system must connect:

Floor plan
Floor elements
Tables
Zones
Sections
Published version
Draft version
Live table state

When a table is created in the editor:

It must appear in Table Inventory
It must belong to the correct venue
It must have a unique code
It must be linked to a zone
It must store capacity
It must store minimum spend
It must store bookable status
It must store VIP status
It must appear on Live Floor after publishing

When a table is deleted:

Check for active or future reservations
Prevent unsafe deletion
Offer archive instead
Require confirmation
Preserve audit history
7. Table Inventory Redesign and Functionality

The Table Inventory currently shows tables but lacks a clear creation experience and feels incomplete.

Add:

Add Table button
Bulk Add Tables
Import CSV
Export CSV
Search
Filter by type
Filter by zone
Filter by status
Filter by bookable
Filter by VIP
Sort by capacity
Sort by minimum spend
Bulk edit
Bulk archive
Pagination or virtual scrolling

Each row should support:

View
Edit
Duplicate
Archive
Delete when safe
Open on Floor Plan
View upcoming reservations

The Edit button must open a real form.

The Delete button must use a confirmation dialog and reservation safety check.

Do not allow deleting a table with active reservations without first resolving them.

8. Plan Versions

The Plan Versions page is empty even though the editor appears to support saving and publishing.

Build the full version system.

Each version must show:

Version name
Version number
Status
Draft or Published
Created by
Created time
Published time
Last modified time
Number of elements
Number of tables
Number of zones
Preview thumbnail

Actions:

Preview
Restore
Duplicate
Rename
Publish
Archive
Compare
Delete draft

Publishing a plan must:

Save a version snapshot
Mark the previous published version appropriately
Update Live Floor
Log the publishing user
Preserve historical versions
Display a success confirmation

Plan versions must never remain empty after a successful save or publish.

9. Staff Overview Full Redesign

The current Staff Overview is visually weak, excessively empty, and does not feel like an operational command center.

Redesign it into a premium nightlife workforce command dashboard.

Header

Add:

Current venue
Current date
Current service period
Live operating status
Add Staff button
Create Shift button
Record Attendance button
Deploy Staff button
Primary Metrics

Show meaningful cards for:

Total Staff
Scheduled Today
Checked In
On Shift
Late
Absent
On Break
On Leave
Open Shifts
Overtime Risk

Cards must be clickable and filter the staff list.

Live Shift Timeline

Add a live timeline showing:

Shift start times
Shift end times
Late arrivals
Breaks
Current assignment
Upcoming shift changes
Staff Deployment Map

Show staff grouped by operational zone:

Entrance
Main Floor
VIP
Bar
Back of House
Guest Relations
Security
Management

Allow drag and drop staff reassignment where permissions allow.

Staff Table

Add a useful staff table containing:

Name
Avatar
Role
Department
Shift
Attendance
Current zone
Current task
Performance score
Contact
Actions

Actions:

View Profile
Edit
Assign Shift
Deploy
Record Attendance
Assign Task
Start Break
End Break
Send Message
View Performance
Empty State

When there is no staff data, do not show a giant blank page.

Show:

Setup progress
Add first staff member
Create department
Create first shift
Import staff
Download staff template
Quick onboarding checklist
10. Staff Module Repair

Audit and repair every Staff page:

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

Every page must have:

A clear primary action
Search
Filters
Useful empty state
Working forms
Working database persistence
Loading state
Error state
Success feedback
Permission checks
Responsive layout

Do not leave empty modules with text only.

11. Buttons and Interaction Audit

Create a full automated and manual audit of every button across these modules.

For every visible button confirm:

It has an event handler
It is keyboard accessible
It has a loading state
It prevents duplicate submission
It handles success
It handles failure
It has correct permission protection
It navigates or mutates correctly
It works on touch devices
It has a visible focus state

Search the codebase for:

TODO
FIXME
console.log
alert(
onClick={() => {}}
href="#"
disabled={true}
Coming soon
Not implemented
Placeholder

Replace every production blocking placeholder.

12. Design System Upgrade

The current interface is too flat, empty, and inconsistent.

Keep the premium black and gold ORA identity, but improve depth and hierarchy.

Use:

Deep black backgrounds
Subtle elevated panels
Fine gold borders
Clear typography hierarchy
Better spacing
Strong interactive states
Consistent button sizing
Better empty states
Better data density
Cleaner icons
Refined hover effects
Subtle motion
High contrast text
Accessible focus states

Avoid:

Giant empty areas
Tiny unreadable labels
Low contrast gray text
Random button colors
Excessive gradients
Fake glass effects
Generic AI dashboard styling
Inconsistent radiuses
Inconsistent card heights
Unnecessary visual noise
13. Mobile and Tablet Requirements

Do not treat mobile as an afterthought.

Test at:

320 pixels
375 pixels
390 pixels
430 pixels
768 pixels
1024 pixels
1280 pixels
1440 pixels
1920 pixels

On mobile:

Sidebar becomes a drawer
Floor editor uses touch controls
Selected element settings open in a bottom sheet
Live floor details open in a bottom sheet
Tables remain readable
Actions collapse into menus
Search opens full screen
User menu remains accessible
Notification panel fits the viewport
No horizontal overflow
No cut off buttons
No unreachable canvas objects
14. Database and Security Requirements

All data access must be venue scoped.

Confirm that ordinary users cannot:

Read another venue’s floor plans
Modify another venue’s tables
Publish another venue’s floor plan
Read another venue’s staff
Modify another venue’s reservations
Read another venue’s notifications
Change another user’s profile
Assign themselves elevated roles

Use proper Supabase RLS policies.

Do not rely only on frontend filtering.

All mutations must validate:

Authenticated user
Organization membership
Venue access
User role
Permission
Record ownership where applicable
15. Performance Requirements

Prevent unnecessary full page reloading.

Use:

Targeted queries
Optimistic updates where safe
Query invalidation
Memoized floor elements
Efficient drag state
Debounced autosave
Virtualized long lists where necessary
Lazy loaded heavy editor components

The floor editor must remain smooth with at least:

100 elements
50 tables
Multiple zones
Real time state updates
16. Testing

Add or update tests for:

Floor element dragging
Locked element behavior
Table creation
Table editing
Table deletion protection
Save floor plan
Publish floor plan
Version creation
Version restore
Live Floor synchronization
Reservation creation
Table status actions
Notification panel
Mark notification as read
Authenticated user menu
Sign out
Staff creation
Shift creation
Attendance recording
Venue isolation
Role permissions
Mobile navigation
Mobile floor interaction

Run:

npm run lint
npm run typecheck
npm run test
npm run build

Also run the development server and manually test every repaired route.

Do not claim completion if the build fails.

17. Final Completion Report

When finished, provide:

Root causes found
Files changed
Database changes
Migrations added
RLS policies added or changed
Buttons repaired
Pages redesigned
Floor editor fixes
Notification system changes
User menu changes
Staff module changes
Tests added
Commands run
Build results
Remaining limitations
Manual steps required

Do not use vague statements such as “enhanced the UI.”

State exactly what works.

Final Command

Begin by inspecting the codebase.

Then repair the broken functionality before polishing visuals.

Prioritize in this exact order:

Authentication and real user menu
Broken buttons
Notification system
Floor editor dragging
Floor save and publish synchronization
Live Floor actions
Table Inventory
Plan Versions
Staff Overview
Remaining Staff modules
Mobile responsiveness
Security testing
Production build verification

Do not stop at partial completion.

Do not leave fake data.

Do not leave dead controls.

Do not redesign only the screenshots.

Fix the complete system behind them