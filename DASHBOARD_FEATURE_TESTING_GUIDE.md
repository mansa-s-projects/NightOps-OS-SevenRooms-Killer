# 🎯 DASHBOARD FEATURE TESTING GUIDE
**Comprehensive checklist for all Services, Calendars, Booking, SMS & Email features**

---

## 🔑 LOGIN & ACCESS

### Step 1: Get Access to Dashboard
```
1. Navigate to http://localhost:3003
2. Click "Dev Bypass (Owner)" button
   - This creates a dev owner account with access to all venues
   - Should redirect to /owner/gateway after successful login
   
Alternative (Manual Testing):
- Use real email/password credentials if available
- Check that /auth/login properly validates credentials
```

### Step 2: Verify You're Logged In
```
- Check that you see the owner dashboard
- Verify user icon/profile appears in header
- Check that you can navigate to /owner/gateway
```

---

## 📅 CALENDAR FEATURE TESTING

### Location: `/v/[venueSlug]/calendar`
**Example:** http://localhost:3003/v/ora/calendar

### Test Cases:

#### 1. Calendar Display
- [ ] Calendar loads without errors
- [ ] Month view displays correctly
- [ ] All days of month shown
- [ ] Current day highlighted
- [ ] Previous/Next month navigation works
- [ ] Month/Year selector functional
- [ ] Week view available (if implemented)
- [ ] Day view available (if implemented)

#### 2. Event Display
- [ ] Existing events show on calendar
- [ ] Event colors display correctly
- [ ] Event times visible
- [ ] Multi-day events span correctly
- [ ] Click event shows details popup
- [ ] Event tooltips appear on hover

#### 3. Adding Events
- [ ] Click "Add Event" button appears
- [ ] Click empty date to create event
- [ ] Create event form opens
- [ ] Can enter event name
- [ ] Can set start date/time
- [ ] Can set end date/time
- [ ] Can select event type (booking, staff shift, etc)
- [ ] Can add description
- [ ] Submit button saves event
- [ ] Event appears on calendar after save
- [ ] Success message displays

#### 4. Editing Events
- [ ] Click event to open details
- [ ] Edit button appears
- [ ] Can modify event name
- [ ] Can change date/time
- [ ] Can update description
- [ ] Save changes work
- [ ] Changes reflected on calendar

#### 5. Deleting Events
- [ ] Delete button available on event
- [ ] Confirmation prompt appears
- [ ] Delete removes event from calendar
- [ ] Removed event no longer visible

#### 6. Calendar Filtering
- [ ] Filter by event type works
- [ ] Filter by staff member works
- [ ] Show/hide past events toggle
- [ ] Color-coded categories visible
- [ ] Filter selections persist

---

## 📋 BOOKING & RESERVATIONS

### Location: `/v/[venueSlug]/reservations`
**Example:** http://localhost:3003/v/ora/reservations

### Test Cases:

#### 1. Reservation List Display
- [ ] List of all reservations shows
- [ ] Displays date, time, party size, guest name
- [ ] Status color-coded (pending, confirmed, seated, etc)
- [ ] Search bar functional (search by name, date, etc)
- [ ] Sort by date works
- [ ] Sort by status works
- [ ] Sort by guest name works
- [ ] Pagination works (if >20 reservations)
- [ ] Loading state displays while fetching

#### 2. Create Booking
- [ ] "New Reservation" button visible
- [ ] Form opens when clicked
- [ ] Can select guest (existing or create new)
- [ ] Can select date
- [ ] Can select time
- [ ] Can select table/section
- [ ] Can set party size
- [ ] Can add notes
- [ ] Can select booking source (walk-in, phone, website, etc)
- [ ] Submit saves booking
- [ ] Booking appears in list
- [ ] Calendar updated with booking

#### 3. Edit Booking
- [ ] Click reservation opens details
- [ ] Edit button available
- [ ] Can change all fields
- [ ] Changes saved successfully
- [ ] List updates with new info
- [ ] Calendar syncs with changes

#### 4. Booking Status Management
- [ ] "Confirm" button works (pending → confirmed)
- [ ] "Seated" button works (confirmed → seated)
- [ ] "Complete" button works (seated → completed)
- [ ] "Cancel" button works with confirmation
- [ ] Status changes in list immediately
- [ ] Status history visible

#### 5. Booking Details
- [ ] Guest profile links accessible
- [ ] Table assignment shown
- [ ] Special requests visible
- [ ] Guest preferences displayed
- [ ] VIP status indicated
- [ ] Lifetime value shown

#### 6. Booking Export
- [ ] Export to PDF available (if implemented)
- [ ] Export to Excel available (if implemented)
- [ ] Print functionality works
- [ ] Sent confirmation email option

---

## 📱 SMS AUTOMATION

### Location: Configuration/Settings
**Main Settings:** `/v/[venueSlug]/settings` or `/owner/integrations/connected`

### Test Cases:

#### 1. SMS Configuration
- [ ] SMS provider configured (Twilio, etc)
- [ ] API key/credentials stored securely
- [ ] Phone number for sending configured
- [ ] Test SMS can be sent
- [ ] Verify SMS sends without errors

#### 2. Booking Confirmation SMS
- [ ] When booking created → SMS sent to guest
- [ ] SMS contains: booking date, time, party size
- [ ] SMS contains: venue name, address, phone
- [ ] SMS contains: confirmation code/reference
- [ ] SMS contains: cancellation instructions
- [ ] Phone number in SMS correct

#### 3. Booking Reminder SMS
- [ ] 24-hour reminder SMS sends before booking
- [ ] Can disable reminders in settings
- [ ] Can customize reminder message
- [ ] Reminder includes booking time
- [ ] Reminder includes venue details

#### 4. Cancellation SMS
- [ ] When booking cancelled → SMS sent to guest
- [ ] SMS confirms cancellation
- [ ] SMS includes reference number
- [ ] SMS provides option to rebook

#### 5. Staff Notifications SMS (if enabled)
- [ ] Manager notified of new bookings via SMS (if enabled)
- [ ] High-priority alerts send SMS
- [ ] Incident alerts send SMS
- [ ] Can toggle SMS notifications per user

#### 6. SMS Rate Limiting
- [ ] System doesn't spam guests
- [ ] No duplicate SMS messages
- [ ] SMS sent only once per event
- [ ] Respect quiet hours (no SMS after 10 PM)

---

## 📧 EMAIL AUTOMATION

### Location: Configuration/Settings
**Main Settings:** `/owner/integrations/connected` or `/v/[venueSlug]/settings`

### Test Cases:

#### 1. Email Configuration
- [ ] Email provider configured (SendGrid, AWS SES, etc)
- [ ] SMTP credentials stored (if self-hosted)
- [ ] From address configured (venue name, support@, etc)
- [ ] Reply-to address set
- [ ] Test email can be sent
- [ ] Email successfully delivers

#### 2. Booking Confirmation Email
- [ ] When booking created → confirmation email sent
- [ ] Email sent to guest email address
- [ ] Email contains: booking details (date, time, party size)
- [ ] Email contains: venue information (name, address, phone, website)
- [ ] Email contains: confirmation number/reference code
- [ ] Email contains: cancellation policy
- [ ] Email contains: special requests confirmation
- [ ] Email formatted professionally (HTML, not plain text)
- [ ] Venue logo/branding in email
- [ ] Links clickable and functional

#### 3. Booking Reminder Email
- [ ] 24-hour reminder email sent before booking
- [ ] 1-hour reminder available (if configured)
- [ ] Custom reminder message editable
- [ ] Can disable reminders by guest preference
- [ ] Includes option to confirm/cancel
- [ ] Unsubscribe link present

#### 4. Cancellation Email
- [ ] When booking cancelled → cancellation email sent
- [ ] Email confirms cancellation
- [ ] Email includes original booking reference
- [ ] Email provides rebook link
- [ ] Refund policy explained (if applicable)

#### 5. Welcome/Transactional Emails
- [ ] Guest account created → welcome email sent
- [ ] Password reset emails work
- [ ] Promotional emails can be sent (if enabled)
- [ ] Newsletter subscription emails work
- [ ] All emails have unsubscribe link

#### 6. Staff Emails
- [ ] Manager/staff receive new booking notification emails
- [ ] VIP booking alerts email sent
- [ ] Daily/weekly reservation summary emails
- [ ] Can customize email frequency
- [ ] Can opt-out of email notifications

#### 7. Email Templates
- [ ] Multiple templates available
- [ ] Can customize templates per venue
- [ ] Template variables work ({{guest_name}}, {{date}}, etc)
- [ ] HTML templates render correctly
- [ ] Plain text fallback available
- [ ] Unsubscribe link on all emails

#### 8. Email Delivery & Logging
- [ ] Email sent timestamp recorded
- [ ] Email delivery status tracked
- [ ] Failed emails logged
- [ ] Bounce handling implemented
- [ ] Can retry failed emails
- [ ] View email send history

---

## 🔄 INTEGRATION TEST FLOW

### Complete User Journey - Booking with Notifications

```
1. BOOKING CREATION
   - Guest calls or books online
   - Staff creates reservation in system
   - Status set to "Pending"
   
2. CONFIRMATION (Immediately)
   - ✅ Confirmation SMS sent to guest
   - ✅ Confirmation email sent to guest
   - ✅ Booking confirmation email includes all details
   - ✅ Staff receive notification email
   - ✅ Booking appears on calendar
   
3. BOOKING CONFIRMATION (Staff action)
   - Staff confirms booking
   - Status changes to "Confirmed"
   - Updated email sent to guest
   
4. 24-HOUR REMINDER (Automated)
   - SMS reminder sent
   - Email reminder sent
   - Guest can confirm/cancel from email
   
5. GUEST ARRIVAL
   - Guest seated
   - Status changed to "Seated"
   - Check-in documented
   
6. SERVICE COMPLETION
   - Dining service completed
   - Bill settled
   - Status changed to "Completed"
   
7. POST-SERVICE
   - Thank you email sent
   - Review request email sent (if enabled)
   - Loyalty points updated (if applicable)

VERIFY: Each step has appropriate SMS/Email automation
```

---

## 🧪 EDGE CASES TO TEST

### SMS/Email Edge Cases
- [ ] What happens if guest has no phone number?
- [ ] What happens if guest has no email?
- [ ] Can guest opt-out of SMS?
- [ ] Can guest opt-out of email?
- [ ] Does system handle invalid phone numbers?
- [ ] Does system handle invalid email addresses?
- [ ] What if SMS fails - is it retried?
- [ ] What if email bounces - is it logged?

### Booking Edge Cases
- [ ] Create booking for past date (should error)
- [ ] Create booking outside hours (should error)
- [ ] Overbooking same table (should prevent or warn)
- [ ] Edit booking time conflicts (should warn)
- [ ] Delete confirmed booking (requires confirmation)
- [ ] Create walk-in without advance notice

### Calendar Edge Cases
- [ ] Multiple events same time/table
- [ ] Drag-and-drop event rescheduling
- [ ] Copy event to another date
- [ ] Recurring events (daily/weekly)
- [ ] All-day events
- [ ] Cross-month events

---

## ✅ FINAL VALIDATION CHECKLIST

### Must-Have Features Working
- [ ] Calendar displays events
- [ ] Can create/edit/delete events
- [ ] Reservations can be created
- [ ] Reservation status manageable
- [ ] SMS sends on booking confirmation
- [ ] Email sends on booking confirmation
- [ ] 24-hour reminder SMS sends
- [ ] 24-hour reminder email sends
- [ ] Cancellation SMS sends
- [ ] Cancellation email sends

### Nice-to-Have Features
- [ ] Multiple email templates
- [ ] Customizable reminder messages
- [ ] Booking export (PDF/Excel)
- [ ] Email/SMS logs visible
- [ ] Guest preferences honored
- [ ] Recurring bookings supported
- [ ] Guest history tracked
- [ ] Notes/requests stored

### System Stability
- [ ] No console errors
- [ ] No network errors (404, 500)
- [ ] Loading states work
- [ ] Error messages clear
- [ ] Success confirmations shown
- [ ] No infinite loops
- [ ] No memory leaks
- [ ] Performance acceptable

---

## 🚀 DEPLOYMENT READINESS

Once all tests pass, verify:

- [ ] SMS service credentials secure (env vars, not hardcoded)
- [ ] Email service credentials secure
- [ ] Rate limiting configured
- [ ] Error handling covers all cases
- [ ] Logging in place for debugging
- [ ] Database backups working
- [ ] Timezone handling correct
- [ ] Multi-language support (if needed)
- [ ] GDPR compliance (unsubscribe, data retention)
- [ ] Security: No SQL injection, XSS, etc

---

## 📊 ISSUE REPORTING TEMPLATE

When you find an issue, document:

```
**Feature:** [Feature Name]
**URL:** [Page URL where issue occurs]
**Browser:** [Browser/Version]
**Steps to Reproduce:**
1. [First step]
2. [Second step]
3. [Expected result]
**Actual Result:** [What happened instead]
**Error Message:** [Any error from console]
**Severity:** [Critical/High/Medium/Low]
**Screenshots:** [If applicable]
```

---

**Last Updated:** 2026-08-23  
**Status:** Ready for comprehensive testing  
**Contact:** Development Team
