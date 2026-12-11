export const releasesEn = [
  {
    version: '0.4.4',
    date: '2026-12-11',
    isCurrent: true,
    summary: 'Version 0.4.4 adds safe bulk component deletion in the Components catalog with project BOM usage alerts and one-click unselection of used components.',
    features: [
      {
        icon: 'mdi-delete-sweep-outline',
        color: 'error',
        title: 'Bulk Component Deletion with Project Usage Alert',
        description: 'Added a Bulk Delete action to the Components catalog selection menu. Before deleting, it checks all selected components for project BOM dependencies, displays a warning alert and a detailed list of used components with their affected projects, required quantities, and designators, and provides a one-click "Unselect Used" button to exclude used components from the selection.'
      }
    ]
  },
  {
    version: '0.4.3',
    date: '2026-12-06',
    isCurrent: false,
    summary: 'Version 0.4.3 adds a printable BOM assembly checklist, an inline PDF preview and viewer, an interactive Gerber ZIP viewer, and a 3D STL model & ZIP archive preview for project file attachments.',
    features: [
      {
        icon: 'mdi-printer-outline',
        color: 'teal',
        title: 'Printable BOM Assembly Checklist',
        description: 'Added a Print action to the Project BOM toolbar (on both the Project Detail page and the BOM modal) that renders a clean, print-ready assembly checklist with checkboxes, part numbers, markings, packages, quantities, reference designators, shortage/analog notes, and an assembly sign-off footer.'
      },
      {
        icon: 'mdi-file-pdf-box',
        color: 'primary',
        title: 'Inline PDF Preview & Viewer',
        description: 'Added a "View PDF" action button and clickable filename preview for PDF attachments in Project Files, opening an embedded PDF viewer inside the lightbox modal with Open Original and Close controls.'
      },
      {
        icon: 'mdi-developer-board',
        color: 'indigo',
        title: 'Interactive Gerber ZIP Viewer',
        description: 'Added a "View Gerber" modal for attached Gerber/Excellon ZIP archives with Top, Bottom, Side-by-Side, and individual Layers views, soldermask color presets, and zoom, pan, and rotation controls.'
      },
      {
        icon: 'mdi-cube-outline',
        color: 'deep-orange-darken-1',
        title: '3D STL Model & ZIP Archive Preview',
        description: 'Added a "3D Model (STL)" attachment category with automatic detection for .stl files and multi-part .zip STL archives, pre-upload 3D preview, and an interactive 3D viewer featuring camera presets, filament colors, Solid/Wireframe/X-Ray modes, build-plate grid, bounding box, orientation controls, dimensions/volume/triangle stats, per-part inspection and download, and a combined "View All" assembly mode.'
      }
    ]
  },
  {
    version: '0.4.2',
    date: '2026-12-05',
    isCurrent: false,
    summary: 'Version 0.4.2 simplifies component label printing by removing the redundant printer profile selector and adding support for creating custom label sizes.',
    features: [
      {
        icon: 'mdi-aspect-ratio',
        color: 'primary',
        title: 'Custom Label Sizes',
        description: 'Added the ability to create and delete custom label sizes (width and height in mm, with an optional custom name) directly inside the Print Component Labels dialog, persisted in localStorage.'
      },
      {
        icon: 'mdi-printer-outline',
        color: 'teal',
        title: 'Simplified Native Driver Printing',
        description: 'Removed the redundant Printer Profile dropdown and hardcoded printer-specific DPI/name references so label printing works directly with any native OS printer driver.'
      }
    ]
  },
  {
    version: '0.4.1',
    date: '2026-11-30',
    isCurrent: false,
    summary: 'Version 0.4.1 fixes issues when opening and editing category-specific custom parameters and package associations in the Categories Dictionary.',
    features: [
      {
        icon: 'mdi-package-variant-closed-check',
        color: 'primary',
        title: 'Category Package Loading Fix',
        description: 'Added the missing category packages endpoint so opening a category editor loads associated packages and custom fields cleanly without 404 errors.'
      },
      {
        icon: 'mdi-tune-variant',
        color: 'teal',
        title: 'Custom Parameter Options Editing Fix',
        description: 'Normalized select-type custom field options between array and comma-separated string formats when opening and saving in the field editor, preventing save errors.'
      }
    ]
  },
  {
    version: '0.4.0',
    date: '2026-11-29',
    isCurrent: false,
    summary: 'Version 0.4.0 introduces thermal label printing for electronic components targeting Zebra QLn220 (24×14 mm), complete with a live preview, batch print queue, and a visual cell-based template editor.',
    features: [
      {
        icon: 'mdi-printer-pos-outline',
        color: 'primary',
        title: 'Thermal Label Printing (Zebra QLn220, 24×14 mm)',
        description: 'Added browser-based thermal label printing for components using an isolated print stylesheet calibrated for 24×14 mm labels at 203 DPI on Zebra QLn220 printers.'
      },
      {
        icon: 'mdi-view-dashboard-edit-outline',
        color: 'teal',
        title: 'Visual Template & Cell Layout Editor',
        description: 'Customize text-only label templates across 4 cell layouts: 1×1, 2×1, 1+2 (wide top cell + 2 half-wide bottom cells), and 2×2. Click any cell to assign component fields (Part Name, Package, Marking, Description, Category, Vendor, Mount Type, Pins, Specifications, Stock, ID, or Custom Text) and configure font size, bold, monospace, alignment, dividers, and outer border.'
      },
      {
        icon: 'mdi-content-save-cog-outline',
        color: 'indigo',
        title: 'Saved Templates & Live Preview',
        description: 'Includes 4 built-in default templates with support for saving changes, creating custom templates, deleting custom templates, restoring defaults, and previewing scaled labels in real time before printing.'
      },
      {
        icon: 'mdi-printer-outline',
        color: 'amber-darken-3',
        title: 'Single & Batch Component Printing',
        description: 'Print labels directly from the Components table, Gallery cards, bulk selection bar, or Component Details modal, with a print queue for toggling individual items and setting copy counts.'
      }
    ]
  },
  {
    version: '0.3.9',
    date: '2026-11-29',
    isCurrent: false,
    summary: 'Version 0.3.9 introduces Vendors & Manufacturers tracking and Component Compatibility Groups across both MySQL and SQLite, allowing you to manage identical compatible parts from different vendors with independent stock, datasheets, and order histories.',
    features: [
      {
        icon: 'mdi-factory',
        color: 'amber-darken-3',
        title: 'Vendors & Manufacturers Dictionary',
        description: 'Added a dedicated Vendors dictionary (/dictionaries/vendors) to manage component manufacturers (e.g., Nichicon, Rubycon, Yageo, Texas Instruments) with website links, notes, and component counts.'
      },
      {
        icon: 'mdi-swap-horizontal-circle-outline',
        color: 'primary',
        title: 'Component Compatibility Groups',
        description: 'Link functionally identical components from different vendors via Compatibility Groups. Compatible variants are surfaced automatically in the Components catalog, Component Details modal, and Project BOM responses.'
      },
      {
        icon: 'mdi-content-copy',
        color: 'teal',
        title: 'Quick Vendor & Group Assignment',
        description: 'Assign or quick-create Vendors and Compatibility Groups directly inside the Create/Edit Component dialog. Cloning a component preserves its compatibility group so adding another vendor variant takes seconds.'
      },
      {
        icon: 'mdi-database-sync-outline',
        color: 'indigo',
        title: 'Dual MySQL & SQLite Schema Support',
        description: 'Automatic schema creation and migration for i_vendors, i_component_groups, and i_components (vendor_id, group_id) across both MySQL and SQLite backends.'
      },
      {
        icon: 'mdi-file-delimited-outline',
        color: 'slate-700',
        title: 'CSV Component Import Column Mapping Fix',
        description: 'Fixed an issue in CSV component import where shortDescription values were also placed into the description field when shortDescription appeared before description (as in the CSV template). Header matching now prioritizes exact matches and prevents reusing already-matched columns.'
      }
    ]
  },
  {
    version: '0.3.8',
    date: '2026-11-15',
    isCurrent: false,
    summary: 'Version 0.3.8 introduces a Gallery view mode and 1-click quick-filtering for Category and Package chips in the Components catalog, package footprint preview modals with vertically aligned preview icons, fixes package footprint drawing uploads in the Packages dictionary modal window, and improves quick-pickup options from saved supplier links and previous orders in the purchase confirmation dialog.',
    features: [
      {
        icon: 'mdi-view-grid-outline',
        color: 'primary',
        title: 'Components Gallery View Mode',
        description: 'Toggle between Table View and Gallery Mode in the Components catalog. Gallery cards display component photos with hover zoom & lightbox, stock status and shortage badges, marking and datasheet links, specifications chips, inline stock editing, and full component actions.'
      },
      {
        icon: 'mdi-filter-outline',
        color: 'teal',
        title: 'Clickable Category & Package Quick Filters',
        description: 'Category and Package chips in the Components table and gallery cards are now interactive. Clicking any chip immediately filters the catalog by that category or package, with filter clearing easily managed in the header toolbar.'
      },
      {
        icon: 'mdi-eye-outline',
        color: 'indigo',
        title: 'Package Footprint Preview Modal',
        description: 'Added a dedicated footprint preview icon positioned right before the package chip. Vertically aligns down table rows and provides instant access to package details, technical drawings, pinout layouts, and mount technology.'
      },
      {
        icon: 'mdi-package-variant-closed',
        color: 'slate-700',
        title: 'Package Footprint Drawing Upload Fix',
        description: 'Resolved an issue where uploading footprint drawings or photos in the New / Edit Package modal failed with "Unexpected file field". Corrected parameter order and made the media upload API client resilient against transposed parameters.'
      },
      {
        icon: 'mdi-lightning-bolt-outline',
        color: 'amber-darken-3',
        title: 'Enhanced Purchase Quick-Pickup',
        description: 'Refined the purchase confirmation dialog with quick-pickup chips and table entries for saved supplier links ("Where to Buy") and purchase history, allowing fast 1-click prefilling of supplier names, prices, currencies, and product URLs.'
      }
    ]
  },
  {
    version: '0.3.7',
    date: '2026-11-03',
    isCurrent: false,
    summary: 'Version 0.3.7 introduces Component Supplier Links ("Where to Buy") for saving store URLs, unit prices, currencies, and notes per component without requiring a purchase order, adds 1-click order pre-filling from saved supplier links, and improves the Component Details modal layout to prevent action button clipping.',
    features: [
      {
        icon: 'mdi-store-outline',
        color: 'primary',
        title: 'Component Supplier Links ("Where to Buy")',
        description: 'Save multiple supplier purchase links (Supplier Name, Unit Price, Currency, Product URL, and Comment/Notes) directly in the Purchases & Pricing tab of any component, even before recording an order. Stored in the new t_component_links table across MySQL and SQLite.'
      },
      {
        icon: 'mdi-cash-plus',
        color: 'teal',
        title: 'Quick Pickup in Purchase Dialog (Where to Buy & Past Orders)',
        description: 'The "Confirm Purchase & Create Order" dialog now automatically displays interactive quick-pickup chips for any saved "Where to Buy" supplier links and previous purchases of that component, pre-filling unit price, currency, product URL, and notes in 1 click.'
      },
      {
        icon: 'mdi-file-pdf-box',
        color: 'indigo',
        title: 'Component Details Modal & Datasheet Button Layout Fix',
        description: 'Expanded the Component Details modal width and restructured footer action button groups with responsive wrapping so the Open Datasheet button and action controls never clip across English and Ukrainian locales.'
      }
    ]
  },
  {
    version: '0.3.6',
    date: '2026-11-02',
    isCurrent: false,
    summary: 'Version 0.3.6 introduces complete Component & Package ZIP Export/Import workflows with smart catalog matching, a 3-step interactive component and footprint mapping wizard, full media bundling (photos, datasheets, package drawings), and clickable component photo previews across the Components table.',
    features: [
      {
        icon: 'mdi-export',
        color: 'primary',
        title: 'Component Export to Portable ZIP Archive',
        description: 'Export selected components from the bulk actions bar or individual components from the Component Details modal into a portable ZIP archive containing manifest.json, custom category specifications (t_component_field_values), warehouse stock distributions, component photos, PDF datasheets, and package drawings.'
      },
      {
        icon: 'mdi-database-import-outline',
        color: 'teal',
        title: '3-Step Smart Component & Package Import Wizard',
        description: 'Import component archives (.zip or .json) via a guided 3-step workflow: (1) Upload archive, (2) Pick & map components with smart matching against existing catalog entries by part name, footprint, or marking code, and (3) Match or create packages used by the selected components.'
      },
      {
        icon: 'mdi-link-variant',
        color: 'indigo',
        title: 'Interactive Existing Component & Footprint Mapping',
        description: 'Automatically detects "Exact match", "Suggested match", and "New component" statuses. Easily map imported entries to any existing database component or package via searchable autocomplete selectors, or create them as new catalog records with optional stock quantity import.'
      },
      {
        icon: 'mdi-image-search-outline',
        color: 'amber-darken-3',
        title: 'Clickable Component Photo Previews & Archive Lightbox',
        description: 'Component thumbnails in the Components table (/components) and inside the Import Wizard are now interactive with hover zoom effects, opening full-resolution previews in the Media Lightbox dialog.'
      }
    ]
  },
  {
    version: '0.3.5',
    date: '2026-11-02',
    isCurrent: false,
    summary: 'Version 0.3.5 introduces complete Package & Footprint Export/Import workflows with technical drawing image bundling, adds an interactive Gallery Mode with full-size lightbox previews, enables sortable table columns across the Packages dictionary, and resolves media URL pathing.',
    features: [
      {
        icon: 'mdi-package-down',
        color: 'primary',
        title: 'Packages Export to ZIP Archive',
        description: 'Export package footprints into portable ZIP archives containing manifest.json metadata and bundled technical drawing image files from media/packages/. Supports exporting either all footprints or a customized checkbox selection.'
      },
      {
        icon: 'mdi-database-import-outline',
        color: 'teal',
        title: 'Intelligent Package Import & Name Mapping',
        description: 'Import package archive files (.zip or .json) with an interactive preview modal. Automatically matches footprints against existing database entries by name with "Exact match" and "New footprint" detection, inline target remapping, and batch "Map Exact" / "Create All New" actions.'
      },
      {
        icon: 'mdi-view-grid-outline',
        color: 'indigo',
        title: 'Gallery Mode for Package Drawings',
        description: 'Added interactive Table / Gallery view switching in the Packages Dictionary (/dictionaries/packages). Gallery cards showcase large 280px drawing previews, footprint metadata, mount technology, pin counts, and hover zoom lightbox overlays.'
      },
      {
        icon: 'mdi-sort-alphabetical-ascending',
        color: 'blue-grey-darken-1',
        title: 'Interactive Sortable Table Columns',
        description: 'All data columns in the Packages dictionary (ID, Footprint Name, Mount Type, Pin Count, Drawing File, and Component Usage) are now fully interactive with ascending/descending natural alphanumeric sorting.'
      },
      {
        icon: 'mdi-image-check-outline',
        color: 'amber-darken-3',
        title: 'Drawing Filename Display & Lightbox Previews',
        description: 'Replaced bulky table image thumbnails with clean, clickable monospace drawing filenames that open the full-size media lightbox dialog, and normalized package media path resolution across client and server.'
      }
    ]
  },
  {
    version: '0.3.4',
    date: '2026-09-27',
    isCurrent: false,
    summary: 'Version 0.3.4 introduces complete Hardware Project Export & Import capabilities for sharing projects between users and environments, interactive component mapping, automated bundling of photos, datasheets, and drawings, and full localization for iBOM workflows.',
    features: [
      {
        icon: 'mdi-package-down',
        color: 'primary',
        title: 'Project Export to ZIP Archive',
        description: 'Export complete electronic hardware projects into portable ZIP packages containing project metadata, tags, full BOM requirements, custom technical specifications (t_component_field_values), project cover photo, attachments (t_project_files), component photos, datasheets, and package footprint drawings.'
      },
      {
        icon: 'mdi-database-import-outline',
        color: 'teal',
        title: 'Intelligent Project Import & Component Mapping',
        description: 'Import project export packages (.zip or .json) with an interactive preview workflow. Automatically matches BOM components against the local catalog by part name, footprint, or marking code with instant Exact/Suggested badges, and lets you re-use the Component Picker and Create/Clone dialogs on the fly.'
      },
      {
        icon: 'mdi-paperclip',
        color: 'indigo',
        title: 'Complete Media Asset Packaging & Extraction',
        description: 'Bundles all related component photos, datasheet PDFs, and package drawings into the export package, automatically extracting them into local media storage upon import for newly created or matched items.'
      },
      {
        icon: 'mdi-translate',
        color: 'blue-grey-darken-1',
        title: 'KiCAD Interactive HTML BOM (iBOM) Localization',
        description: 'Full bilingual localization (English & Ukrainian) for the KiCAD iBOM import dialog, streamlined table columns, and polished compact dialog sizing across import modals.'
      },
      {
        icon: 'mdi-swap-horizontal-bold',
        color: 'amber-darken-3',
        title: 'Category Change Specification Mapping',
        description: 'Automatic mapping and data preservation of custom field values when changing component categories individually or in bulk, with safety warnings for unmapped discarded fields.'
      }
    ]
  },
  {
    version: '0.3.3',
    date: '2026-09-27',
    isCurrent: false,
    summary: 'Version 0.3.3 introduces Category Groups (Supercategories) for organizing component taxonomy, adds dedicated support for Mechanical & Non-Electrical parts (MECH mounting type with nullable pin counts), and delivers UI and workflow enhancements across dictionaries and component creation.',
    features: [
      {
        icon: 'mdi-folder-table-outline',
        color: 'primary',
        title: 'Category Groups & Supercategories Taxonomy',
        description: 'Organize component categories into top-level groups (e.g. Electronic, Mechanical, Fasteners, Optics, Cables). Includes a full dictionary management view (/dictionaries/groups) with CRUD, sort ordering, and safe deletion with category reassignment.'
      },
      {
        icon: 'mdi-wrench-outline',
        color: 'blue-grey-darken-1',
        title: 'Mechanical & Non-Electrical Components Support',
        description: 'Added "MECH" mounting technology alongside SMD and THT for non-electrical parts (screws, nuts, springs, plastic cases, enclosures, standoffs). Packages support nullable pin counts and omit pin badges when not applicable.'
      },
      {
        icon: 'mdi-shape-outline',
        color: 'indigo',
        title: 'Category Group Assignment & Quick Filtering',
        description: 'Assign categories to groups directly in the Categories Dictionary, filter categories by group in toolbars, and view group classification chips across dictionary views.'
      },
      {
        icon: 'mdi-form-select',
        color: 'teal',
        title: 'Component Form Memory & Workflow Optimizations',
        description: 'When "Add another component after saving" is enabled, all form fields (including Category, Package, Name, Storage, and Custom Specifications) are automatically preserved for rapid batch entry of component kits.'
      },
      {
        icon: 'mdi-table-headers-eye',
        color: 'amber-darken-3',
        title: 'Dictionaries Table & Layout Refinements',
        description: 'Expanded Actions column in Categories Dictionary for optimal usability, improved mounting technology toggles and filters across all dialogs, and streamlined storage section display.'
      }
    ]
  },
  {
    version: '0.3.2',
    date: '2026-09-26',
    isCurrent: false,
    summary: 'Version 0.3.2 brings Category ↔ Package associations to prevent invalid footprint selections, introduces dynamic category-specific Custom Specification Fields (e.g. Capacitance, Voltage, Current Gain hFE), and adds advanced technical specification filtering across the catalog.',
    features: [
      {
        icon: 'mdi-package-variant-closed',
        color: 'primary',
        title: 'Category ↔ Package Associations & Footprint Validation',
        description: 'Configure allowed footprints and packages per category (e.g. Microcontrollers cannot be assigned 0603; Electrolytic Capacitors cannot be DIP-32). Component forms automatically filter packages with a convenient "Show all packages" override button.'
      },
      {
        icon: 'mdi-tune-vertical',
        color: 'teal',
        title: 'Category Technical Specifications & Parameter Re-use',
        description: 'Define custom typed specification fields per category (numeric values with units like µF, V, mA, Ω, hFE, text parameters, or dropdown options). Easily re-use parameters across categories (e.g. hFE, VCEO, IC for PNP & NPN transistors) using the "Copy from Category..." tool and standard electronic presets.'
      },
      {
        icon: 'mdi-filter-cog-outline',
        color: 'indigo',
        title: 'Advanced Technical Specification Filtering',
        description: 'Filter components by their dynamic technical specifications directly in the catalog toolbar (numeric min/max ranges, dropdown options, text matches) when browsing specific categories.'
      },
      {
        icon: 'mdi-chip',
        color: 'blue-darken-2',
        title: 'Component Specifications in Details & Catalog Views',
        description: 'Component specifications with units are clearly displayed in Component Details overview and as compact parameter badges in the main catalog table.'
      },
      {
        icon: 'mdi-table-edit',
        color: 'amber-darken-3',
        title: 'Bulk Component Editing & Multi-Selection',
        description: 'Select filtered components (one by one or all visible) and batch-update Category, Package/Footprint, Component Photo, Datasheet, and Category Specification Parameters with granular per-field update controls.'
      }
    ]
  },
  {
    version: '0.3.1',
    date: '2026-09-25',
    isCurrent: false,
    summary: 'Version 0.3.1 introduces Hardware Project Tagging, allowing flexible taxonomy, categorization (e.g., Commodore 64, Retro, SMD, KiCAD), multi-select tag filtering, autocomplete, and seamless project management.',
    features: [
      {
        icon: 'mdi-tag-multiple-outline',
        color: 'primary',
        title: 'Hardware Project Tags & Categorization',
        description: 'Assign custom and predefined tags to electronic hardware projects (e.g. "commodore 64", "retro", "smd"). Tags are normalized in dedicated relational tables (t_tags and t_project_tags) with automatic project counts and autocomplete.'
      },
      {
        icon: 'mdi-filter-variant',
        color: 'teal',
        title: 'Multi-Select Tag Filter & Instant Click-to-Filter',
        description: 'Filter projects effortlessly with a multi-select combobox in the projects toolbar. Clicking any tag chip on a project card toggles the tag filter immediately.'
      },
      {
        icon: 'mdi-card-text-outline',
        color: 'indigo',
        title: 'Project Tags in BOM Dialog & Project Details',
        description: 'Project tags are clearly displayed across all interfaces: Project Cards, Project BOM modal header, and the dedicated Project Details overview page.'
      },
      {
        icon: 'mdi-file-image-outline',
        color: 'blue-darken-2',
        title: 'Image Attachments Support (PNG, JPG, SVG)',
        description: 'Attach board photos, assembly diagrams, and vector schematics directly to project files with automatic type detection, interactive table thumbnails, upload preview, and full-screen lightbox viewing.'
      }
    ]
  },
  {
    version: '0.3.0',
    date: '2026-09-24',
    isCurrent: false,
    summary: 'Version 0.3.0 delivers multi-currency support with automated exchange rate recalculations, introduces the dynamic table action columns alignment and gap elimination rule, redesigns the Purchase Confirmation modal, and expands full Ukrainian localization.',
    features: [
      {
        icon: 'mdi-currency-usd',
        color: 'primary',
        title: 'Multi-Currency Orders & Real-Time Exchange Rates',
        description: 'Configure your primary operating currency (USD, EUR, UAH, PLN) and up to 3 additional secondary currencies in Settings. Choose order currencies with live conversion breakdown, dynamic currency symbols, and dedicated exchange rate tracking.'
      },
      {
        icon: 'mdi-calculator',
        color: 'teal',
        title: 'Nearest-Date Exchange Rate Matching & Order Recalculation',
        description: 'Orders are accurately recalculated to the base operating currency using the nearest historical exchange rate to the order date (ABS(DATEDIFF)), keeping BOM estimates, component metrics, and purchases reports financially accurate.'
      },
      {
        icon: 'mdi-view-column-outline',
        color: 'amber-darken-3',
        title: 'Action Columns Alignment & Dynamic Gap Elimination',
        description: 'When conditional actions (Cancel Order, Confirm Delivery, Add to Basket) are not relevant for any items in the visible table, columns collapse dynamically with 0 whitespace gap. When available in at least one row, inactive light-grey buttons preserve strict vertical alignment across all rows.'
      },
      {
        icon: 'mdi-window-maximize',
        color: 'indigo',
        title: 'Redesigned Purchase Confirmation Modal',
        description: 'Widened modal window to 850px, replaced supplier quick-chips with a full-width Notes input, streamlined clean pricing fields without caption clutter, and placed inventory stock checkbox inline with delivery status.'
      },
      {
        icon: 'mdi-cancel',
        color: 'error',
        title: 'Awaiting Order Cancellation Workflow',
        description: 'Cancel orders in "Waiting for delivery" status with 1-click option to restore part shortages back into the Shopping List, custom cancellation notes, and filtered metrics in the Purchases Report.'
      },
      {
        icon: 'mdi-translate',
        color: 'purple',
        title: 'Localization Parity & Purchases Date Translation',
        description: 'Fixed missing date column translation in Component Details "Purchases & Pricing" tab, synchronized 100% key parity between English and Ukrainian, and introduced multi-language Release Notes.'
      }
    ]
  },
  {
    version: '0.2.7',
    date: '2026-09-19',
    isCurrent: false,
    summary: 'Version 0.2.7 introduces flexible Bill of Materials (BOM) component substitutions and analogs, smart shortage indicators, one-click primary component swapping, and production run substitute allocation.',
    features: [
      {
        icon: 'mdi-swap-horizontal',
        color: 'primary',
        title: 'BOM Component Analogs & Substitutions',
        description: 'Assign functional or drop-in substitute parts to any project BOM item with engineering notes explaining compatibility contexts (e.g. SN74LS04 replaced with SN74HC04).'
      },
      {
        icon: 'mdi-card-text-outline',
        color: 'indigo',
        title: 'Interactive Analogs Management Modal',
        description: 'Manage analogs directly from the BOM table with live stock status indicators, note editing, and one-click removal.'
      },
      {
        icon: 'mdi-arrow-decision',
        color: 'teal',
        title: 'One-Click Primary Component Swap',
        description: 'Easily swap any analog component to become the primary BOM part while demoting the existing component into an analog, preserving all designators and quantities.'
      },
      {
        icon: 'mdi-alert-circle-outline',
        color: 'amber-darken-3',
        title: 'Smart Shortage Indicators',
        description: 'BOM table highlights items with an active shortage that have in-stock analogs available to fulfill the build.'
      },
      {
        icon: 'mdi-factory',
        color: 'success',
        title: 'Production Run Substitute Allocation',
        description: 'Produce assemblies even with missing primary components by selecting available analogs during the production run, accurately deducting stock and recording the substitute in production history.'
      }
    ]
  },
  {
    version: '0.2.6',
    date: '2026-09-19',
    isCurrent: false,
    summary: 'Version 0.2.6 brings bug fixes and UI refinements to the component catalog, ensuring short descriptions are consistently displayed across component lists.',
    features: [
      {
        icon: 'mdi-text-box-outline',
        color: 'primary',
        title: 'Component Catalog Description Display',
        description: 'The Description column in the Components list now always prioritizes displaying the short description for concise identification, while detailed specifications remain accessible in tooltips and the component details view.'
      },
      {
        icon: 'mdi-filter-cog-outline',
        color: 'amber-darken-3',
        title: 'Component Catalog Filters Fix',
        description: 'Resolved template variable binding issues for the Project autocomplete and Stock status dropdowns, restoring full filtering functionality with interactive icons, clearable controls, and multi-language support.'
      }
    ]
  },
  {
    version: '0.2.5',
    date: '2026-09-18',
    isCurrent: false,
    summary: 'Version 0.2.5 introduces complete multi-language interface capabilities powered by JSON localization files, adding a full Ukrainian translation alongside existing English with persistent user language preferences.',
    features: [
      {
        icon: 'mdi-translate',
        color: 'primary',
        title: 'Multi-Language Architecture with JSON Files',
        description: 'Standardized translation dictionaries in structured JSON format (locales/en.json and locales/uk.json), making adding new languages straightforward and maintainable.'
      },
      {
        icon: 'mdi-flag-outline',
        color: 'blue',
        title: 'Full Ukrainian Interface Translation',
        description: 'Comprehensive Ukrainian localization tailored for electronics engineering terminology, bill of materials management, component taxonomy, and production reporting.'
      },
      {
        icon: 'mdi-sync',
        color: 'teal',
        title: 'Synchronized Vuetify 3 Internationalization',
        description: 'Configured Vuetify 3 vue-i18n adapter to automatically sync internal Vuetify components (data table pagination, dialogs, form validation) with the active language.'
      },
      {
        icon: 'mdi-web',
        color: 'indigo',
        title: 'Interactive Language Switcher',
        description: 'Convenient 1-click language switcher in the top App Bar and dedicated Language settings section in SettingsView, saved to localStorage for seamless persistence.'
      }
    ]
  },
  {
    version: '0.2.4',
    date: '2026-09-18',
    isCurrent: false,
    summary: 'Version 0.2.4 introduces dual-database engine support (MySQL & SQLite) for fully autonomous self-hosted deployments, a dedicated Settings view with live database and media diagnostics, and prepared containerization artifacts for publication.',
    features: [
      {
        icon: 'mdi-database',
        color: 'primary',
        title: 'Autonomous Self-Hosted Deployment with SQLite 3',
        description: 'Deploy BOM Manager with zero external database dependencies. When run with SQLite, all tables are automatically initialized, WAL mode is configured for fast concurrent performance, and initial electronics taxonomies are seeded.'
      },
      {
        icon: 'mdi-database-sync',
        color: 'indigo',
        title: 'Dual Database Architecture (MySQL & SQLite)',
        description: 'Switch easily between embedded SQLite and external MySQL / MariaDB via the DB_TYPE environment variable. Existing installations retain full backward compatibility.'
      },
      {
        icon: 'mdi-cog-outline',
        color: 'slate-700',
        title: 'Dedicated Settings View (/settings)',
        description: 'New comprehensive settings screen with active database connection info, real-time catalog entity counters, deployment guides, media asset path configuration (t_config), and live database ping diagnostics.'
      },
      {
        icon: 'mdi-docker',
        color: 'blue-darken-2',
        title: '1-Command Autonomous Docker Compose',
        description: 'Streamlined Docker Compose deployment with persistent /app/data and /app/media volumes, running instantly with "docker compose up -d".'
      },
      {
        icon: 'mdi-code-braces',
        color: 'teal',
        title: 'Cross-Database ANSI SQL Compatibility',
        description: 'Unified database queries across all route endpoints to standard ANSI SQL with custom scalar functions (NOW, GREATEST, LEAST, CONCAT) for seamless operation on both engines.'
      }
    ]
  },
  {
    version: '0.2.3',
    date: '2026-09-18',
    isCurrent: false,
    summary: 'Version 0.2.3 delivers complete project deletion with dependency safeguards, streamlines new project onboarding with direct routing to the main window, and adds rapid BOM population shortcuts.',
    features: [
      {
        icon: 'mdi-content-copy',
        color: 'indigo',
        title: 'Clone & Map Existing Component during iBOM Import',
        description: 'During iBOM component mapping, search and clone any existing catalog component as a template. Edit any parameters, packages, or storages in-place and immediately map the newly created component to the BOM item.'
      },
      {
        icon: 'mdi-delete-alert-outline',
        color: 'error',
        title: 'Project Deletion with Dependency Safeguards',
        description: 'Delete hardware projects directly from project cards, the BOM modal, project detail page, or edit form with an atomic cascade across BOM items and attachment files.'
      },
      {
        icon: 'mdi-arrow-right-bold-circle-outline',
        color: 'primary',
        title: 'Immediate Navigation to New Projects',
        description: 'Creating a new hardware project now instantly opens its dedicated main detail page instead of remaining on the projects gallery grid.'
      },
      {
        icon: 'mdi-plus-circle-outline',
        color: 'success',
        title: 'BOM Empty State Quick Actions',
        description: 'New projects feature prominent "Add Component" and "Import iBOM" buttons in the Bill of Materials table empty state to rapidly start populating components.'
      },
      {
        icon: 'mdi-cart-outline',
        color: 'amber-darken-3',
        title: 'Real-Time Shopping List Navigation Counter',
        description: 'The left sidebar Shopping list menu badge automatically reflects component additions and removals in real-time without needing a manual refresh.'
      }
    ]
  },
  {
    version: '0.2.2',
    date: '2026-09-18',
    isCurrent: false,
    summary: 'Version 0.2.2 delivers catalog management for packages and categories, rapid in-place creation during component cataloging, safe component deletion with project Bill of Materials dependencies warnings, and responsive layout improvements to the Projects gallery.',
    features: [
      {
        icon: 'mdi-package-variant',
        color: 'primary',
        title: 'Packages & Footprints Management (CRUD)',
        description: 'Dedicated management modal to create, edit, inspect component usage counts, and delete footprints with mount technology filters (ALL / SMD / THT).'
      },
      {
        icon: 'mdi-shape-outline',
        color: 'indigo',
        title: 'Categories Management (CRUD)',
        description: 'Full interface to create, rename, and safely delete categories with automated in-use component safeguards.'
      },
      {
        icon: 'mdi-plus-box-outline',
        color: 'success',
        title: 'In-Place Creation in "Add Component" Modal',
        description: 'Added quick-create buttons inside the Category and Package fields of the component creation form, automatically refreshing and selecting the new item.'
      },
      {
        icon: 'mdi-shield-check-outline',
        color: 'teal',
        title: 'Safe Component Deletion & Project Warnings',
        description: 'Delete components with automatic dependency checks. Affected projects, required quantities, and reference designators are clearly listed before confirmation.'
      },
      {
        icon: 'mdi-view-grid-outline',
        color: 'slate-700',
        title: '3-Column Responsive Grid',
        description: 'Arranged hardware project cards in 3 columns on desktop screens for wider cards, better spacing, and improved overall balance.'
      }
    ]
  },
  {
    version: '0.2.1',
    date: '2026-09-18',
    isCurrent: false,
    summary: 'Version 0.2.1 introduces the "Produce" workflow for hardware projects, automatically calculating required quantities, previewing component inventory deductions, highlighting shortages, and decrementing stock levels in real time.',
    features: [
      {
        icon: 'mdi-cog-play-outline',
        color: 'primary',
        title: 'Project Production Workflow',
        description: 'Specify how many units you want to build and let the system calculate the complete component requirements from the Bill of Materials.'
      },
      {
        icon: 'mdi-database-minus-outline',
        color: 'indigo',
        title: 'Automatic Stock Deduction',
        description: 'Executing a production run automatically deducts the necessary part quantities from in-stock warehouse inventory in a single database transaction.'
      },
      {
        icon: 'mdi-clipboard-list-outline',
        color: 'teal',
        title: 'Production History & Reports',
        description: 'Dedicated Reports dashboard accessible from the main navigation with KPI metrics, searchable manufacturing logs, and filtering by project or status.'
      },
      {
        icon: 'mdi-cash-register',
        color: 'success',
        title: 'Shopping List Purchase Confirmation & Order Creation',
        description: 'Confirm component purchases directly from the shopping list to log new orders in t_orders, automatically increment on-hand inventory stock, and update the shopping list.'
      }
    ]
  },
  {
    version: '0.2.0',
    date: '2026-09-17',
    isCurrent: false,
    summary: 'Version 0.2.0 adds project file attachments, KiCAD Interactive BOM viewing, smart BOM importing with automatic part matching, and component details pop-ups throughout the workflow.',
    features: [
      {
        icon: 'mdi-paperclip',
        color: 'primary',
        title: 'Project File Attachments',
        description: 'Attach and download files (CAD schematics, firmware binaries, Gerber archives, datasheets, and KiCAD files) directly inside any project.'
      },
      {
        icon: 'mdi-chip',
        color: 'success',
        title: 'KiCAD Interactive BOM Viewer',
        description: 'Open and explore interactive PCB layouts directly in your browser with 1-click launch from project attachments.'
      },
      {
        icon: 'mdi-database-import-outline',
        color: 'indigo',
        title: 'Smart BOM Importer',
        description: 'Import parts from KiCAD iBOM files with automatic component matching against your catalog, consolidated quantities, and sorted reference designators.'
      },
      {
        icon: 'mdi-information-outline',
        color: 'teal',
        title: 'Component Details Pop-up',
        description: 'Click any component name in the "Add Component to BOM" dialog or catalog to view stock, warehouse box locations, photos, and datasheets.'
      }
    ]
  },
  {
    version: '0.1.3',
    date: '2026-09-17',
    isCurrent: false,
    summary: 'Version 0.1.3 introduces local media storage and uploading, project creation and editing, part shortage tracking in the gallery, and photo lightbox previews.',
    features: [
      {
        icon: 'mdi-folder-image',
        color: 'primary',
        title: 'Built-In Media Storage & Uploads',
        description: 'Component photos, package drawings, and datasheets are stored and served directly by the application with real-time drag-and-drop uploads.'
      },
      {
        icon: 'mdi-image-filter-center-focus',
        color: 'teal',
        title: 'Photo Lightbox Preview',
        description: 'Click any project photo or component thumbnail to view it in full resolution scaled to your screen.'
      }
    ]
  }
];
