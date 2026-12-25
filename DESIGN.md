# Mechfolio design system

The visual and interaction rules for the Mechfolio client (`apps/client`): web, iOS and Android from one Expo codebase. When this document and the code disagree, [tokens.ts](apps/client/src/theme/tokens.ts) wins; fix whichever is wrong in the same change.

## Who it is for

Mechanics and garage owners. They use it standing up, one hand on a phone, in bright or poor light, often mid-job and rarely by choice. The office uses it on a desktop, all day.

Four jobs come first: find a vehicle, start or continue a job, record the work, and see which services are due. Every screen is judged by how quickly it lets someone do one of these.

Screens: [phone before and after](docs/redesign/before-after-phone.png), [desktop before and after](docs/redesign/before-after-desktop.png), [dark](docs/redesign/dark.png), [other sizes](docs/redesign/sizes.png). Brand: [logo sheet](docs/redesign/brand.png), [early concepts](docs/redesign/concepts.png). The data shown is demo data.

## Principles

1. **The plate is the key.** People think of a car by its registration, so plates look like plates and lead every row that is about a vehicle.
2. **One main action per screen.** It is orange, and on phones it sits at the bottom within thumb reach. Everything else is neutral.
3. **Never lose typed work.** Forms ask before discarding, and a failed save leaves the form as it was.
4. **Say what happened.** Every action confirms itself or explains the failure in plain words. No server text, codes or timestamps.
5. **Only real data.** No charts, scores or totals that the API does not provide.

## Creative direction

Three directions were drawn and compared.

| Direction | Idea | Verdict |
|---|---|---|
| Folio | A service book seen as an open hexagon. Racing green, warm paper neutrals | Clear link to records, but a hexagon reads as a nut, and the green stayed close to the old brand |
| Datum | A block M carrying the datum triangle from technical drawings. Petrol blue | Precise, but the reference is lost on anyone who does not read drawings, and blue is the default for software |
| **Bay (chosen)** | Two posts with a pointed tab between them: a two-post lift, the index tab on a record card, and an M | Specific to a workshop, readable at 16 px, and works in a single colour |

Bay won because one simple shape carries the place (the lift), the product (the record) and the name (the M) without using a gear, a spanner or a car.

The palette follows from it: graphite for the steel, one caliper orange for action.

The early concept sheet shows Bay under its first name, Stroke, before the tab gained its point.

The name and symbol have **not** been checked for trademark conflicts. Do that before launch.

## Brand

Source artwork is vector and lives in [assets/brand](apps/client/assets/brand). `Logo.tsx` holds the same geometry for use in the app; change both together.

| File | Use |
|---|---|
| `logo-light`, `logo-dark` | Horizontal logo for light and dark backgrounds |
| `logo-black`, `logo-white` | One colour: stamps, invoices, engraving |
| `mark-*` | Symbol alone, same four versions |
| `wordmark-*` | Name alone, same four versions |
| `app-icon`, `adaptive-foreground`, `adaptive-background`, `adaptive-monochrome` | App icons |
| `favicon`, `og-image` | Browser tab and link previews |

- The symbol sits on a 48-unit grid with every edge on a multiple of 3, so it is sharp at 16, 32 and 48 px.
- The dot of the *i* in the wordmark is the tab from the symbol.
- Clear space: the width of one post on every side. Minimum size: 16 px for the symbol, 88 px wide for the logo.
- Do not recolour the tab, outline the symbol, tilt it or put it on a busy photo.
- Brand orange is `#E2470F` on light and `#FF6B2C` on dark. Buttons use the darker `#C93F0B` on light, because white text needs it.

## Colour

Components read semantic tokens from `useTheme()`. No component contains a raw colour, apart from the sign-in panel, white switch thumbs and the logo on dark.

| Token | Light | Dark | Use |
|---|---|---|---|
| background | `#F4F5F6` | `#0F1113` | Page |
| surface | `#FFFFFF` | `#17191C` | Lists, forms, bars |
| surfaceHover | `#F8F9FA` | `#1C1F22` | Row under the pointer |
| surfaceMuted | `#EBEDEF` | `#22262A` | Neutral fills |
| surfaceSelected | `#E0E3E7` | `#2D3237` | Selected or pressed fill |
| text | `#15171A` | `#F2F3F4` | Main text |
| mutedText | `#525861` | `#AAB0B8` | Supporting text |
| subtleText | `#666C75` | `#9097A0` | Placeholders, quiet icons |
| border | `#DEE1E5` | `#2A2E33` | Dividers |
| controlBorder | `#858B94` | `#6E757E` | Outlines of fields and buttons |
| accent | `#C93F0B` | `#FF6B2C` | The main action |
| accentText | `#B53708` | `#FF8F5E` | Text links |
| focus | `#15171A` | `#F2F3F4` | Focus ring |
| success | `#17703E` | `#63D190` | Completed, sent |
| warning | `#855000` | `#F0B64A` | Due soon, needs attention |
| error, danger | `#B4182D` | `#FF8794`, `#C9293F` | Overdue, failed, destructive |
| info | `#1D5C9E` | `#82B9F2` | In progress, upcoming |

Dark is tuned separately, not inverted: surfaces get lighter as they come forward, the accent is brighter, and text on it is near-black.

Status always uses an icon or a word as well as colour. Orange never means a status.

### Contrast

Measured from the tokens. WCAG AA needs 4.5 for text and 3 for control outlines.

| Pair | Light | Dark |
|---|---|---|
| text on background | 16.5 | 17.0 |
| mutedText on background | 6.6 | 8.7 |
| subtleText on surface | 5.3 | 6.0 |
| onAccent on accent | 5.0 | 6.8 |
| onDanger on danger | 6.8 | 5.4 |
| success, warning, error, info on their tint | 5.4 to 5.9 | 6.8 to 8.0 |
| controlBorder on surface | 3.4 | 3.8 |

## Type

**Hanken Grotesk** (400, 500, 600, 700) for everything. **Barlow Semi Condensed** 600 for plates and VINs only. Both are open-licensed and cover Maltese and other European letters. Phones get the full files. The web gets small copies made by `scripts/subset-fonts.mjs`, and shows text in a system font until they arrive.

| Variant | Size / line | Weight | Use |
|---|---|---|---|
| display | 32 / 38 | 700 | Sign-in heading on larger screens |
| title | 26 / 32 | 700 | Page title, one per screen |
| heading | 20 / 26 | 600 | Dialog titles |
| section | 17 / 24 | 600 | Section headings |
| body, bodyStrong | 16 / 24 | 400, 600 | Text, inputs, buttons (15) |
| label, secondary | 14 / 20 | 500, 400 | Field labels, row details |
| caption | 12 / 16 | 500 | Badges, table headings, tab labels |

Set text through `<Txt variant>`; `level` makes it a heading for screen readers. Text follows the system size. Inputs stay at 16 so iOS does not zoom.

## Space, shape and depth

- Spacing: 4, 8, 12, 16, 24, 32, 48, 64. Page inset 16 on phones, 24 on tablets, 32 on desktop.
- Radius: 4 plate, 5 badge, 8 control, 10 panel, 14 dialog. No pills.
- Depth: one-pixel borders. Only dialogs and toasts have a shadow.
- Section titles sit outside the surface, so pages read as documents rather than stacks of cards. Never put a bordered surface inside another.
- Column width: 1120 for lists and records, 640 for forms.

## Icons

Phosphor only, from [icons.tsx](apps/client/src/components/ui/icons.tsx). It draws the outlines in `iconPaths.ts`, which holds only the icons in use; `scripts/icon-paths.mjs` adds more. Regular weight; filled for the current destination and for alerts. 16, 20 or 24. An icon without a visible label must have an accessible name. No emoji.

## Motion

150 ms for feedback, 200 ms for things that enter or leave, `cubic-bezier(0.2, 0, 0, 1)`. Nothing moves for decoration. With reduced motion on, transitions are immediate. Phones give a light tap when a task is ticked, and a distinct one for success and failure.

## Layout and navigation

| Width | Navigation | Content |
|---|---|---|
| under 768 | Bottom tabs: Home, Jobs, Reminders, More | One column. The main action is fixed at the bottom |
| 768 to 1023 | Icon rail with labels | One column, wider insets |
| 1024 to 1199 | Icon rail with labels | Two panes on Home, tables for lists |
| 1200 and up | Full sidebar with administration and account | As above |

- Records and forms open in one stack above the tabs, so Back always retraces the path taken, and forms hide the tab bar.
- Breadcrumbs from 768 up; a Back button on phones.
- Controls are 48 high for touch and 40 for a mouse. The input device decides, not the width.

## Components

In `src/components/ui`. Look here before writing a new one.

| Component | Notes |
|---|---|
| `Screen`, `ScreenHeader` | Page frame, insets, pull to refresh, fixed footer, breadcrumbs |
| `Section`, `ListGroup`, `Panel`, `DetailList` | The only ways to group content |
| `ListRow`, `DataTable` | Rows on narrow screens, table from 1024 with the same data. Real links on the web. Row titles are never cut; table cells show two lines, and the rest under the mouse |
| `Button`, `IconButton`, `TextLink` | Primary, secondary, ghost, danger. One primary per screen |
| `TextField`, `DateField`, `SearchField`, `ToggleRow`, `SegmentedControl`, `InlineAdd` | Label always visible, `(required)` in words, one line of help or error. Tabs and segments are one Tab stop; arrow keys, Home and End move inside |
| `FormFooter` | Save and Cancel for every form, and at most one other way to save. On phones that takes the place of Cancel, because Back is at the top |
| `RegPlate`, `StatusBadge`, `Avatar`, `SegmentProgress` | Identity and status |
| `Dialog`, `ConfirmDialog` | Centred on desktop, bottom sheet on phones. The title and buttons stay in view and the content scrolls. Buttons say what they do: "Deactivate", not "OK" |
| `Toast` | Result of an action. Use `Notice` for a message about the content on screen |
| `EmptyState`, `ErrorState`, `ListSkeleton` | Every list has all three |
| `CrashScreen` | Last resort when a screen breaks |

Shared behaviour in `src/hooks`: `useForm` (validation on submit, then live; moves to the first wrong field), `useUnsavedChanges`, `useResource` and `usePagedList` (loading, retry, refresh on return), `useSearch`, `useRequestKey` (a form sent twice creates one record), `usePageTitle` (names the browser tab after the record on screen).

Domain parts are in `src/features`: `records` (rows, pickers, duplicate warnings, attachments), `jobs`, `vehicles`, `home`.

### States

Every control has default, hover, pressed, focused, disabled and, where it applies, loading and error. Focus is a 2 px ring with a 2 px gap, or a double border on fields. Inside lists and tables, which clip their edges, the ring sits inside the row (`edgeToEdge`). Disabled buttons turn neutral instead of fading.

### Emails

Views are in `apps/api/resources/views/mail`, the parts they are built from in `views/components/mail`. See them all with `php artisan mechfolio:preview-emails <folder>`, which sends nothing.

- **Header.** Graphite, with the logo and the brake disc from the sign-in screen. Low for everyday emails; tall for an invitation, a welcome or real news. It is the same in light and dark, so the logo always has its own background.
- **Who it is from.** Reminders come from the garage, with its name in place of the logo, because clients know the garage. Everything else comes from Mechfolio.
- **One main action**, in orange. The heading alone says what happened.
- **Parts:** `text`, `button`, `facts` (label and value), `list`, `plate`, `code`, `note`, `divider`, `link`, `unsubscribe`. No other boxes.
- **Colours** are in `App\Mail\Theme`: light inline, because many mail apps ignore stylesheets, and dark in a style block.
- **One file per email.** The plain-text version is made from the same view, so the two can't differ.
- **Pictures** are in `apps/client/public/email/v1`, drawn from `assets/brand/email`. Put a changed picture in a new folder: emails already sent keep using the old one.
- `mail/library` holds the emails listed in `LibraryEmail`. `StaffEmails` sends six of them: welcome, password changed, name changed, account off, account on, and reminders not sent. The rest wait for a feature, as `EmailSamples` says. Marketing ones can't be made without an unsubscribe link.

## Accessibility

Target: WCAG 2.2 AA.

- Everything works from the keyboard, including Space on checkboxes, switches and tabs. Dialogs hold focus, close with Escape and return focus.
- Names match visible text. Errors are announced and tied to their field, and the first one gets the focus.
- Every page has its own title. Records use their name or plate.
- No sideways scrolling from 320 px up. Filter tabs scroll within their own row.
- On the web, `hitSlop` does nothing. Give small targets real padding with a negative margin, as `TextLink` does.

## Writing

- Workshop words: job, plate, client, service due. Not "entity", "record ID" or "submit".
- Sentence case. No exclamation marks.
- Errors say what happened and what to do: "The client wasn't saved. Check your connection and try again."
- Empty lists say what fills them.
- Lists and search results that are cut short say so.
- Warn about a likely mistake, such as a phone number that is already saved, but never block it.
- Dates as 24/12/2026, distances as 38 120 km with a space that does not break.
- The API role `developer` is shown as **Manager** and `user` as **Staff**.

## Backend recommendations

These would improve the API, most useful first.

1. **Signed attachment links and thumbnails.** On phones, PDFs cannot be opened because the system viewer cannot send the sign-in token.
2. **Odometer unit** in garage settings is not used for new vehicles.
3. **Staff list for everyone.** Only managers can list users, so staff cannot assign a job.
4. **Sorting** for the client and vehicle lists.
