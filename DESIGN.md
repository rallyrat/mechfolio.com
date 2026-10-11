# Mechfolio Design System

Audience: garage staff (mechanics and workshop managers) on phone, tablet, and desktop.
Primary tasks: find a vehicle, start/continue a job, record work, complete services, manage reminders.

## Visual direction

Workshop-practical: deep green brand, clean neutral surfaces, high readability under fluorescent light.
No analytics dashboard aesthetic. Search-first, list + detail layouts, strong status labels with text + colour.

## Brand

- Name: **Mechfolio** (hero-level on auth screens; compact mark in app chrome)
- Primary green: deep, durable, not neon
- App mark: geometric white “M” on `#166534` squircle — `apps/client/assets/images/favicon.png` (web) and `icon.png` (native)

## Colour tokens

### Light

| Token | Hex | Use |
|-------|-----|-----|
| background | `#F4F6F5` | App canvas |
| surface | `#FFFFFF` | Panels, forms |
| surfaceMuted | `#E8EEEA` | Grouped rows, chips |
| text | `#14201A` | Primary text |
| mutedText | `#5B6B63` | Secondary text |
| border | `#C9D4CE` | Dividers, inputs |
| accent | `#166534` | Primary actions, brand |
| onAccent | `#FFFFFF` | Text on accent |
| focus | `#15803D` | Focus rings |
| success | `#166534` | Completed / ok |
| warning | `#B45309` | Overdue / attention |
| error | `#B91C1C` | Errors / cancelled |
| info | `#1D4ED8` | In progress / info |

### Dark

| Token | Hex | Use |
|-------|-----|-----|
| background | `#111315` | App canvas |
| surface | `#1C1F22` | Panels |
| surfaceMuted | `#252A2E` | Grouped rows |
| text | `#F4F6F5` | Primary text |
| mutedText | `#A1A1AA` | Secondary |
| border | `#3F4A44` | Borders |
| accent | `#86EFAC` | Primary actions |
| onAccent | `#052E16` | Text on accent |
| focus | `#86EFAC` | Focus |
| success | `#86EFAC` | Success |
| warning | `#FBBF24` | Warning |
| error | `#F87171` | Error |
| info | `#93C5FD` | Info |

Status colours are never the only signal — always include a text label (Draft, In progress, Completed, Cancelled, Overdue, Upcoming, Needs attention).

## Typography

- Font family: **Urbanist** (400/500/600/700), bundled via `@expo-google-fonts/urbanist`
- Fallback: system UI font
- Scale: 12 caption, 14 secondary, 16 body, 20 subheading, 28 screen title
- Body line height ~1.5; headings ~1.15
- Respect Dynamic Type / font scaling; do not clip labels

## Spacing, radius, elevation

- Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64
- Page insets: 16 mobile / 24 desktop
- Component gaps: 12–16
- Radius: 8 controls, 12 panels; chips may be full
- Borders: 1px `border` token
- Elevation: reserved for sheets/modals; prefer borders over heavy shadows

## Icons

- Single family: **Phosphor** (`phosphor-react-native`) regular weight
- Optical size ~20–24 beside body text; 28 for nav
- Consistent fill/outline; no mixed icon libraries

## Motion

- Feedback: 160ms
- Transitions: 240ms
- Easing: ease-out `cubic-bezier(0.2, 0, 0, 1)` (web)
- Native: interruptible springs for gestures
- Honour reduced motion

## Layout rules

### Mobile (< 768)

- Bottom tab navigation: Search, Jobs, Reminders, More
- Full-screen records; stack navigation into details
- Touch targets ≥ 44pt / 48dp
- Keyboard-aware scroll; primary actions stay reachable

### Tablet / desktop (≥ 768)

- Sidebar navigation
- Search (and list screens): results left, selected record right (split view)
- Prefer denser lists over card grids

### Auth screens

- Brand name is hero-level; one short supporting line; form below
- Neutral atmospheric background (soft green wash / subtle workshop texture gradient), not flat white alone

## Components

Reusable: Button, TextField, Select, StatusBadge, EmptyState, ErrorState, LoadingState, SaveIndicator, ListRow, SplitPane, ScreenHeader, ConfirmDialog.

Cards only when they contain a clear interactive unit; default to grouped lists with dividers.

## Copy tone

Direct workshop language: “Start job”, “Continue active job”, “Couldn’t save — retry”, “Email reminders cannot be sent without a client email”.
