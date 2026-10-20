"""Generate the SVG image assets used by the dashboard.

Running this script creates every image under `dashboard/public/images/`:
KPI icons and empty-state illustrations. The output is deterministic;
running it again regenerates identical files.

The icons are simple SVG shapes that use the design tokens from
`dashboard/src/styles/tokens.css` so they always match the dashboard
color palette. They are small (each under 1 KB) and scale cleanly.

Usage:

    cd backend
    python scripts/generate_assets.py
"""

from __future__ import annotations

import sys
from pathlib import Path


DASHBOARD_IMAGES = (
    Path(__file__).resolve().parents[2] / "dashboard" / "public" / "images"
)
KPI_DIR = DASHBOARD_IMAGES / "kpi"
EMPTY_DIR = DASHBOARD_IMAGES / "empty-states"


# Colors mirror --color-primary, --color-success, --color-warning,
# --color-danger, --color-info, --color-navy from tokens.css.
PRIMARY = "#5b7fdb"
SUCCESS = "#2f8b57"
WARNING = "#c98b1a"
DANGER = "#c94a2f"
INFO = "#3d84b0"
NEUTRAL = "#4a5a70"
CANVAS = "#f8f9fb"


def ensure_dirs() -> None:
    KPI_DIR.mkdir(parents=True, exist_ok=True)
    EMPTY_DIR.mkdir(parents=True, exist_ok=True)


def write(path: Path, content: str) -> None:
    path.write_text(content, encoding="utf-8")
    print(f"wrote {path.relative_to(DASHBOARD_IMAGES.parent)}")


# ---------------------------------------------------------------------------
# KPI icons (48x48 viewbox, stroke-based, one accent color each)
# ---------------------------------------------------------------------------
KPI_ICONS: dict[str, tuple[str, str]] = {
    "devices.svg": (
        PRIMARY,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <rect x="8" y="12" width="32" height="20" rx="3"/>
  <path d="M18 38h12"/>
  <circle cx="24" cy="22" r="3"/>
</svg>
""",
    ),
    "observations.svg": (
        PRIMARY,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <path d="M6 24 L14 24 L18 12 L24 36 L30 20 L34 24 L42 24"/>
</svg>
""",
    ),
    "triage.svg": (
        DANGER,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <path d="M24 6 L40 34 L8 34 Z"/>
  <path d="M24 18 L24 26"/>
  <circle cx="24" cy="30" r="1"/>
</svg>
""",
    ),
    "quality.svg": (
        SUCCESS,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="24" cy="24" r="16"/>
  <path d="M16 24 L22 30 L32 18"/>
</svg>
""",
    ),
    "audit.svg": (
        INFO,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <path d="M12 8 H30 L36 14 V40 H12 Z"/>
  <path d="M30 8 V14 H36"/>
  <path d="M18 22 H30"/>
  <path d="M18 28 H30"/>
  <path d="M18 34 H26"/>
</svg>
""",
    ),
    "system.svg": (
        WARNING,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="{color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="24" cy="24" r="6"/>
  <path d="M24 8 V14"/>
  <path d="M24 34 V40"/>
  <path d="M8 24 H14"/>
  <path d="M34 24 H40"/>
  <path d="M13 13 L18 18"/>
  <path d="M30 30 L35 35"/>
  <path d="M13 35 L18 30"/>
  <path d="M30 18 L35 13"/>
</svg>
""",
    ),
}


# ---------------------------------------------------------------------------
# Empty-state illustrations (160x120 viewbox, tinted background)
# ---------------------------------------------------------------------------
EMPTY_STATES: dict[str, tuple[str, str]] = {
    "no-devices.svg": (
        PRIMARY,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" fill="none">
  <rect width="160" height="120" fill="{bg}"/>
  <rect x="40" y="30" width="80" height="50" rx="6" fill="none" stroke="{color}" stroke-width="2.5"/>
  <path d="M60 95 h40" stroke="{color}" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="80" cy="55" r="6" fill="none" stroke="{color}" stroke-width="2.5"/>
</svg>
""",
    ),
    "no-observations.svg": (
        PRIMARY,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" fill="none">
  <rect width="160" height="120" fill="{bg}"/>
  <path d="M20 60 L40 60 L48 36 L64 84 L76 50 L84 60 L140 60" fill="none" stroke="{color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
""",
    ),
    "no-triage.svg": (
        WARNING,
        """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" fill="none">
  <rect width="160" height="120" fill="{bg}"/>
  <path d="M80 25 L118 85 H42 Z" fill="none" stroke="{color}" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M80 50 V66" stroke="{color}" stroke-width="2.5" stroke-linecap="round"/>
  <circle cx="80" cy="74" r="1.5" fill="{color}"/>
</svg>
""",
    ),
}


def generate_kpi() -> None:
    for filename, (color, template) in KPI_ICONS.items():
        write(KPI_DIR / filename, template.replace("{color}", color))


def generate_empty_states() -> None:
    for filename, (color, template) in EMPTY_STATES.items():
        # background tint: use a very light canvas
        write(
            EMPTY_DIR / filename,
            template.replace("{color}", color).replace("{bg}", CANVAS),
        )


def main() -> int:
    ensure_dirs()
    generate_kpi()
    generate_empty_states()

    total = len(KPI_ICONS) + len(EMPTY_STATES)
    print(f"\nGenerated {total} SVG assets under {DASHBOARD_IMAGES}")
    print("These are already referenced by the dashboard pages.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())