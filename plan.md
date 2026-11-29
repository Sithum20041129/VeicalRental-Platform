# RideFlow: Product & Technical Specification
**Vehicle Rental and Driver Trip Platform: Developer Handbook v1.0**

---

## 0. How to Use This Document

This is the single source of truth for building the platform. It is organized so that each audience can find their part:

| Reader | Start with |
|---|---|
| Product owner / stakeholders | §1, §2, §5, §16 |
| Designers | §3, §6, §8 |
| Backend / full-stack developers | §4, §5, §9, §11 |
| DevOps / QA | §12, §13, §14 |

**Priority tags:** **[M]** Must have (MVP launch), **[S]** Should have (MVP if time allows, otherwise v1.1), **[C]** Could have (later).

### 0.1 Assumptions (change them if wrong)

The original brief left some points open. This spec makes these assumptions so development is not blocked:

| # | Topic | Assumption | Impact if different |
|---|---|---|---|
| A1 | Payments | MVP records payment status (`UNPAID`, `PAID`) and supports pay-at-pickup or offline payment. Online payment (Stripe/PayHere) is Phase 2. | Adds a Payment module and webhooks |
| A2 | Revenue | "Revenue" means the booking value of completed trips (gross). An optional platform commission % setting (default 0%) splits it into platform vs driver earnings. | Changes analytics formulas only |
| A3 | Vehicles per driver | One vehicle per driver in MVP, but the schema allows many so it can be extended without migration. | None |
| A4 | Cancellation | Admin can always cancel. Customers can cancel up to *N* hours before start (configurable, default 24h). Drivers cannot cancel or reject. | Adjusts the booking lifecycle |
| A5 | Currency, locale, timezone | Single currency and single business timezone, configurable in settings. Example data uses Sri Lankan cities purely as samples. | Multi-currency is out of scope |
| A6 | Guests | Anyone can browse and check availability without an account. Login is required only to confirm a booking. | None |
| A7 | Self-drive safety | The customer must provide a driving licence number and photo before a self-drive booking (verification flow in §4.4). | Can be disabled via a setting |

---

## 1. Product Overview

### 1.1 Vision
A modern, trustworthy web platform where customers rent vehicles **with a professional driver** or **self-drive**, and where independent vehicle owners and drivers list their vehicles under the company's control. The admin (company owner) manages who is a driver, what prices apply, and how the business is performing.

### 1.2 Goals & Success Metrics

| Goal | Metric | Target |
|---|---|---|
| Frictionless booking | Booking completion rate (detail page → confirmed) | ≥ 25% of valid trip checks |
| Usable by non-technical people | Task success in usability tests (book a vehicle without help) | ≥ 90% |
| Organic discovery | Share of traffic from search | ≥ 40% after 6 months |
| Performance | Mobile Lighthouse Performance / SEO / Accessibility | ≥ 90 / 100 / 95 |
| Reliability | Double bookings | 0 (enforced at database level) |
| Admin efficiency | Time to promote a user to driver | < 30 seconds |

### 1.3 Personas

| Persona | Description | Needs |
|---|---|---|
| **Nimali, Customer** | 34, tourist-trip planner, uses phone, low tech comfort | Clear options, no jargon, exact price before committing, confidence the booking is real |
| **Kamal, Driver/Owner** | 45, owns a van, 12 years' experience, basic smartphone skills | Simple profile setup, see trips and customer contact, mark trips complete |
| **Ruwan, Admin/Owner** | 50, runs the company | Control over who is a driver, pricing, fleet visibility, revenue numbers |

### 1.4 Glossary

| Term | Meaning |
|---|---|
| **With Driver** | Vehicle is driven by its registered driver |
| **Without Driver / Self-Drive** | Customer drives the vehicle |
| **Operating cities** | The driver's home city plus all cities where they offer service |
| **Trip check** | The validation step that tests whether a vehicle can fulfil the requested trip |
| **Blocked window** | Booking start → booking end + turnaround buffer |
| **Pricing override** | A driver-specific price that replaces the company's standard price |

---

## 2. Scope

### 2.1 In Scope (MVP)
- Registration, login, email verification, password reset
- Public vehicle catalog, filters, vehicle detail pages
- Trip check (validation + recommendations) and instant booking
- Customer account (bookings, cancel, profile)
- Admin promotes users to driver by email lookup
- Driver onboarding wizard, profile, vehicle management, trip list, mark-complete
- Admin: driver directory with filters, soft-removal, pricing management (global + per-driver), pricing request approvals, analytics, all-bookings view
- Transactional emails
- SEO foundation (SSR, metadata, sitemap, structured data)

### 2.2 Later Phases
- Online payments and refunds **[C]**
- Reviews and ratings **[C]**
- SMS / WhatsApp notifications **[C]**
- Distance-based (per-km) pricing **[C]**
- Multi-language (Sinhala/Tamil/English, etc.) and multi-currency **[C]**
- Driver block-out calendar (**[S]**, detailed below)
- Native mobile apps / PWA install **[C]**

### 2.3 Explicitly Out of Scope
Live GPS tracking, in-app chat, dynamic surge pricing, multi-vehicle fleet-company accounts.

---

## 3. Roles & Permissions

### 3.1 Role Summary
- **CUSTOMER** is the default on registration.
- **DRIVER** is granted only by an Admin. The same account keeps its customer abilities, so a driver can also book other vehicles.
- **ADMIN** is the owner. The first admin is created by a seed script. Admins cannot be created through the UI in MVP.

### 3.2 Permission Matrix

| Capability | Guest | Customer | Driver | Admin |
|---|:--:|:--:|:--:|:--:|
| Browse catalog, view vehicle details | ✅ | ✅ | ✅ | ✅ |
| Run trip check | ✅ | ✅ | ✅ | ✅ |
| Place booking | ❌ | ✅ | ✅ (not own vehicle) | ✅ (on behalf, S) |
| View/cancel own bookings | ❌ | ✅ | ✅ | ✅ |
| Build/edit driver profile & vehicle | ❌ | ❌ | ✅ (own) | ✅ (any) |
| See trips assigned to them | ❌ | ❌ | ✅ | ✅ (all) |
| Mark trip started/completed | ❌ | ❌ | ✅ (own) | ✅ (any) |
| Reject / cancel a confirmed booking | ❌ | ❌ | ❌ | ✅ |
| Request custom pricing | ❌ | ❌ | ✅ | ❌ |
| Approve/reject/set pricing | ❌ | ❌ | ❌ | ✅ |
| Change user roles, remove drivers | ❌ | ❌ | ❌ | ✅ |
| View analytics | ❌ | ❌ | Own summary (S) | ✅ (all) |

> **Rule:** A driver cannot book their own vehicle (validated server-side).

---

## 4. Functional Requirements

### 4.1 Authentication & Accounts

| ID | Requirement | Pri |
|---|---|:--:|
| AUTH-01 | Register with name, email, phone, password. Default role is CUSTOMER. | M |
| AUTH-02 | Email verification link. Unverified users can browse but cannot confirm bookings. | M |
| AUTH-03 | Login, logout, "Forgot password" with expiring single-use token (1 hour). | M |
| AUTH-04 | Password rules: min 8 chars. Check against breached-password list where feasible. Show a strength meter. | M |
| AUTH-05 | Social login (Google). | C |
| AUTH-06 | Rate-limit login, registration, and reset endpoints (e.g., 5 attempts/min/IP+email). | M |
| AUTH-07 | After login, redirect to the page the user came from (e.g., back to the booking in progress with state preserved). | M |
| AUTH-08 | Role changes take effect on the user's **next request** (no stale-session privilege). See §9.5. | M |
| AUTH-09 | Profile page: edit name, phone, change password, delete account request. | S |

### 4.2 Public Catalog (Browse-First)

| ID | Requirement | Pri |
|---|---|:--:|
| CAT-01 | Home page shows featured vehicles immediately. No mandatory search form before browsing. | M |
| CAT-02 | Catalog `/vehicles` lists only vehicles where `isListed = true`, profile is complete, and the driver is not removed. | M |
| CAT-03 | Filter pills/sidebar: Vehicle type, Service type (With Driver / Self-Drive), City, Seats, Price range. | M |
| CAT-04 | Sort: Recommended, Price low→high, Price high→low, Newest. | M |
| CAT-05 | Vehicle card shows photo, make/model/year, type badge, seats, km/L, "From {price}/day" for each offered service type, city. | M |
| CAT-06 | Optional date filter hides vehicles already booked for the range. | S |
| CAT-07 | Filter state lives in the URL query string (shareable, SEO-friendly, back-button safe). | M |
| CAT-08 | Pagination or "Load more" (24 per page), with skeleton loaders. | M |
| CAT-09 | Friendly empty state: "No vehicles match these filters" plus a one-click "Clear filters" button. | M |

### 4.3 Vehicle Detail Page

| ID | Requirement | Pri |
|---|---|:--:|
| VEH-01 | Photo gallery (swipeable on mobile, lightbox on desktop). | M |
| VEH-02 | Specs block with labelled icons: fuel efficiency (km/L), seats, transmission, A/C, year, type. | M |
| VEH-03 | Rental conditions and description rendered as readable bullet lists. | M |
| VEH-04 | Pricing display for each offered service type (hourly + daily rates) and which source applies (standard or driver-specific, shown simply as price). | M |
| VEH-05 | Service toggle: "Drive it myself" ↔ "With a professional driver". Selecting With Driver reveals the **Driver card**: photo, name, age, years of experience, home city, operating cities. | M |
| VEH-06 | Only service types the owner offers are selectable. Unavailable one is greyed with the explanation "This owner doesn't offer self-drive." | M |
| VEH-07 | Trip Check widget (see §4.4) is sticky on desktop (right column) and a bottom-sheet on mobile. | M |
| VEH-08 | Driver's phone, email, and licence plate are **never** shown publicly. | M |

### 4.4 Trip Check, Recommendations & Booking (Core)

**Inputs:** service type, start city, end city, start date-time, end date-time.

| ID | Requirement | Pri |
|---|---|:--:|
| BKG-01 | Cities are chosen from a searchable dropdown fed by the `City` table. No free text. | M |
| BKG-02 | Date-time pickers enforce: start ≥ now + minimum lead time (default 2h), end > start, max duration (default 30 days). | M |
| BKG-03 | **Validation checks** run server-side in this order and **all** failures are reported, not just the first: ① service type offered, ② start city in operating cities, ③ end city in operating cities, ④ no overlap with existing blocked windows or driver block-outs. | M |
| BKG-04 | **If valid:** show a price breakdown (rate source, days, hours, rates, total) and a green "Confirm Booking" button. | M |
| BKG-05 | **If invalid:** show an amber, human-friendly explanation for every failed check (copy in §8.6), then show "Vehicles that match your trip". | M |
| BKG-06 | **Recommendations** include only vehicles passing *all* checks for the same inputs. **Sorting: same vehicle type as the originally selected vehicle first**, then other types. Within each group sort by price asc (tie-break: experience desc). Show up to 6 and a "See all matching vehicles" link to the catalog with the trip filters pre-applied. | M |
| BKG-07 | If **zero** vehicles match, show alternatives: "Try different dates" (suggest nearest free dates for the original vehicle) and "Contact us" (WhatsApp/phone/email). | S |
| BKG-08 | Self-drive bookings require licence number + licence photo on the customer's profile before confirming (setting-controlled). | S |
| BKG-09 | Confirm Booking performs the **atomic booking transaction** (§9.7). Validation and price are **re-computed on the server at confirmation**. The client-displayed price is never trusted. | M |
| BKG-10 | On success: confirmation page with booking number, summary, driver contact (if With Driver), and emails to customer, driver, and admin. | M |
| BKG-11 | On race loss (someone booked in the meantime): friendly message "Sorry, this vehicle was just booked" and show recommendations again. | M |
| BKG-12 | Booking is **final from the driver's perspective**: no accept/reject step. Status starts as `CONFIRMED`. | M |
| BKG-13 | Once booked, the vehicle's blocked window (start → end + buffer) is unavailable to others in catalog filters, trip check, and recommendations. | M |
| BKG-14 | A driver cannot book their own vehicle. | M |
| BKG-15 | Price is snapshotted on the booking (rates, totals, currency, commission). | M |

### 4.5 Customer Account

| ID | Requirement | Pri |
|---|---|:--:|
| CUS-01 | "My Bookings" with tabs: Upcoming, Active, Past, Cancelled. | M |
| CUS-02 | Booking detail: vehicle, dates, cities, price breakdown, driver contact (With Driver), status timeline. | M |
| CUS-03 | Cancel booking if within the cancellation window (A4). Show the rule clearly before the user clicks. | M |
| CUS-04 | Downloadable/printable booking confirmation (PDF or print stylesheet). | S |
| CUS-05 | "Become a driver" info page explaining: *register, then contact us; the admin will upgrade your account*, with a contact form. | S |

### 4.6 Driver Onboarding & Profile

After the admin sets a user's role to DRIVER, the next login shows a highlighted **"Driver Portal"** button and forces the onboarding wizard until complete.

| ID | Requirement | Pri |
|---|---|:--:|
| DRV-01 | **Wizard Step 1: About You.** Display name, age (18–80), years of experience, short bio, profile photo. | M |
| DRV-02 | **Wizard Step 2: Where & How.** Home city (single), operating cities (multi-select; home city is auto-included), service offering radio: *Only with me driving / Only self-drive rental / Both*. | M |
| DRV-03 | **Wizard Step 3: Your Vehicle.** Photos (min 4, max 12, drag to reorder, first is cover), type, make, model, year, plate, seats, transmission, A/C, km/L, conditions, description. | M |
| DRV-04 | **Wizard Step 4: Pricing.** Shows standard company rates for their vehicle type and service(s). Choose "Use standard rates" or "Request my own rates" (hourly + daily per offered service). | M |
| DRV-05 | Progress is auto-saved per step. Drivers can leave and resume. A progress bar shows "Step 2 of 4". | M |
| DRV-06 | Vehicle goes live only when all steps are complete (`isProfileComplete = true`). Show a "Profile 100%, you're live!" success state. | M |
| DRV-07 | After onboarding, drivers can edit profile/vehicle at any time. Edits that affect live bookings (e.g., changing operating cities) never affect existing bookings. | M |
| DRV-08 | Driver can temporarily **hide** their vehicle (toggle "Accepting new bookings"). Existing bookings remain valid. | M |
| DRV-09 | Driver can add **block-out dates** (e.g., personal leave, maintenance). Must be added *before* bookings exist for that window. Blocks overlapping existing bookings are rejected. | S |
| DRV-10 | Driver dashboard: upcoming trips, active trip, completed trips, earnings summary (total, this month), pending pricing requests. | M |
| DRV-11 | Trip card shows customer name, phone, pickup city, drop-off city, dates, service type, payout. Tap-to-call and tap-to-message links. | M |
| DRV-12 | Driver can mark a trip **Started** (only from start time − 1h) and **Completed**. Marking Completed is irreversible by the driver (admin can correct). | M |
| DRV-13 | Driver can request a pricing change. Sees status: Pending / Approved / Rejected (+ admin note). | M |
| DRV-14 | Driver cannot reject, cancel, or edit a confirmed booking. A visible "Need help with a trip? Contact admin" button is provided instead. | M |

### 4.7 Admin: User & Driver Management

| ID | Requirement | Pri |
|---|---|:--:|
| ADM-01 | **Find user by email** (exact + partial match). Result card: name, email, phone, role, joined date, booking count, and the button **"Promote to Driver"** (with confirmation dialog). | M |
| ADM-02 | Promotion sets role = DRIVER, creates an empty DriverProfile, and sends the user an email with onboarding instructions. Action is audit-logged. | M |
| ADM-03 | **Driver directory:** table/card view of all drivers with: photo, name, vehicle, type, home city, status (*Setup incomplete / Available now / On trip / Hidden / Removed*), completed trips. | M |
| ADM-04 | Filters: vehicle type, availability (Available now / On trip now / Available during [date range]), city, service offered, status. Search by name/plate. | M |
| ADM-05 | Driver detail view: full profile, vehicle, pricing, booking history, and a calendar of bookings/blocks. | M |
| ADM-06 | **Remove driver** (soft): pre-check lists future `CONFIRMED`/`IN_PROGRESS` bookings. If any exist, the admin must resolve them (cancel with reason + customer notification, or leave removal blocked). On success: role → CUSTOMER, `isRemoved = true`, vehicle unlisted, history retained for analytics. | M |
| ADM-07 | Restore a removed driver (re-promote). | S |
| ADM-08 | Admin can edit any driver's profile/vehicle (e.g., fix a typo). | S |
| ADM-09 | Admin can cancel any booking with a reason; customer and driver are emailed. | M |
| ADM-10 | All bookings list with filters (status, date, driver, customer, city), search by booking number, CSV export. | M |
| ADM-11 | Audit log viewer: role changes, removals, price changes, cancellations. | S |

### 4.8 Admin: Pricing

| ID | Requirement | Pri |
|---|---|:--:|
| PRC-01 | **Global pricing matrix:** rows = vehicle types, columns = service type (With Driver / Self-Drive), each cell has hourly and daily rate. Inline editable, with "unsaved changes" bar. | M |
| PRC-02 | Missing global price for an active vehicle type/service combo is flagged on the dashboard as an error, since such vehicles cannot be booked. | M |
| PRC-03 | **Driver-specific pricing:** admin can set hourly/daily rates for a specific driver's vehicle per service type. These take effect immediately and are marked APPROVED. | M |
| PRC-04 | **Pricing requests inbox:** badge count of pending requests. Each row shows driver, vehicle, service type, current price vs requested price (with % difference). Actions: **Approve**, **Reject (note required)**, **Edit & Approve**. | M |
| PRC-05 | Approved requests become the vehicle's active override. Drivers are notified by email. | M |
| PRC-06 | Remove an override to revert the driver to standard company rates. | M |
| PRC-07 | Changing prices never alters existing bookings (snapshot, see BKG-15). | M |
| PRC-08 | Pricing history/audit trail. | S |
| PRC-09 | Guard-rails: warn admin if a requested rate is > X% above or below the standard rate (configurable). | C |

### 4.9 Admin: Analytics

| ID | Requirement | Pri |
|---|---|:--:|
| ANA-01 | Date-range selector (Today, 7d, 30d, This month, This year, Custom). | M |
| ANA-02 | KPI cards: **Orders placed** (all non-test bookings created), **Completed trips**, **Cancelled**, **Active drivers**, **Revenue (completed)**, **Upcoming revenue (confirmed)**. | M |
| ANA-03 | **Driver performance table:** driver, vehicle, trips completed, trips upcoming, cancelled, revenue generated, platform commission, driver earnings. Sortable, exportable to CSV. | M |
| ANA-04 | Charts: orders and revenue over time, split by service type and vehicle type, top routes (start→end), top cities. | S |
| ANA-05 | Utilization (% of days booked per vehicle). | C |
| ANA-06 | Definitions are shown via an "i" tooltip beside every KPI (plain language). | M |

### 4.10 Notifications (Transactional Email)

| Event | Recipients |
|---|---|
| Email verification, password reset | User |
| Role promoted to driver | User |
| Booking confirmed | Customer, driver, admin |
| Booking cancelled (by customer/admin) | Customer, driver, admin |
| Trip completed | Customer (with thank-you) |
| Pricing request submitted | Admin |
| Pricing approved/rejected | Driver |
| Driver removed | Driver |
| Reminder 24h before trip start | Customer and driver |

Emails are responsive HTML templates (React Email), sent through a provider (Resend/Postmark), queued with retry.

### 4.11 Admin Settings

Key/value settings editable by the admin: turnaround buffer (hours), minimum lead time (hours), maximum trip length (days), cancellation window (hours), commission %, currency code/symbol, business timezone, contact phone/WhatsApp/email, require licence for self-drive (bool).

---

## 5. Business Rules

### 5.1 Availability & Blocking
1. A vehicle is **unavailable** for any window overlapping an existing booking in `CONFIRMED` or `IN_PROGRESS`, or a driver block-out.
2. Each booking blocks `[startTime, endTime + bufferHours)`. The buffer is stored on the row as `blockedUntil` at creation time so later buffer changes don't rewrite history.
3. `CANCELLED` and `COMPLETED` bookings no longer block (a trip completed early frees the vehicle from that moment).
4. Half-open intervals `[start, end)` are used, so back-to-back bookings with a zero buffer are legal.
5. A removed or hidden driver's vehicle is not bookable, but existing bookings stay valid.

### 5.2 Operating Area Rule
A vehicle is eligible for a trip if **both** the start city **and** end city are within `homeCity ∪ serviceCities`. Cities are compared by `cityId`, never by text. For storage simplicity the home city is always inserted in the driver's service-city set.

### 5.3 Service Type Rule
Vehicle offers `WITH_DRIVER`, `WITHOUT_DRIVER`, or `BOTH`. The booking's service type must be offered.

### 5.4 Price Resolution (in order)
1. Active **driver pricing override** for `(vehicleId, serviceType)`.
2. Else **global pricing** for `(vehicleType, serviceType)`.
3. Else the booking is blocked and the admin is alerted (misconfiguration).

### 5.5 Price Calculation
```
totalHours   = max(1, ceil((end - start) / 1 hour))
days         = floor(totalHours / 24)
remHours     = totalHours % 24
if (remHours * hourlyRate > dailyRate) { days += 1; remHours = 0 }   // "smart cap"
total        = days * dailyRate + remHours * hourlyRate
```
All money is stored as `Decimal(10,2)`, never `float`. Use a decimal library (`decimal.js`) in code, because JS `Number` is not safe for money. Rounding: half-up to 2 decimals.

### 5.6 Booking Lifecycle
```
            customer confirms
 (none) ───────────────────────► CONFIRMED ──(driver taps Start)──► IN_PROGRESS ──(driver/admin)──► COMPLETED
                                     │                                   │
                                     └──(customer within window / admin)─┴──(admin only)──► CANCELLED
```
- Only valid transitions are allowed (state machine enforced in one service).
- `COMPLETED` is the only status counted for realized revenue and "trips completed".
- **Auto-complete:** a scheduled job flags bookings still `CONFIRMED`/`IN_PROGRESS` > 24h past `endTime` for admin review (does not silently complete them).
- **No-show:** admin can mark as cancelled with reason "No-show" (S).

### 5.7 Cancellation
- Customer may cancel when `now ≤ startTime − cancellationWindow`.
- Admin may cancel at any time, a reason is mandatory, and parties are notified.
- Drivers cannot cancel.

### 5.8 Driver Removal
Soft removal only: never `DELETE` a driver with bookings. Flags are `isRemoved`, vehicle `isListed = false`, user role → CUSTOMER. Slugs of removed vehicles return a "no longer available" page with recommendations (not a raw 404).

### 5.9 Revenue & Commission
`commissionAmount = totalPrice × commissionRate` (rate snapshotted at booking). `driverEarnings = totalPrice − commissionAmount`. With the default 0% commission, platform revenue equals gross.

---

## 6. Workflows

### 6.1 Customer Books a Vehicle
```
Home / Catalog ─► filter & browse ─► Vehicle Detail
        │
        ▼
Choose "How would you like to travel?" (Self-drive | With driver)
        │
        ▼
Enter Start City, End City, Start Time, End Time ─► [Check my trip]
        │
        ├── ALL CHECKS PASS ─► Price breakdown ─► [Confirm Booking]
        │                          │
        │                (not logged in? ─► Login/Register ─► return here, state kept)
        │                          │
        │                          ▼
        │                 Server re-validates + atomic insert
        │                    ├─ success ─► Confirmation page + emails
        │                    └─ conflict ─► "Just booked by someone else" ─► recommendations
        │
        └── ANY CHECK FAILS ─► Amber panel: exactly what is wrong
                                   │
                                   ▼
                    "Vehicles that match your trip"
                    (same vehicle type first, then others)
                                   │
                                   ▼
                    Select ─► (inputs carried over) ─► Confirm Booking
```

### 6.2 Admin Promotes a User to Driver
```
Admin ─► Users ─► type email ─► user card ─► [Promote to Driver] ─► confirm dialog
   ─► role=DRIVER, DriverProfile(empty) created, audit log, email sent
   ─► User logs in ─► "Driver Portal" button appears ─► wizard (4 steps) ─► LIVE
```

### 6.3 Driver Pricing Request
```
Driver ─► Pricing ─► "Request my own rates" ─► enters hourly/daily per service ─► Submit (PENDING)
   ─► Admin inbox badge +1 / email
   ─► Admin: Approve | Edit & Approve | Reject(note)
   ─► Approved: override becomes active immediately for NEW bookings; driver emailed
   ─► Rejected: driver sees note; keeps current rates
```
Only one pending request per vehicle+service type. A new submission replaces the pending one.

### 6.4 Trip Lifecycle (Driver)
```
Booking CONFIRMED ─► reminder emails (T-24h) ─► trip day: driver taps "Start trip" ─► IN_PROGRESS
   ─► trip done: "Complete trip" ─► COMPLETED ─► counts in analytics ─► thank-you email
```

### 6.5 Admin Removes a Driver
```
Admin ─► Driver ─► [Remove] ─► system checks future bookings
   ├─ none ─► confirm ─► soft-remove, role → CUSTOMER, vehicle unlisted
   └─ some ─► list affected bookings ─► admin cancels each (reason, notify) 
              or aborts ─► after all resolved ─► proceed
```

---

## 7. Information Architecture & URLs

### 7.1 Sitemap

```
PUBLIC
/                                   Home
/vehicles                           Catalog (filters via query string)
/vehicles/[slug]                    Vehicle detail
/rentals/[city]                     City landing page (SEO)
/rentals/[city]/[vehicle-type]      City + type landing page (SEO)
/with-driver, /self-drive           Service landing pages (SEO)
/how-it-works, /faq, /about, /contact
/terms, /privacy, /cancellation-policy
/login, /register, /forgot-password, /reset-password

CUSTOMER (auth)
/account                            Profile
/account/bookings                   List
/account/bookings/[id]              Detail
/booking/confirmed/[bookingNumber]  Confirmation

DRIVER (role: DRIVER)
/driver                             Dashboard
/driver/onboarding/[step]           Wizard
/driver/trips, /driver/trips/[id]
/driver/vehicle                     Edit vehicle/photos
/driver/profile
/driver/pricing                     Rates + requests
/driver/availability                Block-outs (S)

ADMIN (role: ADMIN)
/admin                              Overview / KPIs
/admin/users                        Email search, promote
/admin/drivers, /admin/drivers/[id]
/admin/bookings, /admin/bookings/[id]
/admin/pricing                      Tabs: Global | Driver overrides | Requests
/admin/analytics
/admin/cities
/admin/settings
/admin/audit-log
```

### 7.2 Navigation
- **Public header:** Logo · Vehicles · How it works · Contact · [Login] [Sign up]
- **Customer:** + My Bookings · avatar menu
- **Driver:** + a highlighted **"Driver Portal"** button
- **Admin:** + **"Admin"** button leading to a sidebar layout
- **Mobile:** bottom tab bar for logged-in users (Browse · Bookings · Portal · Account); hamburger for public links.

---

## 8. UI/UX Specification

### 8.1 Design Principles (for non-technical users)
1. **Plain language, no jargon.** "Where are you starting?" not "Origin node".
2. **One primary action per screen**, with a visually dominant button.
3. **Show, don't make them guess.** Prices and reasons appear before commitment.
4. **Never blame the user.** Mismatches use amber, helpful tone, never red errors.
5. **Always label icons** with text.
6. **Forgiving forms:** inline validation, preserved input, clear fixes.
7. **Progressive disclosure:** details expand when relevant (e.g., the driver card appears only for With Driver).
8. **Mobile-first:** majority of users book from phones.
9. **Reassure:** trust badges, "Instant confirmation", visible contact option.

### 8.2 Design Tokens

| Token | Value |
|---|---|
| Primary (trust) | `#1E40AF` (hover `#1E3A8A`) |
| Action / CTA | `#059669` (hover `#047857`) |
| Warning / mismatch | `#D97706` on `#FFFBEB` background |
| Error (true errors only) | `#DC2626` |
| Neutral text / surface | `#0F172A` / `#F8FAFC`, borders `#E2E8F0` |
| Font | Plus Jakarta Sans (headings), Inter (body), self-hosted via `next/font` |
| Base size | 16px minimum, line-height 1.6; headings H1 36–48px, H2 28–32px |
| Radius / shadow | 12–16px rounded cards, soft layered shadows |
| Spacing scale | 4-pt grid |
| Touch targets | ≥ 48×48px |
| Motion | 150–250ms ease-out, `prefers-reduced-motion` respected |

All color pairs must meet WCAG 2.1 AA contrast (4.5:1 body text). Verify the green/white CTA and amber text combinations during design QA, and darken the shade if needed.

### 8.3 Component Library (shadcn/ui + custom)
`Button`, `Input`, `Select`, `CityCombobox`, `DateTimePicker`, `ServiceTypeCard`, `VehicleCard`, `VehicleGallery`, `SpecItem`, `DriverCard`, `PriceBreakdown`, `ValidationAlert`, `RecommendationGrid`, `Stepper`, `StatusBadge`, `DataTable` (sortable, filterable, mobile-collapsible), `KpiCard`, `EmptyState`, `Skeleton`, `ConfirmDialog`, `Toast`, `ImageUploader`, `BottomSheet`.

### 8.4 Key Screens

**Home**
- Hero with headline "Rent a car or hire a driver, in minutes", a two-card choice (*Drive it myself* | *With a professional driver*) that links to the catalog pre-filtered, and a vehicle type strip.
- Featured vehicles, "How it works" in 3 steps with illustrations, trust section (verified drivers, instant confirmation, transparent prices), FAQ, footer with contact info.

**Catalog**
- Left filters on desktop, filter bottom-sheet on mobile. Result count ("42 vehicles"), active filter chips with ✕.

**Vehicle Detail** (wireframe in the previous message). Two columns on desktop (gallery + details | sticky trip widget), single column on mobile with a **sticky bottom bar** showing "From $X/day · [Check my trip]".

**Trip Check Widget** states:
1. *Idle*: inputs.
2. *Checking*: button spinner, inputs disabled.
3. *Success*: green check, breakdown, "Confirm Booking".
4. *Mismatch*: amber panel plus recommendations.
5. *Error/network*: "Something went wrong, please try again" with a retry button.

**Booking Confirmation:** large success state, booking number with copy button, summary, next steps ("Your driver Kamal will contact you before pickup"), and add-to-calendar (S).

**Driver Wizard:** one question-group per screen, large inputs, progress bar, "Save & continue", "Back", and auto-save. Photo uploader shows live previews, guidance ("Add a front, back, side and interior photo"), and a "Photos look good" check on min count.

**Driver Dashboard:** big cards: "Next trip" at the top (customer, route, time, tap-to-call), then upcoming list, earnings, pricing status.

**Admin Dashboard:** KPI row, "Needs your attention" panel (pending pricing requests, vehicles missing prices, bookings overdue for completion), recent bookings.

**Admin Pricing:** tabs. The matrix is a grid with inline edit and a sticky "Save changes" bar. Requests are shown as cards with diff highlighting.

### 8.5 UX Details

| Area | Requirement |
|---|---|
| Forms | Inline validation on blur; error text beneath field explaining *how to fix*; focus moves to the first error on submit; never clear valid input |
| Loading | Skeletons for lists/cards; optimistic UI where safe (not for bookings) |
| Empty states | Always include an explanation and a next action |
| Confirmations | Destructive actions (remove driver, cancel booking) use a dialog that states consequences in plain words |
| Feedback | Toasts for success; persistent banners for important state ("Your profile isn't live yet, 2 steps left") |
| Dates | Display in business timezone with the explicit label "(Colombo time)"; 12h/24h by locale |
| Currency | Formatted with `Intl.NumberFormat` |
| Help | A floating "Need help?" button (WhatsApp/phone) on all public pages |
| Tables on mobile | Convert rows to stacked cards |
| Images | Aspect-ratio boxes to prevent layout shift; blur placeholders |

### 8.6 Microcopy for Validation Failures

| Code | Message shown to the customer |
|---|---|
| SERVICE_TYPE_MISMATCH | "The owner of this {Make Model} only offers **{With Driver / Self-Drive}**. You selected **{other}**." |
| START_CITY_UNSUPPORTED | "This vehicle can't pick you up in **{city}**. It operates in: {list}." |
| END_CITY_UNSUPPORTED | "This vehicle doesn't travel to **{city}**. It operates in: {list}." |
| DATE_UNAVAILABLE | "This vehicle is already booked from **{date}** to **{date}**." (Show the nearest free window if available.) |
| BELOW_MIN_NOTICE | "Please choose a pickup time at least {n} hours from now." |

Header copy: **"This vehicle can't do your trip, but here's why, and here are some that can."**

### 8.7 Accessibility (WCAG 2.1 AA)
Semantic HTML landmarks, full keyboard navigation, visible focus rings, `aria-live` regions for validation results, alt text for all vehicle photos (auto-generated from make/model/type plus the angle), form labels, no color-only status (icon + text), reduced-motion support, screen-reader-tested date picker (use a vetted library, e.g., React Aria / Radix-based).

### 8.8 Responsive Breakpoints
`sm 640` · `md 768` · `lg 1024` · `xl 1280`. Design mobile (360px) first.

---

## 9. Technical Architecture

### 9.1 Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | **Next.js 14/15 (App Router) + TypeScript** | SSR/ISR for SEO, one codebase for UI and API |
| UI | Tailwind CSS, shadcn/ui (Radix), Framer Motion, lucide-react | Accessible, modern, fast to build |
| Forms/validation | React Hook Form + **Zod** (shared client/server schemas) | Single validation source |
| Data fetching | Server Components + Server Actions; TanStack Query for interactive widgets | Less client JS |
| Database | **PostgreSQL** (Neon or Supabase) | Range types, exclusion constraints, ACID |
| ORM | **Prisma** (raw SQL for the exclusion constraint & a few reports) | Type safety, migrations |
| Auth | Auth.js (NextAuth v5) with credentials + (later) Google, **or** Supabase Auth | Choose one, see §9.5 |
| Passwords | argon2id (or bcrypt cost ≥ 12) | |
| Storage/images | Cloudinary or UploadThing (S3-backed) | Resizing, WebP/AVIF |
| Email | Resend or Postmark + React Email | Deliverability, templates |
| Background jobs | Vercel Cron + a queue (Upstash QStash / Inngest) | Reminders, retries |
| Rate limiting/cache | Upstash Redis | Serverless-friendly |
| Monitoring | Sentry (errors), Vercel Analytics / Speed Insights, Better Stack/UptimeRobot, PostHog (product analytics) | |
| Testing | Vitest, Playwright, axe-core | |
| CI/CD | GitHub Actions + Vercel | |
| Hosting | Vercel (app) + Neon/Supabase (DB) | Zero-ops |

### 9.2 Architecture Diagram

```
 Browser (mobile/desktop)
        │  HTTPS
 ┌──────▼─────────────────────────────┐
 │ CDN / Edge (Vercel, images, static)│
 └──────┬─────────────────────────────┘
        │
 ┌──────▼─────────────────────────────────────────────────────┐
 │ Next.js App (serverless functions)                         │
 │  ┌─────────────┐ ┌────────────────┐ ┌───────────────────┐  │
 │  │ RSC pages   │ │ Server Actions │ │ Route Handlers    │  │
 │  │ (SSR/ISR)   │ │ (mutations)    │ │ (webhooks, cron,  │  │
 │  └──────┬──────┘ └───────┬────────┘ │  uploads, health) │  │
 │         └────────┬───────┘          └─────────┬─────────┘  │
 │          ┌───────▼───────────────────────────▼──────┐     │
 │          │ Domain services (framework-agnostic)     │     │
 │          │ pricing · availability · booking ·       │     │
 │          │ recommendations · analytics · notify     │     │
 │          └───────┬──────────────────────────────────┘     │
 │          ┌───────▼────────┐   ┌─────────────────────┐     │
 │          │ Authorization  │   │ Prisma / SQL        │     │
 │          │ (requireRole)  │   └──────────┬──────────┘     │
 └──────────────────────────────────────────┼────────────────┘
                                            │
   ┌────────────────┬────────────────┬──────▼────────┬───────────┐
   │ Cloudinary/UT  │ Resend (email) │ PostgreSQL    │ Upstash   │
   │ (images)       │                │ (pooled)      │ (Redis/Q) │
   └────────────────┴────────────────┴───────────────┴───────────┘
```

### 9.3 Project Structure

```
/prisma
  schema.prisma
  migrations/            (includes custom SQL: btree_gist + exclusion constraint)
  seed.ts
/src
  /app
    (public)/            home, vehicles, rentals, static pages
    (auth)/              login, register, reset
    (customer)/account/
    driver/              layout enforces DRIVER
    admin/               layout enforces ADMIN
    api/                 webhooks, cron, health, uploadthing
    sitemap.ts  robots.ts  manifest.ts  opengraph-image.tsx
  /components            ui/ (shadcn), vehicle/, booking/, driver/, admin/
  /server
    /services            pricing.ts availability.ts booking.ts recommend.ts analytics.ts
    /actions             one file per domain (zod-validated)
    /auth                session.ts, requireRole.ts
    /email               templates + sender
    /jobs                reminders.ts, overdue-check.ts
  /lib                   prisma.ts, env.ts (zod-validated), money.ts, time.ts, slug.ts, logger.ts
  /validation            zod schemas shared by client & server
  /tests                 unit/, integration/, e2e/
```

Rule: **business logic lives in `/server/services`**, with no React or Next imports, so it's unit-testable and reusable by actions, cron jobs, and scripts.

### 9.4 Data Model (Prisma, refined)

Changes from the earlier draft: normalized `City` table, vehicle is 1:N-ready, a separate pricing-request table, `blockedUntil`, payment/commission fields, audit log, settings, block-outs, and licence data.

```prisma
enum Role { CUSTOMER DRIVER ADMIN }
enum VehicleType { COMPACT SEDAN SUV VAN LUXURY MINI_BUS }
enum OfferedService { WITH_DRIVER WITHOUT_DRIVER BOTH }
enum ServiceType { WITH_DRIVER WITHOUT_DRIVER }
enum RequestStatus { PENDING APPROVED REJECTED }
enum BookingStatus { CONFIRMED IN_PROGRESS COMPLETED CANCELLED }
enum PaymentStatus { UNPAID PAID REFUNDED }

model User {
  id               String   @id @default(cuid())
  email            String   @unique            // store lowercased
  emailVerifiedAt  DateTime?
  name             String
  phone            String?
  passwordHash     String
  role             Role     @default(CUSTOMER)
  isActive         Boolean  @default(true)
  licenseNumber    String?
  licensePhotoUrl  String?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  driverProfile    DriverProfile?
  bookings         Booking[] @relation("CustomerBookings")
  @@index([role])
}

model City {
  id        String  @id @default(cuid())
  name      String
  slug      String  @unique
  region    String?
  isActive  Boolean @default(true)
  lat       Float?
  lng       Float?
}

model DriverProfile {
  id                String   @id @default(cuid())
  userId            String   @unique
  user              User     @relation(fields: [userId], references: [id])
  displayName       String?
  age               Int?
  yearsExperience   Int?
  bio               String?
  photoUrl          String?
  homeCityId        String?
  homeCity          City?    @relation("HomeCity", fields: [homeCityId], references: [id])
  serviceCities     DriverServiceCity[]
  onboardingStep    Int      @default(1)
  isProfileComplete Boolean  @default(false)
  isRemoved         Boolean  @default(false)
  removedAt         DateTime?
  vehicles          Vehicle[]
  bookings          Booking[] @relation("DriverTrips")
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  @@index([isRemoved, isProfileComplete])
}

model DriverServiceCity {
  driverProfileId String
  cityId          String
  driverProfile   DriverProfile @relation(fields: [driverProfileId], references: [id])
  city            City          @relation(fields: [cityId], references: [id])
  @@id([driverProfileId, cityId])
  @@index([cityId])
}

model Vehicle {
  id              String   @id @default(cuid())
  driverProfileId String
  driverProfile   DriverProfile @relation(fields: [driverProfileId], references: [id])
  slug            String   @unique        // immutable after creation
  make            String
  model           String
  year            Int
  vehicleType     VehicleType
  licensePlate    String   @unique
  seats           Int
  transmission    String
  hasAC           Boolean  @default(true)
  kmPerLiter      Float
  description     String
  conditions      String
  photos          String[]                // ordered; [0] is cover
  offeredService  OfferedService
  isListed        Boolean  @default(true) // driver's "accepting bookings" toggle
  pricing         DriverPricing[]
  pricingRequests PricingRequest[]
  blocks          VehicleBlock[]
  bookings        Booking[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  @@index([vehicleType, isListed])
}

model GlobalPricing {
  id          String @id @default(cuid())
  vehicleType VehicleType
  serviceType ServiceType
  hourlyRate  Decimal @db.Decimal(10,2)
  dailyRate   Decimal @db.Decimal(10,2)
  updatedAt   DateTime @updatedAt
  updatedById String?
  @@unique([vehicleType, serviceType])
}

// ACTIVE override (one row per vehicle+service)
model DriverPricing {
  id          String @id @default(cuid())
  vehicleId   String
  vehicle     Vehicle @relation(fields: [vehicleId], references: [id])
  serviceType ServiceType
  hourlyRate  Decimal @db.Decimal(10,2)
  dailyRate   Decimal @db.Decimal(10,2)
  setBy       Role                   // ADMIN directly, or DRIVER via approved request
  updatedAt   DateTime @updatedAt
  @@unique([vehicleId, serviceType])
}

// History of requests
model PricingRequest {
  id          String @id @default(cuid())
  vehicleId   String
  vehicle     Vehicle @relation(fields: [vehicleId], references: [id])
  serviceType ServiceType
  hourlyRate  Decimal @db.Decimal(10,2)
  dailyRate   Decimal @db.Decimal(10,2)
  status      RequestStatus @default(PENDING)
  adminNote   String?
  requestedAt DateTime @default(now())
  reviewedAt  DateTime?
  reviewedById String?
  @@index([status, requestedAt])
}

model VehicleBlock {
  id        String   @id @default(cuid())
  vehicleId String
  vehicle   Vehicle  @relation(fields: [vehicleId], references: [id])
  startTime DateTime
  endTime   DateTime
  reason    String?
  @@index([vehicleId, startTime, endTime])
}

model Booking {
  id                 String   @id @default(cuid())
  bookingNumber      String   @unique        // BK-YYYY-NNNNNN (sequence-based)
  customerId         String
  customer           User     @relation("CustomerBookings", fields: [customerId], references: [id])
  vehicleId          String
  vehicle            Vehicle  @relation(fields: [vehicleId], references: [id])
  driverProfileId    String
  driver             DriverProfile @relation("DriverTrips", fields: [driverProfileId], references: [id])

  serviceType        ServiceType
  startCityId        String
  endCityId          String
  startTime          DateTime                // UTC
  endTime            DateTime                // UTC
  blockedUntil       DateTime                // endTime + buffer, used by the exclusion constraint

  billableDays       Int
  billableHours      Int
  appliedDailyRate   Decimal @db.Decimal(10,2)
  appliedHourlyRate  Decimal @db.Decimal(10,2)
  rateSource         String                  // 'DRIVER' | 'GLOBAL'
  totalPrice         Decimal @db.Decimal(10,2)
  currency           String  @default("USD")
  commissionRate     Decimal @db.Decimal(5,4) @default(0)
  commissionAmount   Decimal @db.Decimal(10,2) @default(0)

  status             BookingStatus @default(CONFIRMED)
  paymentStatus      PaymentStatus @default(UNPAID)
  customerNote       String?
  cancelledAt        DateTime?
  cancelledBy        Role?
  cancelReason       String?
  startedAt          DateTime?
  completedAt        DateTime?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt

  @@index([vehicleId, startTime, blockedUntil])
  @@index([driverProfileId, status])
  @@index([customerId, createdAt])
  @@index([status, createdAt])
}

model Setting  { key String @id  value Json  updatedAt DateTime @updatedAt }
model AuditLog {
  id String @id @default(cuid())
  actorId String
  action String           // e.g. ROLE_CHANGED, DRIVER_REMOVED, PRICE_SET
  entityType String
  entityId String
  meta Json?
  createdAt DateTime @default(now())
  @@index([entityType, entityId])
}
```

**Custom migration (via `prisma migrate dev --create-only`, then edit the SQL):**
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
ADD CONSTRAINT no_overlapping_vehicle_bookings
EXCLUDE USING gist (
  "vehicleId" WITH =,
  tsrange("startTime", "blockedUntil", '[)') WITH &&
) WHERE ("status" IN ('CONFIRMED','IN_PROGRESS'));

ALTER TABLE "Booking" ADD CONSTRAINT chk_time_order CHECK ("endTime" > "startTime");
ALTER TABLE "VehicleBlock" ADD CONSTRAINT chk_block_order CHECK ("endTime" > "startTime");
```
> Prisma `DateTime` maps to `timestamp(3)` (no timezone). Store **UTC always**. Use `tsrange` consistently, or switch the columns to `timestamptz` + `tstzrange` via a native type attribute (`@db.Timestamptz(3)`), which is preferred.

### 9.5 Authentication & Authorization

- **One identity system only** (Auth.js *or* Supabase Auth). Don't mix.
- Sessions: JWT or database sessions with a short lifetime and httpOnly, secure, SameSite=Lax cookies.
- **Stale-role problem:** a JWT-embedded role goes stale when the admin promotes/demotes a user. Solution: the session carries `userId`, and `requireRole()` **re-reads the role from the DB** (cached per request with React `cache()`). The JWT role is only used for UI hints and coarse redirects.
- **Middleware is not a security boundary.** Edge middleware may be used for fast redirects (`/admin/*` → login), but **every Server Action, route handler, and server component data fetch must call `requireRole(...)` itself**. (Next.js middleware bypass vulnerabilities have occurred in the past, so defense in depth is mandatory.)
- Ownership checks: drivers may only touch rows where `vehicle.driverProfile.userId === session.userId`; customers only their own bookings. Implement as reusable guard functions (`assertOwnsBooking`, `assertOwnsVehicle`).

### 9.6 Key Server Operations (Actions / Endpoints)

| Domain | Operation | Auth |
|---|---|---|
| Auth | register, login, verifyEmail, requestReset, resetPassword | Public |
| Catalog | `searchVehicles(filters)`, `getVehicleBySlug` | Public |
| Trip | `checkTrip(input)` → `{valid, failures[], pricing, recommendations[]}` | Public (rate-limited) |
| Booking | `createBooking(input)`, `cancelBooking(id, reason)` | Customer |
| Booking | `startTrip(id)`, `completeTrip(id)` | Driver (own) / Admin |
| Booking | `adminCancelBooking(id, reason)` | Admin |
| Driver | `saveOnboardingStep(n, data)`, `updateVehicle`, `toggleListing`, `addBlock`, `removeBlock` | Driver |
| Pricing | `requestPricing`, `getEffectivePrice` | Driver / Public |
| Admin | `findUserByEmail`, `promoteToDriver`, `listDrivers(filters)`, `removeDriver(id)` | Admin |
| Admin | `setGlobalPricing`, `setDriverPricing`, `reviewPricingRequest(id, decision)` | Admin |
| Admin | `getAnalytics(range)`, `exportCsv(type)`, `updateSettings`, `manageCities` | Admin |
| System | `/api/cron/reminders`, `/api/cron/overdue`, `/api/health` | Secret token |

All inputs are validated with Zod. All mutations return a typed result (`{ok:true,data}` | `{ok:false,code,message,fields?}`), never leaking raw errors.

### 9.7 Atomic Booking Transaction (Critical Path)

```typescript
export async function createBooking(input: BookingInput, user: SessionUser) {
  return prisma.$transaction(async (tx) => {
    // 1. Lock the vehicle row to serialize concurrent attempts
    await tx.$queryRaw`SELECT id FROM "Vehicle" WHERE id = ${input.vehicleId} FOR UPDATE`;

    // 2. Re-run ALL validation + pricing on the server (never trust the client)
    const check = await runTripChecks(tx, input);      // service, cities, blocks, overlap
    if (!check.valid) throw new BookingRejected(check.failures);

    const price = await resolveAndCalculatePrice(tx, input);   // decimal-safe
    const settings = await getSettings(tx);

    // 3. Insert; the DB exclusion constraint is the final safety net
    try {
      return await tx.booking.create({
        data: {
          bookingNumber: await nextBookingNumber(tx),
          customerId: user.id,
          ...input,
          blockedUntil: addHours(input.endTime, settings.bufferHours),
          ...price.snapshot,
          commissionRate: settings.commissionRate,
          commissionAmount: price.total.mul(settings.commissionRate),
        },
      });
    } catch (e) {
      if (isPgError(e, "23P01")) throw new BookingConflict(); // exclusion_violation
      throw e;
    }
  });
  // After commit: enqueue emails (never send inside the transaction)
}
```
Notes: use the pooled connection string for runtime and `directUrl` for migrations. Keep the transaction short. `bookingNumber` is generated from a DB sequence (not random) to avoid collisions.

### 9.8 Recommendation Query Logic
Candidates satisfy, for the same inputs: `isListed`, driver not removed and profile complete, offers service type, **has both cities** (via `DriverServiceCity`, grouped/`EXISTS` for each city), no overlapping booking window (`startTime < requestedEnd AND blockedUntil > requestedStart`), no overlapping block-out, a price resolvable, and not the driver's own vehicle if the customer is a driver. Sorting is as in BKG-06. Cap results at 24 and return the top 6 to the UI.

### 9.9 Caching & Rendering Strategy

| Page | Strategy |
|---|---|
| Home, city/type landing pages | ISR (revalidate 10 min) + on-demand `revalidateTag` when vehicles change |
| Catalog | SSR with cached query (short TTL), filters via `searchParams` |
| Vehicle detail (static info) | ISR + tag revalidation; **availability and trip check always dynamic** (client-triggered server action) |
| Dashboards | Dynamic, no cache |
| Images | CDN with immutable, hashed URLs |

### 9.10 File Uploads
Direct-to-storage signed uploads. Validate type (JPEG/PNG/WebP), max 8 MB, and magic-bytes check server-side. Strip EXIF (GPS). Generate responsive variants. Licence photos are stored **private** (signed URLs, admin-only access).

### 9.11 Background Jobs
- `reminders` (hourly): bookings starting in 24h → emails.
- `overdue` (hourly): bookings past `endTime + 24h` not completed → admin alert list.
- Email sending uses a queue with retry/backoff and a dead-letter log.

### 9.12 Analytics Queries
Use Prisma `groupBy` or SQL for:
```sql
-- Per-driver performance in range
SELECT d.id,
  COUNT(*) FILTER (WHERE b.status='COMPLETED')                 AS completed,
  COUNT(*) FILTER (WHERE b.status IN ('CONFIRMED','IN_PROGRESS')) AS upcoming,
  COUNT(*) FILTER (WHERE b.status='CANCELLED')                 AS cancelled,
  COALESCE(SUM(b."totalPrice") FILTER (WHERE b.status='COMPLETED'),0) AS revenue,
  COALESCE(SUM(b."commissionAmount") FILTER (WHERE b.status='COMPLETED'),0) AS commission
FROM "DriverProfile" d LEFT JOIN "Booking" b ON b."driverProfileId"=d.id
  AND b."createdAt" BETWEEN $1 AND $2
GROUP BY d.id;
```
If volume grows, move to materialized views refreshed on a schedule.

---

## 10. SEO Specification

| Area | Requirement |
|---|---|
| Rendering | All public pages server-rendered, with content in initial HTML |
| URLs | Clean, lowercase, hyphenated. Vehicle slug = `{year}-{make}-{model}-{city}-{shortid}`, **immutable** once created. |
| Metadata | `generateMetadata` per page: unique `<title>` (≤ 60 chars) and description (≤ 155), canonical URL, Open Graph + Twitter cards, dynamic OG image |
| Landing pages | `/rentals/[city]` and `/rentals/[city]/[type]` with unique intro copy, FAQs, and listings. Generate only for combinations with ≥ 1 vehicle (avoid thin/empty pages), `noindex` filtered catalog URLs with many params, canonical to the base. |
| Structured data | JSON-LD: `Organization`/`AutoRental` (home), `Product` + `Offer` (vehicle; price, currency, availability), `BreadcrumbList` (all), `FAQPage` (FAQ/landing) |
| Sitemap | `sitemap.ts` generates vehicles, cities, city×type, static pages with `lastModified`. Split into multiple sitemaps if > 50k URLs. |
| Robots | Allow public pages; disallow `/admin`, `/driver`, `/account`, `/api`, `/booking`, and parameterized duplicates. Sitemap reference included. |
| Removed vehicles | Return a helpful page with recommendations and `noindex`, or 410 for permanently removed |
| Performance | Core Web Vitals: LCP < 2.5s, INP < 200ms, CLS < 0.1. `next/image` with `sizes`, priority for hero/cover only, `next/font`, minimal client JS, no render-blocking third-party scripts |
| Content | H1 once per page, logical heading order, descriptive alt text, internal links between city/type/vehicle pages |
| Tools | Google Search Console + Bing Webmaster verification, Lighthouse CI in pipeline |
| i18n (later) | `hreflang` + locale subpaths |

---

## 11. Security & Compliance

- **Transport:** HTTPS only, HSTS, secure headers (CSP, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors).
- **Input:** Zod on every boundary. Prisma parameterization means no string-built SQL (`$queryRaw` only via tagged templates).
- **XSS:** React escaping. Driver-entered text (bio, conditions) is rendered as plain text, never as raw HTML.
- **CSRF:** Server Actions' origin checks + SameSite cookies. Custom route handlers that mutate must verify origin or tokens.
- **Rate limiting:** auth, trip check (prevents scraping/abuse), contact form, upload endpoints.
- **Bot protection:** Cloudflare Turnstile/hCaptcha on register and contact form.
- **PII:** Phone/email visible only to relevant parties after booking. Licence photos private. Data-retention policy and account deletion that anonymizes PII but keeps booking financial records.
- **Secrets:** environment variables only, validated at boot by `env.ts`, never committed. Separate secrets per environment.
- **Audit:** log role changes, removals, pricing changes, cancellations.
- **Dependencies:** Dependabot/Renovate, `npm audit` in CI.
- **Backups:** daily automated DB backups + point-in-time recovery; test restore quarterly.
- **Legal pages:** Terms, Privacy, Cancellation policy, cookie banner if required by the target region.

---

## 12. Non-Functional Requirements

| Category | Target |
|---|---|
| Availability | 99.9% monthly |
| Performance | p95 server response < 500ms for trip check; catalog TTFB < 600ms; mobile LCP < 2.5s on 4G |
| Scalability | Handle 100 concurrent users and 10k vehicles/100k bookings without redesign (indexes in §9.4) |
| Consistency | Zero double bookings (DB constraint + row lock) |
| Browser support | Last 2 versions of Chrome, Safari, Firefox, Edge; iOS Safari 15+, Android Chrome |
| Accessibility | WCAG 2.1 AA |
| Observability | Structured logs with request IDs, Sentry alerts, uptime alerts, booking-failure rate alert |
| Time handling | UTC in DB, business timezone in UI, DST-safe date library (`date-fns-tz`/Luxon) |
| Data integrity | FKs everywhere, soft deletes for drivers/vehicles, money as Decimal |

---

## 13. Testing Strategy

| Level | Scope | Tools |
|---|---|---|
| Unit | Price calc (edge cases: <1h, exact 24h, smart-cap boundary, multi-day), validation rules, state machine, slug generation, timezone conversions | Vitest |
| Integration | Services against a real Postgres (Testcontainers/Neon branch): availability overlap, recommendations ordering, pricing resolution, driver removal pre-check | Vitest |
| **Concurrency** | Fire 20 parallel `createBooking` calls for the same vehicle/window → **exactly 1 succeeds**, 19 get `BookingConflict` | Vitest script |
| E2E | Register → admin promotes → driver onboarding → customer books → driver completes → admin sees analytics. Mismatch flow shows reasons + same-type-first recommendations | Playwright |
| Authorization | Each protected route/action tested as each role (negative tests: customer calling admin action must fail) | Playwright/Vitest |
| Accessibility | axe-core in E2E on key pages, manual screen-reader pass | axe, NVDA/VoiceOver |
| Performance/SEO | Lighthouse CI thresholds | LHCI |
| Usability | 5 non-technical users per role complete core tasks unaided | Moderated sessions |

**CI gates:** typecheck, lint, unit+integration, E2E smoke, Lighthouse budget, build.

---

## 14. DevOps & Deployment

### 14.1 Environments
`local` → `preview` (per PR, with its own Neon branch DB) → `staging` → `production`.

### 14.2 Environment Variables
```
DATABASE_URL            (pooled)
DIRECT_URL              (for migrations)
AUTH_SECRET  AUTH_URL
NEXT_PUBLIC_SITE_URL
EMAIL_API_KEY  EMAIL_FROM
CLOUDINARY_* / UPLOADTHING_TOKEN
UPSTASH_REDIS_REST_URL / TOKEN
CRON_SECRET
SENTRY_DSN
TURNSTILE_SECRET / NEXT_PUBLIC_TURNSTILE_SITE_KEY
```

### 14.3 Pipeline
1. PR → GitHub Actions: install, lint, typecheck, tests (ephemeral Postgres), build.
2. Vercel creates a preview deployment.
3. Merge to `main` → deploy to staging → run `prisma migrate deploy` as a **separate CI step** (safer than in the build command) → smoke tests → manual promote to production.
4. Migrations follow **expand → migrate → contract** so deployments are backward-compatible and rollbacks are safe.

### 14.4 First-Time Setup
```
1. Create Neon/Supabase DB, Cloudinary/UploadThing, Resend, Upstash, Sentry
2. Set env vars in Vercel
3. npx prisma migrate deploy      # includes custom exclusion-constraint SQL
4. npx prisma db seed             # admin account, cities, global pricing matrix, default settings
5. Connect domain, enable HTTPS, set up email DNS (SPF, DKIM, DMARC)
6. Submit sitemap to Search Console
```
Seed must read the admin email/password from env and force a password change on first login.

### 14.5 Optional Portability
Provide a `Dockerfile` + `docker-compose.yml` (app + Postgres) for local development or self-hosting, which avoids vendor lock-in.

---

## 15. Delivery Plan (Team of 2–3 developers + 1 designer)

| Phase | Duration | Deliverables |
|---|---|---|
| **0. Discovery & Design** | 1–2 wks | Confirm assumptions A1–A7, design system, wireframes, clickable prototype for the booking flow, usability test round 1 |
| **1. Foundation** | 1–2 wks | Repo, CI/CD, DB + migrations (incl. exclusion constraint), auth, RBAC guards, seed, design system components, email setup |
| **2. Driver supply side** | 2 wks | Admin promote-by-email, driver wizard, vehicle management, image upload, admin driver directory |
| **3. Pricing** | 1 wk | Global matrix, overrides, request/approval flow, price engine + tests |
| **4. Customer core** | 2–3 wks | Catalog, filters, detail page, trip check, recommendations, atomic booking, emails, my bookings, cancellation |
| **5. Trips & Admin ops** | 1–2 wks | Driver trip actions, admin bookings, driver removal flow, analytics dashboard, CSV export, settings |
| **6. SEO, Hardening, QA** | 1–2 wks | Landing pages, JSON-LD, sitemap, a11y fixes, performance tuning, security review, load + concurrency tests, usability round 2 |
| **7. Launch** | 1 wk | Production setup, data seeding, monitoring, runbook, soft launch with a few real drivers |

Total ≈ **10–14 weeks** for MVP.

---

## 16. Acceptance Criteria (Definition of Done)

**Core scenarios (must pass in E2E):**
1. A newly registered user is a CUSTOMER. After admin lookup by email and promotion, the same user sees "Driver Portal" on next load, with no re-login required beyond a normal session refresh.
2. A driver cannot go live until all 4 wizard steps are complete. The vehicle appears in the public catalog immediately afterward.
3. A customer selecting a vehicle with a start or end city outside its operating cities sees a specific amber explanation naming the city and the operating cities, plus recommended vehicles that cover both cities and are free for the dates. **Vehicles of the same type appear before other types.**
4. A vehicle that doesn't offer the chosen service type reports that reason. Multiple simultaneous failures are all listed.
5. After booking, the same vehicle returns "booked" for any overlapping window (plus buffer) in trip check, catalog date filter, and recommendations. 20 concurrent booking attempts yield exactly one booking.
6. The driver can see the booking and customer contact but has **no** reject/cancel control.
7. Changing a price afterward doesn't change the existing booking's totals.
8. A driver's price request appears in the admin inbox. On approval the new price applies to new bookings only. On rejection the driver sees the note.
9. Removing a driver with future bookings is blocked until those bookings are resolved. After removal, analytics still show their historical trips and revenue.
10. The admin analytics show total orders, completed trips per driver, and revenue consistent with the database (verified by a reconciliation test).
11. Customer, driver, and admin routes reject unauthorized roles on the server (tested with direct action calls, not just UI hiding).

**Quality gates:** Lighthouse mobile ≥ 90 (Perf), ≥ 95 (A11y), 100 (SEO) on home, catalog, and vehicle pages. Zero critical axe violations. No `any` in the domain services. ≥ 80% coverage on `/server/services`.

---

## 17. Launch Checklist

- [ ] Legal pages and cancellation policy are approved by the owner
- [ ] Global pricing matrix is filled for every vehicle type × service type
- [ ] Cities list is verified
- [ ] Admin account is secured (strong password, 2FA if available)
- [ ] Email domain authenticated (SPF/DKIM/DMARC), test mails land in inbox
- [ ] Sentry, uptime monitor, and backup verified
- [ ] Sitemap submitted, robots.txt checked, canonical URLs verified
- [ ] Load test and concurrency test passed
- [ ] Runbook written (how to restore backup, rotate secrets, roll back a deploy, handle a double-booking report)
- [ ] 3–5 pilot drivers onboarded and a test booking run end to end in production

---

## 18. Open Questions for the Owner

1. Will customers pay online at booking, at pickup, or by bank transfer? (Affects A1 and the cancellation/refund policy.)
Let implement later for now just order placement 
2. Does the company take a commission from drivers, or is all booking revenue the company's?
Let implement later for now no
3. Should self-drive require a security deposit and licence verification? (Recommended: yes.) yes
4. Which countries, currency, and languages at launch? Srilanka LKR english
5. Is there a mileage limit per day for self-drive (and an extra-km charge)? If so, per-km pricing moves up in priority. NO
6. Should customers be allowed to book on behalf of someone else, or to request one-way trips with different pricing? No
7. Who handles customer support, and through which channel (WhatsApp/phone/email)?
Let implement later (For now don't add customer support feature)

---
