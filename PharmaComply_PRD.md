# PharmaComply --- Product Requirements Document (PRD)

**Version:** 1.0\
**Date:** 28 December 2026\
**Product type:** Multi-tenant SaaS platform\
**Initial market:** Retail pharmacies in Uttar Pradesh, India\
**Primary users:** Independent medical-store owners and authorised
pharmacy staff

> **Regulatory validation notice:** This PRD describes a product
> intended to help pharmacies publish and maintain information
> reportedly required under UP FSDA directions. Before launch or making
> compliance claims, obtain and review the signed applicable FSDA
> circulars, amendments and district-level instructions with a qualified
> regulatory professional or the relevant Drug Inspector. The exact
> mandatory fields, stock-publication format, frequency, display method,
> scope and enforcement provisions must be confirmed from the
> controlling documents. The platform must not claim government
> approval, certification or guaranteed legal compliance.

------------------------------------------------------------------------

## 1. Product summary

PharmaComply helps a pharmacy maintain a public digital information page
and manage the information displayed on it.

The product has two main experiences:

1.  **Private owner dashboard:** The pharmacy owner or authorised staff
    enters and updates pharmacy, licence, pharmacist and medicine-stock
    information.
2.  **Public pharmacy page:** Customers, members of the public and
    inspectors can access the pharmacy's published information without
    signing in.

The platform can generate a unique public URL and a QR code that opens
the public page. The pharmacy can print a counter poster containing the
QR code and URL.

PharmaComply is not a government portal, pharmacy licence issuer,
medicine marketplace, billing system or substitute for the pharmacy's
legal responsibilities.

## 2. Problem statement

Many independent pharmacies do not have a dedicated website or technical
staff. They may maintain medicine information in billing software,
spreadsheets or paper records. Creating and maintaining a separate
public information page can therefore be inconvenient.

PharmaComply aims to reduce this effort by providing: - A guided
pharmacy setup process. - A simple way to enter or import stock
information. - A public page generated from approved information. - A QR
code and printable counter poster. - Reminders and a record of
publication updates.

## 3. Goals

### 3.1 Product goals

-   Let a pharmacy create and manage its own public information page.
-   Make required information accessible to the public without login.
-   Make stock updates straightforward, including spreadsheet import.
-   Display when public information was last published or updated.
-   Provide a unique QR code and URL for each pharmacy.
-   Keep each pharmacy's data private from other pharmacy accounts.
-   Support a future hospital-pharmacy pricing disclosure module,
    subject to confirmation of the applicable requirements.

### 3.2 Business goals

-   Validate demand with independent pharmacies in Uttar Pradesh.
-   Onboard the first pilot pharmacies with minimal training.
-   Offer setup, hosting, support and maintenance as a recurring
    service.
-   Build a reusable multi-pharmacy platform rather than hand-coding
    separate websites.

## 4. Non-goals for MVP

The first release will not include: - Online medicine ordering or
delivery. - Online payments or checkout. - Prescription upload or
patient accounts. - Doctor appointments or telemedicine. - Pharmacy
billing, accounting or a full ERP. - Medicine recommendations or
clinical advice. - Automatic verification or certification by UP FSDA. -
Direct government database integration unless an authorised integration
is later provided. - Automatic live stock synchronisation with billing
systems.

## 5. Users and roles

### 5.1 Pharmacy owner

The owner registers the pharmacy, supplies its information, approves
publication and manages staff access.

### 5.2 Authorised pharmacy staff

Staff can perform permitted tasks such as editing stock or preparing
updates. Permissions are controlled by the owner.

### 5.3 Public visitor

A customer or other visitor opens the public page through its URL or QR
code. No account is required.

### 5.4 Platform administrator

The SaaS operator manages tenant accounts, support, subscription status,
abuse reports and platform configuration. Platform administrators must
not casually edit pharmacy-supplied regulatory information.

## 6. Core user journeys

### Journey A --- Pharmacy onboarding

1.  Owner creates a PharmaComply account.
2.  Owner creates a pharmacy profile.
3.  Owner enters pharmacy name, licensed address, licence details and
    licence-holder details.
4.  Owner enters pharmacist details and uploads the pharmacist
    photograph and supporting documents where appropriate.
5.  Owner enters or imports medicine stock.
6.  Owner reviews the public-page preview.
7.  Owner confirms that the information is accurate and authorised for
    publication.
8.  Owner publishes the page.
9.  System creates a stable public URL and QR code.
10. Owner downloads and displays the counter poster.

### Journey B --- Public visitor

1.  Visitor scans the pharmacy's QR code or opens its URL.
2.  Public page loads without authentication.
3.  Visitor sees the pharmacy identity, published licence and pharmacist
    details, and published stock information.
4.  Visitor can see the date/time of the latest stock publication.
5.  Visitor is shown a note that displayed stock may change and should
    be confirmed with the pharmacy.

### Journey C --- Weekly stock publication

1.  Owner or staff opens the stock section.
2.  They add/edit stock manually or upload a supported CSV/XLSX
    template.
3.  System validates rows and displays errors before import.
4.  User reviews the proposed changes.
5.  User confirms publication.
6.  System stores a publication record and updates the public page.
7.  System records who published the update and when.
8.  System sends a reminder before the next configured update due date.

**Regulatory note:** Weekly updates are included as a product workflow
based on the reported direction. Confirm the exact legal cadence and
what stock fields must be public before launch.

## 7. Functional requirements

Priority definitions: - **P0:** Required for MVP. - **P1:** Important
next release. - **P2:** Later enhancement.

### 7.1 Authentication and account management

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  AUTH-01                 P0                      Owner can register and
                                                  sign in using a
                                                  verified email or
                                                  mobile number.

  AUTH-02                 P0                      Users can securely
                                                  reset access
                                                  credentials.

  AUTH-03                 P0                      Owner can invite
                                                  authorised staff.

  AUTH-04                 P1                      Owner can assign roles
                                                  such as owner, manager
                                                  and stock editor.

  AUTH-05                 P0                      Sessions and sensitive
                                                  actions are protected
                                                  against unauthorised
                                                  access.
  -----------------------------------------------------------------------

### 7.2 Pharmacy profile and licence

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  PH-01                   P0                      Owner can create and
                                                  edit pharmacy name and
                                                  contact details.

  PH-02                   P0                      Owner can enter the
                                                  licensed premises
                                                  address.

  PH-03                   P0                      Owner can enter licence
                                                  number, licence
                                                  category/type and
                                                  relevant dates where
                                                  applicable.

  PH-04                   P0                      Owner can enter
                                                  licence-holder details.

  PH-05                   P0                      Owner can upload a
                                                  licence document for
                                                  private recordkeeping
                                                  and review.

  PH-06                   P0                      Owner must review and
                                                  confirm the information
                                                  before publication.

  PH-07                   P1                      System can remind the
                                                  owner about an
                                                  approaching licence
                                                  expiry date.

  PH-08                   P1                      System can show a
                                                  verification status
                                                  such as "Owner supplied
                                                  --- not independently
                                                  verified".
  -----------------------------------------------------------------------

### 7.3 Pharmacist information

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  PHAR-01                 P0                      Owner can enter
                                                  pharmacist's name.

  PHAR-02                 P0                      Owner can enter
                                                  pharmacist registration
                                                  number and relevant
                                                  registration details.

  PHAR-03                 P0                      Owner can upload a
                                                  pharmacist photograph.

  PHAR-04                 P0                      Owner must confirm
                                                  authority/consent to
                                                  publish the photograph
                                                  and details.

  PHAR-05                 P0                      Public page displays
                                                  the approved pharmacist
                                                  information.

  PHAR-06                 P1                      Owner can maintain
                                                  pharmacist assignment
                                                  history.

  PHAR-07                 P1                      Owner can mark a
                                                  pharmacist as no longer
                                                  associated with the
                                                  pharmacy and update the
                                                  public page.
  -----------------------------------------------------------------------

### 7.4 Medicine stock

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  STOCK-01                P0                      Owner/staff can add a
                                                  medicine record.

  STOCK-02                P0                      Medicine record
                                                  supports medicine name
                                                  and brand/generic
                                                  information where
                                                  available.

  STOCK-03                P0                      Stock entry can record
                                                  quantity and unit
                                                  internally.

  STOCK-04                P0                      User can edit or
                                                  deactivate a medicine
                                                  record.

  STOCK-05                P0                      User can import stock
                                                  using a documented
                                                  CSV/XLSX template.

  STOCK-06                P0                      Import preview
                                                  identifies invalid rows
                                                  and duplicate records
                                                  before saving.

  STOCK-07                P0                      User must review and
                                                  confirm a stock
                                                  publication.

  STOCK-08                P0                      Public page displays
                                                  only the approved
                                                  fields selected for
                                                  public disclosure.

  STOCK-09                P0                      Public page shows last
                                                  publication date/time.

  STOCK-10                P0                      System maintains
                                                  publication history.

  STOCK-11                P1                      System sends
                                                  stock-update reminders.

  STOCK-12                P1                      System supports batch
                                                  number and expiry date
                                                  for internal inventory
                                                  management.

  STOCK-13                P2                      Integrations with
                                                  pharmacy billing/POS
                                                  software.
  -----------------------------------------------------------------------

**Important design decision:** Do not assume that every internal
inventory field must be public. Keep internal inventory fields separate
from public disclosure fields. Finalise the public fields only after
reviewing the signed direction.

### 7.5 Public pharmacy website

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  PUB-01                  P0                      Each pharmacy has a
                                                  unique, stable public
                                                  URL.

  PUB-02                  P0                      Public page works
                                                  without login.

  PUB-03                  P0                      Page displays the
                                                  pharmacy's published
                                                  identity and address.

  PUB-04                  P0                      Page displays approved
                                                  licence and
                                                  licence-holder details.

  PUB-05                  P0                      Page displays approved
                                                  pharmacist information
                                                  and photograph.

  PUB-06                  P0                      Page displays the
                                                  latest published stock
                                                  information.

  PUB-07                  P0                      Page shows last stock
                                                  publication date/time.

  PUB-08                  P0                      Page is responsive on
                                                  common mobile devices.

  PUB-09                  P0                      Unpublished edits are
                                                  not visible publicly.

  PUB-10                  P0                      Suspended, deleted or
                                                  unpublished pages
                                                  follow a defined access
                                                  policy and are not
                                                  silently represented as
                                                  compliant.

  PUB-11                  P1                      Public page can show a
                                                  contact number and
                                                  opening hours if the
                                                  owner chooses.

  PUB-12                  P1                      Public page supports
                                                  Hindi and English.
  -----------------------------------------------------------------------

### 7.6 QR code and poster

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  QR-01                   P0                      System generates a QR
                                                  code for the pharmacy's
                                                  public URL.

  QR-02                   P0                      QR code remains stable
                                                  if page content is
                                                  updated.

  QR-03                   P0                      Owner can download the
                                                  QR code as PNG and
                                                  print-ready PDF.

  QR-04                   P0                      Poster includes QR code
                                                  and the full public
                                                  URL.

  QR-05                   P0                      Poster must not claim
                                                  government approval or
                                                  certification.

  QR-06                   P1                      Owner can regenerate a
                                                  QR code if it is
                                                  compromised or needs
                                                  replacement.
  -----------------------------------------------------------------------

### 7.7 Reminders and audit trail

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  AUD-01                  P0                      System records
                                                  important changes to
                                                  pharmacy, pharmacist
                                                  and stock data.

  AUD-02                  P0                      Audit record includes
                                                  actor, action and
                                                  timestamp.

  AUD-03                  P0                      System records each
                                                  stock publication.

  AUD-04                  P1                      System sends
                                                  configurable
                                                  email/SMS/WhatsApp
                                                  reminders, subject to
                                                  consent and provider
                                                  availability.

  AUD-05                  P1                      Owner can review
                                                  publication history.
  -----------------------------------------------------------------------

### 7.8 Hospital pharmacy pricing module

This is a separate module and is not required for the first
independent-retail-pharmacy MVP.

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  HOSP-01                 P1                      Eligible hospital
                                                  pharmacy can enable the
                                                  pricing-disclosure
                                                  module.

  HOSP-02                 P1                      User can record
                                                  manufacturer, brand and
                                                  generic medicine name.

  HOSP-03                 P1                      User can record
                                                  applicable purchase
                                                  price (PTR) and patient
                                                  selling price (PTC).

  HOSP-04                 P1                      Public page displays
                                                  approved price
                                                  information.

  HOSP-05                 P1                      Price changes are
                                                  auditable.
  -----------------------------------------------------------------------

The precise hospital-pharmacy scope and price definitions must be
checked against the controlling government order before implementing
this module.

### 7.9 Platform administration

  -----------------------------------------------------------------------
  ID                      Priority                Requirement
  ----------------------- ----------------------- -----------------------
  ADMIN-01                P0                      Platform admin can view
                                                  and manage tenant
                                                  accounts.

  ADMIN-02                P0                      Platform admin can
                                                  support account
                                                  recovery without
                                                  exposing passwords.

  ADMIN-03                P0                      Platform admin can view
                                                  subscription status.

  ADMIN-04                P0                      Platform admin can
                                                  disable access for
                                                  abuse or security
                                                  reasons with an audit
                                                  record.

  ADMIN-05                P1                      Platform admin can view
                                                  aggregate operational
                                                  metrics.

  ADMIN-06                P1                      Platform admin can
                                                  handle public-page
                                                  correction or abuse
                                                  reports.
  -----------------------------------------------------------------------

## 8. Proposed screens

### Owner dashboard

1.  Sign up / sign in.
2.  Onboarding checklist.
3.  Dashboard overview.
4.  Pharmacy details.
5.  Licence details and document upload.
6.  Pharmacist details and photo.
7.  Medicine stock list.
8.  Add/edit medicine.
9.  Spreadsheet import and validation.
10. Review and publish stock.
11. Public website preview.
12. QR code and poster download.
13. Publication history.
14. Staff and account settings.

### Public website

1.  Pharmacy name and address.
2.  Licence and licence-holder details.
3.  Pharmacist name, registration number and photograph.
4.  Published medicine stock information.
5.  Last stock update timestamp.
6.  Optional contact details and opening hours.
7.  Disclaimer that availability may change and should be confirmed with
    the pharmacy.

### Platform administrator

1.  Tenant list.
2.  Tenant detail and account status.
3.  Subscription overview.
4.  Support and correction reports.
5.  Audit and security events.

## 9. Data model --- initial proposal

Suggested entities:

-   `Organization`
-   `Pharmacy`
-   `User`
-   `Membership`
-   `DrugLicence`
-   `Pharmacist`
-   `PharmacyPharmacistAssignment`
-   `Medicine`
-   `InventoryRecord`
-   `InventoryBatch` (optional for MVP)
-   `StockImport`
-   `StockPublication`
-   `StockPublicationItem`
-   `PublicPage`
-   `QRCode`
-   `AuditLog`
-   `Subscription`
-   `HospitalPriceDisclosure` (later module)

All pharmacy-owned records must be scoped to a `pharmacyId` or an
equivalent tenant identifier. A user may belong to more than one
pharmacy only if explicitly supported by the membership model.

## 10. Non-functional requirements

### Security and privacy

-   Enforce tenant isolation on every server-side read and write.
-   Use role-based access control.
-   Encrypt traffic using HTTPS.
-   Store passwords using a recognised password-hashing algorithm; never
    store plaintext passwords.
-   Restrict access to uploaded licence documents and other private
    files.
-   Publish only fields intentionally marked as public.
-   Obtain appropriate consent/authority before publishing a
    pharmacist's photograph and personal details.
-   Avoid collecting patient data; patient records are outside MVP
    scope.
-   Maintain secure backups and a tested restore process.
-   Apply rate limiting and protection against common web attacks.
-   Maintain audit logs for sensitive changes.

### Reliability and usability

-   Public pages should load quickly on low-bandwidth mobile
    connections.
-   Dashboard should work on common Android phones and desktop browsers.
-   Forms should use plain language and provide clear validation errors.
-   Provide Hindi and English support, with Hindi-first onboarding as a
    product priority.
-   Public pages should be accessible and readable.
-   Show clear error states when a stock upload fails.

### Data integrity

-   Never expose draft stock changes before publication.
-   Validate imported files before saving.
-   Preserve the previous publication if a new import fails.
-   Record publication timestamps using a consistent timezone strategy;
    display India Standard Time to users.
-   Do not silently overwrite another pharmacy's data.

## 11. Suggested technology

The following stack is a proposal, not a requirement:

-   Frontend: Next.js and TypeScript.
-   Backend: Bun and Express, or Next.js server functions if a simpler
    architecture is preferred.
-   Database: PostgreSQL.
-   ORM: Prisma.
-   File storage: Private S3-compatible object storage.
-   Authentication: Secure session-based authentication.
-   QR generation: A maintained QR-code library.
-   Hosting: Production-grade frontend and backend hosting with HTTPS,
    backups and monitoring.

Start with a modular monolith. Avoid microservices for the MVP.

## 12. MVP release plan

### Phase 0 --- Regulatory and customer validation

-   Obtain signed applicable FSDA directions and amendments.
-   Confirm which pharmacy categories are covered.
-   Confirm required public fields and exact stock disclosure format.
-   Confirm URL, QR-code and counter-display requirements.
-   Interview at least five independent pharmacy owners and two hospital
    pharmacy representatives.
-   Review existing pharmacy billing software export formats.

**Exit criteria:** A signed-off compliance field checklist and validated
workflow.

### Phase 1 --- Independent pharmacy MVP

Build: - Owner authentication. - Pharmacy and licence profile. -
Pharmacist profile. - Manual stock entry. - CSV/XLSX stock import. -
Public website generator. - QR code and printable poster. - Stock
publication history. - Basic reminders. - Platform admin.

**Exit criteria:** A pilot pharmacy can register, publish a page,
display a QR code and update stock without developer intervention.

### Phase 2 --- Pilot and improvement

-   Onboard 5--10 pharmacies.
-   Observe real owner workflows.
-   Measure time required for onboarding and weekly updates.
-   Fix import and usability problems.
-   Add Hindi-first help and support.
-   Validate pricing willingness.

### Phase 3 --- Growth features

-   Billing software integrations.
-   Staff permissions.
-   Multi-branch support.
-   WhatsApp reminders.
-   Hospital pharmacy pricing module.
-   Advanced reports.

## 13. MVP acceptance criteria

The MVP is ready for pilot when:

1.  A pharmacy owner can create an account.
2.  The owner can enter pharmacy, licence and pharmacist information.
3.  The owner can add stock manually and import a valid spreadsheet.
4.  The owner can review changes before publication.
5.  The system generates a public page with the approved information.
6.  The public page is accessible without login on a mobile phone.
7.  The system generates a QR code that opens the correct page.
8.  The owner can download a printable poster with QR code and URL.
9.  The owner can publish a subsequent stock update.
10. The public page displays the latest publication timestamp.
11. Another pharmacy cannot access the tenant's private data.
12. Audit records capture important changes and publications.

## 14. Risks and mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Regulatory interpretation is        Obtain signed circulars and written
  incomplete                          clarification before compliance
                                      claims.

  Pharmacy enters inaccurate          Owner attestation, document upload
  information                         and clear unverified status.

  Public stock becomes stale          Reminders, timestamps and visible
                                      stale-data warnings.

  Billing software formats differ     Start with a standard import
                                      template; add integrations after
                                      pilots.

  Sensitive information is exposed    Separate private documents from
                                      public fields and enforce access
                                      controls.

  Owners find updates difficult       Hindi-first UX, spreadsheet import
                                      and assisted onboarding.

  Competitors offer low prices        Differentiate through support,
                                      imports, usability and reliable
                                      publishing rather than website
                                      design alone.

  QR code is copied or altered        Use a stable HTTPS URL, branded
                                      poster and QR destination checks.
  -----------------------------------------------------------------------

## 15. Product positioning

**Short description:**\
A simple digital publishing and stock-update platform that helps
pharmacies maintain a public information page, share it through a QR
code and manage updates from one dashboard.

**Message to pharmacy owners:**\
"Enter your pharmacy details and medicine stock once. We create your
public pharmacy page and QR code, and make it easier to keep the
information updated."

**Important marketing restriction:**\
Do not state or imply that PharmaComply is an official government
portal, government-approved product or guarantee of legal compliance
unless formal authorisation exists.

## 16. Open questions to resolve before development

1.  What exact fields does the signed FSDA direction require on the
    public website?
2.  Must the public stock disclosure show quantities, availability, or
    another specified format?
3.  What exactly counts as the weekly update and how is the update date
    determined?
4.  Does the direction prescribe a specific URL or hosting arrangement?
5.  Does it require a printed QR code, a displayed URL, an app, or a
    specified combination?
6.  Which categories of retail and hospital pharmacies are covered?
7.  What exact additional hospital-pharmacy pricing fields and scope
    apply?
8.  Are there subsequent amendments, clarifications or district
    instructions?
9.  Which billing software is most common among the target pilot
    pharmacies?
10. What price will independent pharmacy owners actually pay?

------------------------------------------------------------------------

## Final MVP definition

Build **one private dashboard that lets a pharmacy owner enter and
publish pharmacy information and medicine stock, and one public website
that displays the approved information.** Generate a QR code and
printable poster for the public page.

Do not build a full pharmacy ERP. Validate the regulatory checklist and
the workflow with real pharmacies before expanding.
