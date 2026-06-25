# Regulatory Document Repository — Redesign Plan

Transform the existing **Tech → Document Repository** into a full **Regulatory → Document & Regulatory Repository** management system, modeled like a utility-grade compliance portal.

## 1. Module Rename: Tech → Regulatory (scoped)

To avoid breaking the entire Tech workspace (Dashboard, MCP Monitor, DISCOM TOD, Landed Cost, State Config, Audit Log), the rename is applied **only to the Document Repository surface** within the Tech workspace:

- Sidebar: under the existing Tech section, rename the group label that wraps the Document Repository entry to **"Regulatory"** and rename the item to **"Document Repository"** (icon: `ScrollText`).
- The route stays `/employee/tech/documents` (no functional URL break) but page chrome, breadcrumbs, and header all read **Regulatory → Document Repository**.
- Page title: **"Regulatory Document Repository"**
- Subtitle: *"Centralized repository for all regulatory orders, petitions, tariff documents and compliance records."*

> If you want the URL itself moved to `/employee/regulatory/documents` with a redirect from the old path, I'll add that — confirm in chat after approval.

## 2. Top Action Bar (right-aligned)

Single sticky bar containing, left → right:

- **Search** input (300px) — searches name, subject, category, FY, uploader
- **Advanced Filters** button (opens filter drawer, shows active count badge)
- **Export** button (CSV of current filtered view)
- **Upload Document** primary button (opens upload drawer)

Below the bar: **active filter chips** row with individual remove ×, plus "Clear all".

## 3. Filter Drawer

Right-side `Sheet` containing grouped filter sections:

- **Category** — multi-select with checkboxes:  
  Circular, Regulation, Business Rules, Tariff Order, FPPA, Petition, Suo Moto Proceeding, Letter / Application, Transmission Losses, Amendments, CTU, STU, Distribution / Wheeling Charges, ISTS Losses, Wheeling Losses
- **Financial Year** — multi-select (FY22-23 … FY26-27)
- **Status** — Active, Expired, Archived, Upcoming
- **Subject** — text contains
- **Date controls** — three independent range pickers: Release Date, Implementation Date, End Date
- **Quick presets** (chip row at top of drawer): Current FY, Previous FY, Last 30 Days, Last 90 Days
- Footer: Reset / Apply

## 4. Document Table

Compact, sortable, paginated (10/25/50 rows). Columns:

| Column | Notes |
|---|---|
| Document Name | filename + small file-type icon |
| Subject | truncated, tooltip on hover |
| Category | colored pill |
| Financial Year | e.g. FY 25-26 |
| Release Date | dd MMM yyyy |
| Created Date | sortable |
| Updated Date | sortable |
| Valid From | |
| Valid To | |
| Status | colored badge — Active (green), Expired (red), Archived (gray), Upcoming (amber) |
| Uploader | name + avatar initial |
| Actions | Download, Edit, Archive, Activate/Deactivate (icon row + overflow menu) |

Status auto-derived from dates + manual archive flag:
- `archived` → Archived
- today < validFrom → Upcoming
- today > validTo → Expired
- else → Active

## 5. Upload Drawer (multi-step form)

Two-step `Sheet`:

**Step 1 — Metadata** (required before file selection):
- Document Name, Subject, Category, Financial Year
- Release Date, Implementation Date, End Date, Valid From, Valid To
- Description / Notes (textarea)
- **Show to Customer** toggle (Yes/No)
- **Customer Notification Visibility** select: 7 / 15 / 30 days / Custom (number input)
- Status (Active / Upcoming / Archived)

**Step 2 — File Upload**: drag-drop + browse, shows selected file, Submit.

Validation via `zod` (required fields, Valid To ≥ Valid From, etc.).

## 6. Edit & Validity Management

Edit drawer reuses Step 1 form prefilled. Admin can:
- extend Valid To
- reactivate Expired (set new Valid To, status → Active)
- archive (sets `archived: true`, status → Archived, retains record)
- toggle "Show to Customer"

Every edit appends to **version history** (stored on doc: `versions: [{at, by, change}]`), shown in a "History" tab inside the edit drawer.

## 7. Customer Notification Logic

Each doc carries `showToCustomer` + `notificationExpiresAt` (= upload date + visibility duration).  
A small helper `isVisibleToCustomer(doc)` returns true while `showToCustomer && now < notificationExpiresAt`.  
Repository keeps the doc forever; only the customer-side notification disappears. (No customer UI changes in this task — the flag is stored and surfaced in the admin row as a small "Cust. visible until …" hint.)

## 8. UI/UX

- Clean light/regulatory theme using existing tokens (`--card`, `--border`, `--muted`, `--secondary`).
- Compact density (h-10 rows, `text-sm`).
- Sortable headers with chevrons.
- Sticky table header, sticky action bar.
- Responsive: action bar wraps on <1280px; table horizontally scrolls.
- All semantic color tokens — no raw hex.

## 9. Persistence

Stays on `localStorage` key, **migrated** from `techDocRepository` → `regulatoryDocRepository`. On first load, existing entries are mapped to the new schema (default: Status=Active, Category=Regulation, etc.) so the page is not empty.

## 10. Technical Files

- **New:** `src/pages/employee/tech/RegulatoryDocRepository.tsx` (replaces TechDocRepository as default export; old file kept as thin re-export to avoid import breakage, then deleted).
- **New:** `src/components/employee/regulatory/DocFilterDrawer.tsx`
- **New:** `src/components/employee/regulatory/DocUploadDrawer.tsx`
- **New:** `src/components/employee/regulatory/DocEditDrawer.tsx`
- **New:** `src/lib/regulatoryDocs.ts` — types, defaults, status computation, storage, migration, CSV export.
- **Edit:** `src/components/employee/EmployeeSidebar.tsx` — add "Regulatory" group label + rename item.
- **Edit:** `src/App.tsx` — only if route is renamed (default: keep route).
- Uses existing `Sheet`, `Table`, `Badge`, `Select`, `Calendar`, `Popover`, `Tabs`, `DropdownMenu`, `Pagination` shadcn components.

## 11. Out of Scope (this task)

- Real backend persistence (still localStorage, matching current module).
- Customer-facing notification rendering (only the admin-side flag + expiry are stored).
- Renaming other Tech sub-modules.
