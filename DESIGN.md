---
name: Firescape
description: Dark evacuation-plan game with black field, white type, and orange action.
colors:
  black: "#000000"
  white: "#ffffff"
  orange: "#ff5a00"
  surface: "#141414"
  player: "#0046ff"
  muted: "#c8c8c8"
  line: "#2a2a2a"
  danger: "#ffb4a8"
  neonGreen: "#3dff7a"
  neonRed: "#ff3b5c"
  neonYellow: "#ffe14a"
typography:
  display:
    fontFamily: "Unbounded, sans-serif"
    fontWeight: 700
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Manrope, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0px"
  menuPhone: "12px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.black}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
    height: "48px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.white}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
    height: "48px"
---

## Overview

Firescape is a solo browser game: study an evacuation plan, then walk a dark map. Menus sit on a black field with an orange search-light that follows the pointer and faint floor-plan lines. Play keeps the map quiet and the blue player marker from the experiment.

## Colors

Black is the field. White is paper and type. Orange marks the main action, the multiplier meter, focus, the hint ring, the outline of the selected leaderboard row, and the current player's row. Surface `#141414` holds forms and leaderboard detail. The player marker stays `#0046ff`. Menu decor uses neon green for exits and the route, neon red for fire gear, and neon yellow for the electrical mark.

## Typography

Unbounded carries the game name and screen titles. Manrope carries body, labels, and buttons. Both files live in `public/fonts` with Cyrillic subsets.

## Layout

Menus sit in a centered two-column shell from 860px. The lobby puts the name opposite a large ranked button with a looping preview: a simple plan and a gaze dot, then a dark run with the view window. A bottom row holds Play, training, leaderboard, profile, and tutorial on the lobby, leaderboard, profile, and training screens; Play stays orange and the current section is outlined. That row stays pinned to the bottom of the window on every screen size, so scrolling does not move it. On a wide profile the left column stays in place and centered; the map lists on the right scroll on their own. On a narrow screen the menu buttons and the current-item outline use 12px corners. On a narrow training screen the titles sit at the top, the maps follow, and «В лобби» stays above the bottom menu. Plan symbols drift slowly across the menu field and hide while they pass over titles, buttons, and panels. A legend stays in a free corner. Play is a three-row HUD: bar, map, controls. During preview the bottom row holds «Закончить осмотр» under the map. The bar shows the multiplier meter with marks 2.0–0.5 and the elapsed phase time. Safe-area insets pad the edges.

## Elevation & Depth

Depth comes from the moving orange light and the dark surface panels, not from drop shadows. Panels use a 1px `#2a2a2a` border.

## Shapes

Controls are square-cornered, except the narrow-screen menu buttons, which use 12px corners. The view window on the map stays circular because that is the game mechanic.

## Components

Primary buttons are orange with black text. Secondary buttons are black with a light border. Buttons and field labels carry Lucide outline icons at 16–24 px. The virtual pad uses authored SVG arrows. Menu screens share `MenuShell`, `AmbientField`, and `PlanDecor`. The selected leaderboard row has an orange outline. The current player's row is orange. On a narrow screen the selected profile sits under the list: a row click scrolls to that profile, and «В лидерборд» returns to the list. Tutorial opens with a centered card «Как играть в Firescape? Сейчас покажем!» and the buttons «Дальше» and «Пропустить». After that it dims the play screen, leaves the described control in a lit hole, and puts the caption beside that hole.

## Do's and Don'ts

- Keep the living background and plan decor on menus only.
- Keep the player marker blue.
- Do not add step shake.
- Honor `prefers-reduced-motion`: freeze the search-light, ignore pointer follow, stop the drifting symbols, skip flashes, and hold the lobby preview on the plan with the gaze dot on an exit.
- Do not change scoring, maps, or auth in a visual pass.
