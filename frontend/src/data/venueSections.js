export const VENUE_SECTION_TEMPLATES = [
  {
    id: "south-upper",
    name: "South Stand | Upper",
    mapLabel: "SOUTH STAND - UPPER",
    tier: "Upper Tier",
    multiplier: 1.0,
    fill: "#8DB5B0",
    hoverFill: "#75A19C",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
  {
    id: "north-upper",
    name: "North Stand | Upper",
    mapLabel: "NORTH STAND - UPPER",
    tier: "Upper Tier",
    multiplier: 1.0,
    fill: "#8DB5B0",
    hoverFill: "#75A19C",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
  {
    id: "west-upper",
    name: "West Stand | Upper",
    mapLabel: "WEST STAND - UPPER",
    tier: "Upper Tier",
    multiplier: 1.15,
    fill: "#C7D88A",
    hoverFill: "#B3C76E",
    textFill: "#191919",
    rowCount: 2,
    cols: 10,
  },
  {
    id: "south-lower",
    name: "South Stand | Lower",
    mapLabel: "SOUTH STAND - LOWER",
    tier: "Lower Stand",
    multiplier: 1.25,
    fill: "#C7D88A",
    hoverFill: "#B3C76E",
    textFill: "#191919",
    rowCount: 2,
    cols: 7,
  },
  {
    id: "north-lower",
    name: "North Stand | Lower",
    mapLabel: "NORTH STAND - LOWER",
    tier: "Lower Stand",
    multiplier: 1.25,
    fill: "#C7D88A",
    hoverFill: "#B3C76E",
    textFill: "#191919",
    rowCount: 2,
    cols: 7,
  },
  {
    id: "west-lower",
    name: "West Stand | Lower",
    mapLabel: "WEST STAND - LOWER",
    tier: "Lower Stand",
    multiplier: 1.4,
    fill: "#B4CEEE",
    hoverFill: "#97B9E4",
    textFill: "#191919",
    rowCount: 2,
    cols: 9,
  },
  {
    id: "bronze",
    name: "Bronze",
    mapLabel: "BRONZE",
    tier: "Floor Rear",
    multiplier: 1.65,
    fill: "#E5AF91",
    hoverFill: "#D69673",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
  {
    id: "silver",
    name: "Silver",
    mapLabel: "SILVER",
    tier: "Floor Mid",
    multiplier: 1.9,
    fill: "#B7B3DA",
    hoverFill: "#9E99CB",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
  {
    id: "gold",
    name: "Gold",
    mapLabel: "GOLD",
    tier: "Floor Prime",
    multiplier: 2.2,
    fill: "#E8C178",
    hoverFill: "#DAB05F",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
  {
    id: "diamond",
    name: "Diamond",
    mapLabel: "DIAMOND",
    tier: "Stage Front",
    multiplier: 2.5,
    fill: "#93E2DE",
    hoverFill: "#75D2CD",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
  {
    id: "platinum",
    name: "Platinum",
    mapLabel: "PLATINUM",
    tier: "Front Row",
    multiplier: 2.85,
    fill: "#D79BD9",
    hoverFill: "#C47FC6",
    textFill: "#191919",
    rowCount: 2,
    cols: 8,
  },
];

const ROW_LETTERS = ["A", "B", "C", "D"];

/**
 * Generates deterministic interactive venue sections and individual seats for an event.
 */
export function buildVenueSections(event) {
  if (!event) return [];
  const base = event.ticketPrice;
  const totalAvailable = Math.max(0, Number(event.availableSeats) || 0);
  const templateCapacity = VENUE_SECTION_TEMPLATES.reduce((sum, section) => sum + section.rowCount * section.cols, 0);
  const ratio = totalAvailable / templateCapacity;

  return VENUE_SECTION_TEMPLATES.map((tpl, idx) => {
    const capacity = tpl.rowCount * tpl.cols;
    const price = base;

    let sectionAvailable = 0;
    if (totalAvailable === 0) {
      sectionAvailable = 0;
    } else if (totalAvailable <= 6) {
      // Low inventory: keep 2-3 sections open so remaining seats feel authentic
      sectionAvailable = idx === 2 || idx === 8 ? Math.min(capacity, totalAvailable) : 0;
    } else {
      const wave = ((idx * 3 + 2) % 5) * 0.08;
      sectionAvailable = Math.max(
        idx === 0 || idx === 10 ? 2 : 0,
        Math.min(capacity, Math.round(capacity * Math.min(0.85, Math.max(0.3, ratio + wave)))),
      );
      if (idx === 4 && totalAvailable < 20) sectionAvailable = 0; // Show realistic sold-out section on map
    }

    // Build deterministic row/seat grid
    const seats = [];
    let remainingOpen = sectionAvailable;
    const totalCells = tpl.rowCount * tpl.cols;

    for (let r = 0; r < tpl.rowCount; r += 1) {
      const rowLabel = ROW_LETTERS[r];
      for (let c = 1; c <= tpl.cols; c += 1) {
        const cellIndex = r * tpl.cols + (c - 1);
        const cellsLeft = totalCells - cellIndex;
        const isAvailable =
          remainingOpen > 0 &&
          (remainingOpen >= cellsLeft || (cellIndex + idx) % 3 !== 0);
        if (isAvailable) remainingOpen -= 1;

        seats.push({
          id: `${tpl.id}-${rowLabel}${c}`,
          label: `${rowLabel}${c}`,
          row: rowLabel,
          number: c,
          available: isAvailable,
        });
      }
    }

    const actualAvailable = seats.filter((s) => s.available).length;

    return {
      ...tpl,
      price,
      totalSeats: capacity,
      availableSeats: actualAvailable,
      seats,
    };
  });
}
