# Release Notes - BOM Manager

## Version 0.4.4 (December 2026) - Safe Bulk Component Deletion

### Summary
Version 0.4.4 adds safe bulk component deletion in the Components catalog with project BOM usage alerts and one-click unselection of used components.

### What's New
- 🗑️ **Bulk Component Deletion with Project Usage Alert**: Added a **Bulk Delete** action to the Components catalog selection menu. Before deleting, it checks all selected components for project BOM dependencies, displays a warning alert and a detailed list of used components with their affected projects, required quantities, and designators, and provides a one-click **Unselect Used** button to exclude used components from the selection.

---

## Version 0.4.3 (December 2026) - Printable BOM Assembly Checklist, PDF Viewer, Gerber ZIP & 3D STL Preview

### Summary
Version 0.4.3 adds a printable BOM assembly checklist for hardware builds, an inline PDF preview and viewer, an interactive Gerber & Excellon ZIP viewer, and a 3D STL model & ZIP archive preview for project file attachments.

### What's New
- 🖨️ **Printable BOM Assembly Checklist**: Added a **Print** action to the Project BOM toolbar (in both the Project Detail page and BOM modal) that renders a clean, print-ready assembly checklist with checkboxes, part numbers, markings, packages, quantities, reference designators, shortage/analog notes, and an assembly sign-off footer.
- 📄 **Inline PDF Preview & Viewer**: Added a "View PDF" action button and clickable filename preview for PDF attachments in Project Files, opening an embedded PDF viewer inside the lightbox modal.
- 🧩 **Interactive Gerber ZIP Viewer**: Added a "View Gerber" preview modal for attached Gerber/Excellon ZIP archives with Top, Bottom, Side-by-Side, and individual Layers views, soldermask color presets, and interactive zoom, pan, and rotation controls.
- 🧊 **3D STL Model & ZIP Archive Preview**: Added a **3D Model (STL)** attachment category with automatic detection for `.stl` files and multi-part `.zip` STL archives, pre-upload 3D preview, and an interactive 3D viewer featuring camera presets, filament color swatches, Solid/Wireframe/X-Ray modes, build-plate grid, bounding box, orientation controls, dimensions/volume/triangle stats, per-part inspection and download, and a combined **View All** assembly mode.

---

## Version 0.4.2 (December 2026) - Custom Label Sizes & Simplified Printing

### Summary
Version 0.4.2 streamlines the Print Component Labels workflow by removing the redundant printer profile selector and adding support for custom label sizes.

### What's New
- 📐 **Custom Label Sizes**: Create and delete custom label dimensions (width and height in mm, with an optional name) directly in the Print Component Labels dialog, persisted in `localStorage`.
- 🖨️ **Native Driver Printing**: Removed the redundant Printer Profile dropdown and hardcoded printer-specific DPI/name references so printing works cleanly with any native OS printer driver.

---

## Version 0.4.1 (November 2026) - Category Custom Parameter & Package Loading Fixes

### Summary
Version 0.4.1 resolves issues when opening and editing category-specific custom parameters and package associations in the Categories Dictionary.

### Bug Fixes
- 🔧 **Category Package Loading**: Fixed a 404 error when fetching a category's associated packages while opening the category editor, ensuring category details load reliably.
- 📝 **Custom Parameter Options Editing**: Fixed a runtime error when saving a category custom parameter whose select options were loaded as a list, properly normalizing options between array and comma-separated text formats.

---

## Version 0.3.5 (November 2026) - Package Footprint ZIP Export/Import, Gallery Mode & Table Sorting

### Summary
Version 0.3.5 introduces complete Package & Footprint Export/Import workflows with technical drawing image bundling, adds an interactive Gallery Mode with full-size lightbox previews, enables sortable table columns across the Packages dictionary, and resolves media URL pathing.

### What's New
- 📦 **Packages Export to ZIP Archive**:
  - Export package footprints into portable ZIP archives containing `manifest.json` metadata and bundled technical drawing image files from `media/packages/`.
  - Supports exporting either all footprints or a customized checkbox selection.
- 📥 **Intelligent Package Import & Name Mapping**:
  - Import package archive files (`.zip` or `.json`) with an interactive preview modal.
  - Automatically matches footprints against existing database entries by name with "Exact match" and "New footprint" detection.
  - Interactive target remapping, sleek action selectors, and batch "Map Exact" / "Create All New" actions.
- 🖼️ **Gallery Mode for Package Drawings**:
  - Added interactive Table / Gallery view switching in the Packages Dictionary (`/dictionaries/packages`).
  - Gallery cards showcase large 280px drawing previews, footprint metadata, mount technology, pin counts, and hover zoom lightbox overlays.
- 🔀 **Interactive Sortable Table Columns**:
  - All data columns in the Packages dictionary (ID, Footprint Name, Mount Type, Pin Count, Drawing File, and Component Usage) are now fully interactive with ascending/descending natural alphanumeric sorting.
- 🔍 **Drawing Filename Display & Lightbox Previews**:
  - Replaced bulky table image thumbnails with clean, clickable monospace drawing filenames that open the full-size media lightbox dialog.
  - Normalized package media path resolution across client and server (`/media/packages/*`) with full `data:` URI support.

---

## Version 0.3.4 (September 2026) - Hardware Project Export/Import, Component Mapping & iBOM Localization

### Summary
Version 0.3.4 introduces complete Hardware Project Export & Import capabilities for sharing projects between users and environments, interactive component mapping, automated bundling of photos, datasheets, and drawings, and full localization for iBOM workflows.

### What's New
- 📦 **Project Export to ZIP Archive**: Export complete electronic hardware projects into portable ZIP packages containing project metadata, tags, full BOM requirements, custom technical specifications (`t_component_field_values`), project cover photo, attachments (`t_project_files`), component photos, datasheets, and package footprint drawings.
- 📥 **Intelligent Project Import & Component Mapping**: Import project export packages (`.zip` or `.json`) with an interactive preview workflow. Automatically matches BOM components against the local catalog by part name, footprint, or marking code with instant Exact/Suggested badges, and lets you re-use the Component Picker and Create/Clone dialogs on the fly.
- 📎 **Complete Media Asset Packaging & Extraction**: Bundles all related component photos, datasheet PDFs, and package drawings into the export package, automatically extracting them into local media storage upon import for newly created or matched items.
- 🌐 **KiCAD Interactive HTML BOM (iBOM) Localization**: Full bilingual localization (English & Ukrainian) for the KiCAD iBOM import dialog, streamlined table columns, and polished compact dialog sizing across import modals.
- ⚙️ **Category Change Specification Mapping**: Automatic mapping and data preservation of custom field values when changing component categories individually or in bulk, with safety warnings for unmapped discarded fields.

---

## Version 0.3.3 (September 2026) - Category Groups, Mechanical Components & Dictionary Enhancements

### Summary
Version 0.3.3 introduces Category Groups (Supercategories) for organizing component taxonomy, adds dedicated support for Mechanical & Non-Electrical parts (MECH mounting type with nullable pin counts), and delivers UI and workflow enhancements across dictionaries and component creation.

### What's New
- 🗂️ **Category Groups & Supercategories Taxonomy**: Organize component categories into top-level groups (e.g. Electronic, Mechanical, Fasteners, Optics, Cables). Includes a full dictionary management view (`/dictionaries/groups`) with CRUD, sort ordering, and safe deletion with category reassignment.
- 🔩 **Mechanical & Non-Electrical Components Support**: Added "MECH" mounting technology alongside SMD and THT for non-electrical parts (screws, nuts, springs, plastic cases, enclosures, standoffs). Packages support nullable pin counts and omit pin badges when not applicable.
- 🏷️ **Category Group Assignment & Quick Filtering**: Assign categories to groups directly in the Categories Dictionary, filter categories by group in toolbars, and view group classification chips across dictionary views.
- 📝 **Component Form Memory & Workflow Optimizations**: When "Add another component after saving" is enabled, all form fields (including Category, Package, Name, Storage, and Custom Specifications) are automatically preserved for rapid batch entry of component kits.
- 📐 **Dictionaries Table & Layout Refinements**: Expanded Actions column in Categories Dictionary for optimal usability, improved mounting technology toggles and filters across all dialogs, and streamlined storage section display.

---

## Version 0.3.2 (September 2026) - Category-Package Associations, Custom Specification Fields & Bulk Editing

### Summary
Version 0.3.2 brings Category ↔ Package associations to prevent invalid footprint selections, introduces dynamic category-specific Custom Specification Fields (e.g. Capacitance, Voltage, Current Gain hFE), and adds advanced technical specification filtering across the catalog.

### What's New
- 🔗 **Category ↔ Package Associations & Footprint Validation**: Configure allowed footprints and packages per category (e.g. Microcontrollers cannot be assigned 0603; Electrolytic Capacitors cannot be DIP-32). Component forms automatically filter packages with a convenient "Show all packages" override button.
- ⚡ **Category Technical Specifications & Parameter Re-use**: Define custom typed specification fields per category (numeric values with units like µF, V, mA, Ω, hFE, text parameters, or dropdown options). Easily re-use parameters across categories (e.g. hFE, VCEO, IC for PNP & NPN transistors) using the "Copy from Category..." tool and standard electronic presets.
- 🔎 **Advanced Technical Specification Filtering**: Filter components by their dynamic technical specifications directly in the catalog toolbar (numeric min/max ranges, dropdown options, text matches) when browsing specific categories.
- 📊 **Component Specifications in Details & Catalog Views**: Component specifications with units are clearly displayed in Component Details overview and as compact parameter badges in the main catalog table.
- ✏️ **Bulk Component Editing & Multi-Selection**: Select filtered components (one by one or all visible) and batch-update Category, Package/Footprint, Component Photo, Datasheet, and Category Specification Parameters with granular per-field update controls.

---

## Version 0.3.1 (September 2026) - Hardware Project Tagging, Image Attachments & Fast Filtering

### Summary
Version 0.3.1 introduces Hardware Project Tagging, allowing flexible taxonomy, categorization (e.g., Commodore 64, Retro, SMD, KiCAD), multi-select tag filtering, autocomplete, and seamless project management.

### What's New
- 🏷️ **Hardware Project Tags & Categorization**: Assign custom and predefined tags to electronic hardware projects (e.g. "commodore 64", "retro", "smd"). Tags are normalized in dedicated relational tables (`t_tags` and `t_project_tags`) with automatic project counts and autocomplete.
- 🔍 **Multi-Select Tag Filter & Instant Click-to-Filter**: Filter projects effortlessly with a multi-select combobox in the projects toolbar. Clicking any tag chip on a project card toggles the tag filter immediately.
- 📋 **Project Tags in BOM Dialog & Project Details**: Project tags are clearly displayed across all interfaces: Project Cards, Project BOM modal header, and the dedicated Project Details overview page.
- 🖼️ **Image Attachments Support (PNG, JPG, SVG)**: Attach board photos, assembly diagrams, and vector schematics directly to project files with automatic type detection, interactive table thumbnails, upload preview, and full-screen lightbox viewing.

---

## Version 0.3.0 (September 2026) - Multi-Currency Orders, Action Columns Alignment & Purchase Workflow Redesign

### Summary
Version 0.3.0 delivers complete multi-currency support with automated exchange rate recalculations, introduces the dynamic table action columns alignment and gap elimination rule, redesigns the Purchase Confirmation modal, and expands full Ukrainian localization.

### What's New
- 💰 **Multi-Currency System & Exchange Rates**:
  - Configure the primary operating currency (`USD`, `EUR`, `UAH`, `PLN`) and enable up to 3 additional secondary currencies in Settings (`/settings`).
  - Choose supplier order currencies with dynamic currency symbols (`$`, `€`, `₴`, `zł`) and real-time conversion breakdown in order dialogs.
  - Dedicated `t_exchange_rates` database table keeping historical dated exchange rates with bidirectional rate conversion.
- 💱 **Automated Order Recalculation by Nearest Date**:
  - Order costs are automatically normalized to the base currency using the nearest exchange rate to the order date (`ABS(DATEDIFF)` / milliseconds diff).
  - Keeps project BOM estimates, component metrics, and purchase reports financially accurate across multiple currencies.
- 📐 **Action Columns Alignment & Dynamic Gap Elimination**:
  - Rebuilt all table action columns (Shopping List, Purchases Report, BOM Table, Component Details) to dynamically omit unused conditional slots and collapse column widths with 0 gap when no items in the visible view require the action.
  - When an action is active on at least one row, column widths expand and ineligible rows display light-grey disabled buttons (`opacity-25`), guaranteeing 100% vertical alignment across all rows without horizontal shifts.
- 🛒 **Purchase Confirmation Modal Redesign**:
  - Widened modal dialog to 850px for spacious, clean horizontal layout.
  - Replaced supplier quick-chips with a full-width "Notes" text field.
  - Removed redundant helper captions under Currency, Quantity, Unit Price, and Order Sum for a clean aesthetic.
  - Positioned the "Add purchased quantity to catalog inventory stock" checkbox directly next to the "Delivered" radio button, and added the delivery hint inline when "Awaiting Delivery" with matching typography.
  - Temporarily hid storage box selection awaiting upcoming redesign.
- ❌ **Awaiting Delivery Order Cancellation**:
  - Cancel orders in "Waiting for delivery" status with 1-click option to restore part shortages back into the Shopping List, custom cancellation notes, and filtered metrics in the Purchases Report.
- 🌐 **Multi-Language Release Notes & Translation Fixes**:
  - Fixed missing date translation in Component Details "Purchases & Pricing" tab (`common.date`).
  - Modularized release notes into dedicated language modules (`en.js` and `uk.js`) with custom category icons and language toggle selector.
  - 100% key parity between English and Ukrainian localizations.

---

## Version 0.2.7 (September 2026) - BOM Component Analogs & Substitutions

### Summary
Version 0.2.7 introduces flexible Bill of Materials (BOM) component substitutions and analogs. Hardware engineers can now assign drop-in or functional equivalents per project BOM item, view in-stock analog coverage during shortages, swap primary parts with one click, and seamlessly allocate substitute stock during Production runs.

### What's New
- 🔄 **BOM Component Analogs (`t_bom_substitutes`)**: Add one or more alternative parts to any BOM item with custom engineering notes explaining circuit-specific compatibility (e.g. SN74LS04 replaced with SN74HC04).
- 📋 **Interactive Analogs Management Modal**: Accessible directly from the BOM table using the new swap action button or analog indicator chip. Add, view, edit notes, and remove analogs with instant stock visibility.
- 🔀 **One-Click Primary Component Swap**: Easily promote an analog to become the primary BOM component while moving the old primary component into the analogs list, preserving all designators and quantities.
- ⚠️ **Smart Shortage Indicators**: BOM table badges highlight when an item has an in-stock analog available, immediately signaling alternative assembly options before purchasing.
- 🏭 **Production Run Substitute Allocation**: In the "Produce Project" workflow, any item experiencing a shortage can be built using an available analog. Inventory is accurately deducted from the chosen substitute and tracked in production history.
- 🗄️ **Dual-Database Parity & Cascade Deletions**: Schema migrations and lifecycle cascade deletions are implemented for both MySQL and SQLite database backends.

---

## Version 0.2.6 (September 2026) - Bug Fixes & Refinements

### Summary
Version 0.2.6 addresses component catalog display behavior and ensures short descriptions are consistently prioritized in table lists.

### What's New & Bug Fixes
- **Component Catalog Description Column**: In the Components list (`/components`), the Description column now consistently renders the component's short description (`shortDescription`) instead of defaulting to lengthy technical specifications, with the full description still accessible via hover tooltip and the Component Details modal.
- **Component Catalog Filters (Project & Stock)**: Fixed template variable mismatches (`selectedProjectId` → `selectedProject`, `projectsList` → `projects`, and `stockFilter` → `stockStatus`, `stockFilterOptions` → `stockStatusOptions`) that previously caused the Project and Stock dropdowns to show "No data available". Added clearable controls and full localization.

---

## Version 0.2.5 (September 2026) - Internationalization

### Summary
Version 0.2.5 introduces complete multi-language interface capabilities powered by JSON localization files, adding a comprehensive Ukrainian translation alongside English, synchronized with Vuetify 3 internal components and persistent across sessions.

### What's New
- **Multi-Language Interface with JSON Dictionaries**: Standardized localization dictionaries in structured JSON format (`client/src/locales/en.json` and `client/src/locales/uk.json`), providing a modular architecture that makes contributing new language translations simple and clean.
- **Full Ukrainian Translation**: Authentic, high-quality Ukrainian localization tailored for electronics engineering, hardware Bill of Materials (BOM), component taxonomies, warehouse stock, procurement, and reports.
- **Vuetify 3 Locale Synchronization**: Connected `vue-i18n` with Vuetify 3's locale adapter (`createVueI18nAdapter`) to ensure all native Vuetify components (data table pagination, search, dialogs, form validation messages) instantly match the active language.
- **Interactive Language Switcher**: Fast 1-click language toggling in the top App Bar (🇬🇧 EN / 🇺🇦 UA) as well as a dedicated Regional & Language configuration panel in Settings (`/settings`), automatically persisted in `localStorage`.

---

## Version 0.2.4 (September 2026) - Pre-Production

### Summary
Version 0.2.4 introduces dual-database engine support (MySQL & SQLite) for fully autonomous self-hosted deployments, a dedicated Settings view with live database and media diagnostics, and prepared containerization artifacts for publication.

### What's New
- **Autonomous Self-Hosted Deployment with SQLite 3**: Run BOM Manager with zero external database dependencies. When deployed with SQLite (default for self-hosting), the application automatically initializes its complete database schema, enables high-concurrency Write-Ahead Logging (WAL), and seeds default electronic taxonomies.
- **Dual Database Architecture (MySQL & SQLite)**: Switch seamlessly between embedded SQLite and external MySQL / MariaDB via the `DB_TYPE` environment variable (`sqlite` or `mysql`). Existing installations with `DB_HOST` configured retain their MySQL database connection with zero breaking changes.
- **Dedicated Settings View (`/settings`)**: Accessible directly from the main sidebar navigation menu. Features:
  - Active Database Engine status and details (file path/size for SQLite, host/port/database for MySQL).
  - Real-time catalog entity counters (components, projects, BOM records, orders, storage locations).
  - Interactive "Switch Database Engine" guide with copyable `.env` and `docker-compose.yml` configurations.
  - Media & Asset storage path configuration (`t_config`) with physical disk folder existence checks.
  - Live database ping latency diagnostics.
  - System specifications and runtime metrics.
- **1-Command Autonomous Docker Compose**: Single-container setup running out of the box with `docker compose up -d`, persisting SQLite database in `./data/` and media assets in `./media/`.
- **Cross-Database SQL Standard Compliancy**: Refactored queries to pure ANSI SQL standards across all route endpoints, polyfilled scalar compatibility functions (`NOW()`, `GREATEST()`, `LEAST()`, `CONCAT()`), and eliminated engine-specific dialect locks.

---

## Version 0.2.3 (September 2026)

### Summary
Version 0.2.3 delivers complete hardware project deletion with dependency safeguards, streamlines new project onboarding with direct routing to the main window, and adds rapid BOM population shortcuts.

### What's New
- **Clone & Map Existing Components During iBOM Import**: When mapping imported iBOM rows to catalog parts, users can now search and select any existing component to clone as a template. The component creation modal opens pre-filled with the template's category, package, storage location, datasheet, and specifications alongside the BOM row's values and designators. Upon saving/updating, the newly created component is immediately mapped to the BOM row (and automatically suggested to matching rows). Accessible directly from each mapping row via the clone button (`mdi-content-copy`) or within the component picker table and footer ("Clone & Map").
- **Project Deletion with Dependency Safeguards**: Easily delete hardware projects directly from project cards, the BOM modal, the dedicated project page, or the project edit modal. A detailed confirmation dialog lists constituent BOM items and attached files, and atomically cascades removals across BOM and attachments without touching global catalog components.
- **Immediate Navigation to New Projects**: Creating a new hardware project now instantly routes the user to its dedicated main project detail window (`/projects/:id`) instead of staying on the projects gallery grid.
- **BOM Empty State Quick Actions**: New projects without components now display an enhanced empty state with prominent "Add Component" and "Import iBOM" action buttons to rapidly start building the Bill of Materials.
- **Real-Time Shopping List Navigation Counter**: Added live badge updates to the left navigation drawer "Shopping list" menu item that immediately update when components are added or removed without requiring a full page refresh.
- **BOM Table Action Button Alignment & Cleanup**: Action column buttons in the Bill of Materials table are now strictly aligned in fixed horizontal slots so action buttons line up predictably across all rows, and removed the redundant inline info button.

---

## Version 0.2.2 (September 2026)

### Summary
Version 0.2.2 delivers catalog management for packages and categories, rapid in-place creation during component cataloging, safe component deletion with project Bill of Materials dependencies warnings, and responsive layout improvements to the Projects gallery.

### What's New
- **Package & Footprint Management (CRUD)**: Dedicated management dialog to create, edit, inspect component usage counts, and delete footprints with mount technology filters (ALL / SMD / THT) and drawing links.
- **Package Footprint Alignment & Direct Drawing Upload**: Aligned Pin/Pad Count input and Mount Technology toggle to matching 48px baseline heights, and added direct image file upload (`media/packages/`) with live thumbnail previews.
- **Category Taxonomy Management (CRUD)**: Full interface to create, rename, and safely delete categories with automated in-use component safeguards.
- **In-Place Creation from "Add Component" Modal**: Added 1-click `+` quick-creation buttons inside the Category and Package fields of the component form, automatically refreshing and selecting the new item immediately.
- **Safe Component Deletion & Project Usage Warnings**: Added component deletion from both the catalog table and component details popup. If a component is used in any project's Bill of Materials, a detailed warning lists all affected projects, required quantities, and reference designators before confirmation.
- **3-Column Project Grid**: Reorganized the hardware projects gallery from 4 columns to 3 columns on desktop displays, providing wider card footprints and better breathing room.
- **Clickable Component Photos & Reusable Full-Size Lightbox**: Component photos in the details dialog are now clickable to view in high resolution with aspect-ratio fitting and "Open Original" action. Reused this unified lightbox across project covers, BOM component thumbnails, shopping list items, and package drawings.
- **Component Editing across Catalog and Details Views**: Full support for editing existing components. Easily update component name, marking, category, package footprint, stock quantity, minimum threshold, storage location, datasheet, and photo. Pre-fills all existing specifications and syncs warehouse storage allocations atomically. Accessible via the table row action icon (`mdi-pencil-outline`) in the components catalog and via the "Edit" action button in the Component Details modal.
- **Component Cloning**: Quickly spawn the "Add New Component" modal pre-filled with all values and specifications from an existing component. Available via the "Clone Component" button inside the Edit Component modal (in header and footer actions), as a dedicated action icon (`mdi-content-copy`) in the catalog table rows, and in the Component Details modal footer. Pre-populates all parameters with an automatic copy name suggestion and dedicated helper banner.
- **Standardized Left-Aligned "Actions" Headers**: Aligned the "Actions" column header and buttons to the left across all data tables (Components Catalog, Project BOM, Projects View BOM modal, Procurement Shopping List, Production Reports, Project File Attachments, and Component Details BOM usage) for unified layout consistency.
- **Streamlined Top App Bar**: Removed the redundant "Upload Media" button from the top application bar, decluttering the header navigation while relying on context-specific inline file uploaders.
- **Clean Quantity Steppers**: Suppressed native browser up/down number spin buttons in the Procurement Shopping List's "Quantity to Buy" stepper (and modal steppers), leaving only the clean `+`, `-`, and numeric value inputs.
- **Enhanced Project Card Chips**: Increased chip font size, padding, and icon scales across all project cards (BOM parts, total pcs, estimated cost, absent shortages, attached files, and iBOM indicators) for improved legibility and clarity.

---

## Version 0.2.1 (September 2026)

### Summary
Version 0.2.1 introduces the comprehensive "Produce" manufacturing workflow and dedicated Reports dashboard. Users can produce projects in custom quantities with automatic inventory stock deductions, view detailed production history logs, and cancel production runs with 1-click inventory restoration back to warehouse storage.

### What's New
- **Project Production Workflow**: Select any project from cards, the BOM modal, or dedicated project page, and specify how many units to produce.
- **Automated Stock Deduction**: Automatically decreases component stock in your catalog based on the project's Bill of Materials in a safe, atomic database transaction.
- **Real-Time Deduction Preview**: Live calculation table displaying required unit counts, batch requirements, current stock, and remaining quantities after production.
- **Shortage Detection & Instant Shopping List**: Detects stock shortages before production, highlights missing parts, and provides a 1-click action to add all missing quantities to your procurement shopping list.
- **Flexible Production Policies**: Option to proceed with production even when stock is currently insufficient for physical assembly logging.
- **Production History & Reports**: Dedicated Reports screen accessible from the left navigation drawer with KPI metric cards, searchable manufacturing logs, and filtering by project and status.
- **1-Click Production Cancellation & Stock Restoration**: Cancel any previous production run to automatically restore the exact deducted component quantities back to storage inventory.
- **Financial Insights & Purchase History**: Inspect historical purchase orders from `t_orders`, latest purchase prices, weighted average unit costs, and supplier links directly in component details.
- **Project BOM Cost Calculation**: Real-time calculation of project build costs based on latest purchase prices, showing per-item unit price and total cost columns in the Bill of Materials.
- **Production Batch Cost Estimation**: Live financial calculation of total material costs for any selected batch size in the production workflow.
- **Shopping List Purchase Confirmation & Order Logging**: Confirm purchases directly from the procurement shopping list with live order calculation, logging new records into `t_orders`, updating catalog inventory stock, and automatically clearing purchased items.
- **Redesigned Shopping List**: Fully compliant with component details pop-ups, clickable package specifications, photo lightbox previews, filter search toolbar, KPI procurement metrics, vertically aligned quantity steppers, and chipless color-coded stock typography.
- **Minimal Acceptable Quantity (Min Qty)**: Configurable threshold (0 by default, fully user-editable inline in the table, in the component details dialog, or during component creation) to track critical stock safety margins.
- **Inline Stock Quantity Editing**: Directly edit on-hand inventory quantities in the catalog table or details dialog with real-time persistence, automatic shortage/low-stock row updates, and color-coded text.
- **Stock Status Filtering**: Quick filter in the components list to show Absent (0), Near to End (low stock), Absent or ≤ Min Qty, or In Stock components.
- **Component Details Tabbed Navigation & Project Usage**: Tabbed modal view (*Overview & Specs*, *Used in Projects*, and *Purchases & Pricing*) showing full BOM project usage, required batch quantities, reference designators, and 1-click project navigation without cluttering the screen.
- **Streamlined Table Actions & Inline PDF Link**: Relocated the datasheet PDF icon directly beside the component marking in the Part Name column and removed redundant (i) info buttons from Actions for a cleaner, higher-density view.
- **Component Details Direct Purchase Action**: Added a prominent "Buy" button on the *Purchases & Pricing* tab and in the modal footer right beside "Add to Shopping List" that re-uses the full purchase confirmation dialog to log orders in `t_orders`, update catalog inventory, and instantly refresh pricing insights.
- **Unified 1-Click Purchase Action**: Standardized the dedicated "Buy Component" icon button (`mdi-cash-check`, primary color) directly in the table actions across both the **Components Catalog** and the **Shopping List**, maintaining visual consistency and compact row heights.
- **Bi-Directional Order Pricing Calculation**: In the purchase confirmation modal, users can define either **Unit Price** or total **Order Sum**. Entering an order sum automatically re-calculates the per-unit price (`orderSum / qty`), and changing quantities preserves the user's input focus with real-time recalculations.
- **Kit Order Memory & Clear Action**: Rapidly catalog sample books and multi-value kits (e.g. capacitor/resistor kits) with automatic order value persistence. Opening subsequent component purchases preserves previous order quantities, lot pricing, store notes, URLs, and warehouse storage locations, with 1-click **Clear** actions to reset remembered values anytime.

---

## Version 0.2.0 (September 2026)

### Summary
Version 0.2.0 adds project file attachments, KiCAD Interactive BOM viewing, smart BOM importing with automatic part matching, and component details pop-ups throughout the workflow.

### What's New
- **Project File Attachments**: Attach and download files (CAD schematics, firmware binaries, Gerber archives, datasheets, and KiCAD files) directly inside any project.
- **KiCAD Interactive BOM Viewer**: Open and explore interactive PCB layouts directly in your browser with 1-click launch from project attachments.
- **Smart BOM Importer**: Import parts from KiCAD iBOM files with automatic component matching against your catalog, consolidated quantities, and sorted reference designators.
- **In-Place Component Creation**: Quickly catalog missing components during BOM import with pre-filled category, package, marking, and descriptions.
- **Component Details Pop-up**: Click any component name in the "Add Component to BOM" dialog or catalog to view stock, warehouse box locations, photos, and datasheets.

---

## Version 0.1.3 (September 2026)

### Summary
Version 0.1.3 introduces local media storage and uploading, project creation and editing, part shortage tracking in the gallery, and photo lightbox previews.

### What's New
- **Built-In Media Storage**: Component photos, package drawings, and datasheets are now stored and served directly by the application.
- **Easy Media Uploads**: Upload component photos, datasheets, and drawings with live previews from the top bar or directly inside edit dialogs.
- **Project Management**: Create and edit hardware projects directly from the gallery with real-time photo previews.
- **Part Shortage Indicators**: Project cards highlight missing components with clear shortage badges so you know what needs ordering.
- **Photo Lightbox Preview**: Click any project photo or component thumbnail to view it in full resolution scaled to your screen.
