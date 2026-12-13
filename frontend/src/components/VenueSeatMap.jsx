import { useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { formatCurrency } from "../utils/format.js";

/**
 * Helper to create a curved ring-sector SVG path around center (cx, cy).
 * Angles are in degrees where 0 is right (3 o'clock), 90 is down (6 o'clock).
 */
function describeArcSector(cx, cy, innerR, outerR, startAngle, endAngle) {
  const rad = (deg) => (deg * Math.PI) / 180;
  const x1 = cx + outerR * Math.cos(rad(startAngle));
  const y1 = cy + outerR * Math.sin(rad(startAngle));
  const x2 = cx + outerR * Math.cos(rad(endAngle));
  const y2 = cy + outerR * Math.sin(rad(endAngle));
  const x3 = cx + innerR * Math.cos(rad(endAngle));
  const y3 = cy + innerR * Math.sin(rad(endAngle));
  const x4 = cx + innerR * Math.cos(rad(startAngle));
  const y4 = cy + innerR * Math.sin(rad(startAngle));
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;

  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

export default function VenueSeatMap({
  sections,
  ticketCount,
  selectedSectionId,
  hoveredSectionId,
  onHoverSection,
  onSelectSection,
}) {
  const [zoom, setZoom] = useState(1);

  const byId = Object.fromEntries(sections.map((s) => [s.id, s]));
  const activeHoverId = hoveredSectionId;
  const hoveredSection = activeHoverId ? byId[activeHoverId] : null;

  function renderShapeProps(sectionId) {
    const sec = byId[sectionId];
    if (!sec) return {};
    const soldOut = sec.availableSeats < ticketCount || sec.availableSeats === 0;
    const isSelected = selectedSectionId === sectionId;
    const isHovered = hoveredSectionId === sectionId;

    const fill = soldOut
      ? "#EAE7E1"
      : isHovered || isSelected
        ? sec.hoverFill
        : sec.fill;

    return {
      fill,
      stroke: isSelected ? "#191919" : isHovered && !soldOut ? "#4A4641" : "#FAF9F6",
      strokeWidth: isSelected ? 2.6 : isHovered && !soldOut ? 1.5 : 1.2,
      className: soldOut ? "cursor-not-allowed transition-colors" : "cursor-pointer transition-colors",
      role: "button",
      tabIndex: soldOut ? -1 : 0,
      "aria-label": `${sec.name}, ${formatCurrency(sec.price)}, ${
        soldOut ? "Sold out" : `${sec.availableSeats} seats available`
      }`,
      "aria-disabled": soldOut,
      onMouseEnter: () => onHoverSection(sectionId),
      onMouseLeave: () => onHoverSection(null),
      onClick: () => {
        if (!soldOut) onSelectSection(sec);
      },
      onKeyDown: (e) => {
        if (!soldOut && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelectSection(sec);
        }
      },
    };
  }

  function labelColor(sectionId) {
    const sec = byId[sectionId];
    if (!sec || sec.availableSeats < ticketCount || sec.availableSeats === 0) {
      return "#9B968F";
    }
    return "#191919";
  }

  const cx = 360;
  const cy = 240;

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-md border border-[#E8E5DF] bg-[#FAF9F6] p-4 sm:p-6">
      {/* Hover Floating Pill */}
      <div className="pointer-events-none flex min-h-8 items-center justify-center">
        {hoveredSection ? (
          <div className="inline-flex items-center gap-3 rounded-full border border-[#E8E5DF] bg-white px-4 py-1.5 text-xs shadow-xs">
            <span className="font-medium text-[#191919]">{hoveredSection.name}</span>
            <span className="text-[#CFCAC0]">·</span>
            <span className="font-semibold text-[#A65D43]">
              {formatCurrency(hoveredSection.price)}
            </span>
            <span className="text-[#CFCAC0]">·</span>
            <span className="text-[#77736E]">
              {hoveredSection.availableSeats === 0
                ? "Sold out"
                : hoveredSection.availableSeats < ticketCount
                  ? `Only ${hoveredSection.availableSeats} left`
                  : `${hoveredSection.availableSeats} seats available`}
            </span>
          </div>
        ) : (
          <p className="text-xs text-[#77736E]">
            Hover or click any live section on the map to choose seats
          </p>
        )}
      </div>

      {/* Scalable Venue SVG */}
      <div className="my-2 flex flex-1 items-center justify-center overflow-auto">
        <div
          className="w-full max-w-[660px] transition-transform duration-200 ease-out"
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
        >
          <svg
            viewBox="0 0 720 530"
            className="h-auto w-full select-none"
            aria-label="Interactive venue seating map"
          >
            {/* Stage Structure */}
            <g>
              <path
                d="M 285 28 H 435 V 58 H 460 V 96 H 260 V 58 H 285 Z"
                fill="#EAE7E1"
                stroke="#DFDBD3"
                strokeWidth="1"
              />
              <rect x="235" y="96" width="55" height="10" rx="1" fill="#EAE7E1" />
              <rect x="430" y="96" width="55" height="10" rx="1" fill="#EAE7E1" />
              <text
                x="360"
                y="74"
                textAnchor="middle"
                fill="#77736E"
                fontSize="13"
                fontWeight="600"
                letterSpacing="2"
              >
                STAGE
              </text>
            </g>

            {/* Left & Right Reserved Side Strips */}
            <rect x="220" y="135" width="22" height="185" rx="3" fill="#EFECE6" />
            <text
              x="231"
              y="228"
              textAnchor="middle"
              fill="#9B968F"
              fontSize="8"
              letterSpacing="1.2"
              transform="rotate(-90 231 228)"
            >
              RESERVED
            </text>

            <rect x="478" y="135" width="22" height="185" rx="3" fill="#EFECE6" />
            <text
              x="489"
              y="228"
              textAnchor="middle"
              fill="#9B968F"
              fontSize="8"
              letterSpacing="1.2"
              transform="rotate(90 489 228)"
            >
              RESERVED
            </text>

            {/* Central Floor Tiered Blocks */}
            {/* Platinum */}
            <g {...renderShapeProps("platinum")}>
              <rect x="255" y="120" width="210" height="32" rx="4" />
              <text
                x="360"
                y="140"
                textAnchor="middle"
                fill={labelColor("platinum")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.8"
                pointerEvents="none"
              >
                PLATINUM
              </text>
            </g>

            {/* Diamond */}
            <g {...renderShapeProps("diamond")}>
              <rect x="255" y="158" width="210" height="32" rx="4" />
              <text
                x="360"
                y="178"
                textAnchor="middle"
                fill={labelColor("diamond")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.8"
                pointerEvents="none"
              >
                DIAMOND
              </text>
            </g>

            {/* Gold */}
            <g {...renderShapeProps("gold")}>
              <rect x="255" y="196" width="210" height="32" rx="4" />
              <text
                x="360"
                y="216"
                textAnchor="middle"
                fill={labelColor("gold")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.8"
                pointerEvents="none"
              >
                GOLD
              </text>
            </g>

            {/* Silver (flanking Console / Sound Booth) */}
            <g {...renderShapeProps("silver")}>
              <path
                d="M 255 234 H 335 V 274 H 255 Z M 385 234 H 465 V 274 H 385 Z"
                strokeLinejoin="round"
              />
              <text
                x="295"
                y="258"
                textAnchor="middle"
                fill={labelColor("silver")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.8"
                pointerEvents="none"
              >
                SILVER
              </text>
              <text
                x="425"
                y="258"
                textAnchor="middle"
                fill={labelColor("silver")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.8"
                pointerEvents="none"
              >
                SILVER
              </text>
            </g>

            {/* Console / Sound Booth */}
            <rect
              x="340"
              y="236"
              width="40"
              height="36"
              rx="3"
              fill="#FAF9F6"
              stroke="#DFDBD3"
              strokeWidth="1"
            />
            <text x="360" y="252" textAnchor="middle" fill="#9B968F" fontSize="6.5" fontWeight="600">
              CONSOLE
            </text>
            <text x="360" y="262" textAnchor="middle" fill="#9B968F" fontSize="5.5">
              SOUND
            </text>

            {/* Bronze */}
            <g {...renderShapeProps("bronze")}>
              <path d="M 255 280 H 465 V 314 L 442 328 H 278 L 255 314 Z" />
              <text
                x="360"
                y="308"
                textAnchor="middle"
                fill={labelColor("bronze")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.8"
                pointerEvents="none"
              >
                BRONZE
              </text>
            </g>

            {/* Floor Markers */}
            <text x="360" y="346" textAnchor="middle" fill="#9B968F" fontSize="7" letterSpacing="1">
              FIRST FLOOR
            </text>

            {/* Curved Amphitheatre Stands */}
            {/* North Stand - Lower (Left inner arc) */}
            <g {...renderShapeProps("north-lower")}>
              <path d={describeArcSector(cx, cy, 165, 200, 146, 206)} />
              <text
                x="182"
                y="246"
                textAnchor="middle"
                fill={labelColor("north-lower")}
                fontSize="9"
                fontWeight="600"
                letterSpacing="0.6"
                transform="rotate(82 182 246)"
                pointerEvents="none"
              >
                NORTH STAND - LOWER
              </text>
            </g>

            {/* North Stand - Upper (Left outer arc) */}
            <g {...renderShapeProps("north-upper")}>
              <path d={describeArcSector(cx, cy, 212, 250, 142, 212)} />
              <text
                x="132"
                y="246"
                textAnchor="middle"
                fill={labelColor("north-upper")}
                fontSize="9"
                fontWeight="600"
                letterSpacing="0.6"
                transform="rotate(85 132 246)"
                pointerEvents="none"
              >
                NORTH STAND - UPPER
              </text>
            </g>

            {/* South Stand - Lower (Right inner arc) */}
            <g {...renderShapeProps("south-lower")}>
              <path d={describeArcSector(cx, cy, 165, 200, -26, 34)} />
              <text
                x="538"
                y="246"
                textAnchor="middle"
                fill={labelColor("south-lower")}
                fontSize="9"
                fontWeight="600"
                letterSpacing="0.6"
                transform="rotate(-82 538 246)"
                pointerEvents="none"
              >
                SOUTH STAND - LOWER
              </text>
            </g>

            {/* South Stand - Upper (Right outer arc) */}
            <g {...renderShapeProps("south-upper")}>
              <path d={describeArcSector(cx, cy, 212, 250, -32, 38)} />
              <text
                x="588"
                y="246"
                textAnchor="middle"
                fill={labelColor("south-upper")}
                fontSize="9"
                fontWeight="600"
                letterSpacing="0.6"
                transform="rotate(-85 588 246)"
                pointerEvents="none"
              >
                SOUTH STAND - UPPER
              </text>
            </g>

            {/* West Stand - Lower (Bottom inner arc) */}
            <g {...renderShapeProps("west-lower")}>
              <path d={describeArcSector(cx, cy, 126, 158, 44, 136)} />
              <text
                x="360"
                y="386"
                textAnchor="middle"
                fill={labelColor("west-lower")}
                fontSize="9.5"
                fontWeight="600"
                letterSpacing="0.6"
                pointerEvents="none"
              >
                WEST STAND - LOWER
              </text>
            </g>

            <text x="360" y="410" textAnchor="middle" fill="#9B968F" fontSize="7" letterSpacing="1">
              SECOND FLOOR
            </text>

            {/* West Stand - Upper (Bottom outer arc) */}
            <g {...renderShapeProps("west-upper")}>
              <path d={describeArcSector(cx, cy, 178, 216, 48, 132)} />
              <text
                x="360"
                y="442"
                textAnchor="middle"
                fill={labelColor("west-upper")}
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.7"
                pointerEvents="none"
              >
                WEST STAND - UPPER
              </text>
            </g>

            <text
              x="360"
              y="505"
              textAnchor="middle"
              fill="#9B968F"
              fontSize="11"
              fontWeight="600"
              letterSpacing="1.6"
            >
              THIS IS A SEATED EVENT
            </text>
          </svg>
        </div>
      </div>

      {/* Bottom Legend + Zoom Controls */}
      <div className="mt-2 flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs text-[#77736E]">
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-tr from-[#A65D43] via-[#E8C178] to-[#8DB5B0]" />
            Available
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border border-[#DFDBD3] bg-[#EAE7E1]" />
            Sold out / Unavailable
          </span>
        </div>

        <div className="inline-flex items-center rounded-md border border-[#E8E5DF] bg-white shadow-xs">
          <button
            type="button"
            aria-label="Zoom in venue map"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            className="flex h-8 w-8 items-center justify-center border-r border-[#E8E5DF] text-[#191919] hover:bg-[#FAF9F6]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out venue map"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="flex h-8 w-8 items-center justify-center text-[#191919] hover:bg-[#FAF9F6]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              aria-label="Reset venue zoom"
              onClick={() => setZoom(1)}
              className="flex h-8 w-8 items-center justify-center border-l border-[#E8E5DF] text-[#77736E] hover:bg-[#FAF9F6] hover:text-[#191919]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
