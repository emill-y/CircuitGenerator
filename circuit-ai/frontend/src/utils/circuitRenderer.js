// Symbol drawing functions — return SVG path/element strings

export const COMPONENT_SIZE = 48;

export function renderComponent(comp) {
  const { type, x = 0, y = 0, id, value, label } = comp;
  const cx = x + COMPONENT_SIZE / 2;
  const cy = y + COMPONENT_SIZE / 2;

  let symbol = "";
  switch (type) {
    case "resistor":
      symbol = resistorSymbol(cx, cy);
      break;
    case "capacitor":
      symbol = capacitorSymbol(cx, cy);
      break;
    case "inductor":
      symbol = inductorSymbol(cx, cy);
      break;
    case "vsource":
      symbol = vsourceSymbol(cx, cy, value);
      break;
    case "led":
    case "diode":
      symbol = diodeSymbol(cx, cy, type === "led");
      break;
    case "npn":
      symbol = transistorSymbol(cx, cy, "npn");
      break;
    case "pnp":
      symbol = transistorSymbol(cx, cy, "pnp");
      break;
    case "ground":
      symbol = groundSymbol(cx, cy);
      break;
    default:
      symbol = genericSymbol(cx, cy, type);
  }

  return `
    <g class="component" data-id="${id}" transform="translate(0,0)">
      ${symbol}
      <text x="${cx}" y="${y + COMPONENT_SIZE + 14}" 
            text-anchor="middle" class="comp-id">${label || id}</text>
      <text x="${cx}" y="${y + COMPONENT_SIZE + 26}" 
            text-anchor="middle" class="comp-value">${value || ""}</text>
    </g>
  `;
}

function resistorSymbol(cx, cy) {
  const w = 30, h = 14;
  return `
    <line x1="${cx - 20}" y1="${cy}" x2="${cx - w / 2}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
    <rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" 
          fill="none" stroke="currentColor" stroke-width="1.5" rx="2"/>
    <line x1="${cx + w / 2}" y1="${cy}" x2="${cx + 20}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
  `;
}

function capacitorSymbol(cx, cy) {
  const gap = 5;
  return `
    <line x1="${cx - 20}" y1="${cy}" x2="${cx - gap}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
    <line x1="${cx - gap}" y1="${cy - 14}" x2="${cx - gap}" y2="${cy + 14}" stroke="currentColor" stroke-width="2"/>
    <line x1="${cx + gap}" y1="${cy - 14}" x2="${cx + gap}" y2="${cy + 14}" stroke="currentColor" stroke-width="2"/>
    <line x1="${cx + gap}" y1="${cy}" x2="${cx + 20}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
  `;
}

function inductorSymbol(cx, cy) {
  const bumps = 3;
  const r = 6;
  let path = `M ${cx - bumps * r * 2} ${cy}`;
  for (let i = 0; i < bumps; i++) {
    const bx = cx - bumps * r * 2 + i * r * 2 + r;
    path += ` A ${r} ${r} 0 0 1 ${bx + r} ${cy}`;
  }
  return `
    <line x1="${cx - 24}" y1="${cy}" x2="${cx - bumps * r * 2}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
    <path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <line x1="${cx + bumps * r * 2 - bumps * r * 2 + bumps * r * 2}" y1="${cy}" x2="${cx + 24}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
  `;
}

function vsourceSymbol(cx, cy, value) {
  return `
    <circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <line x1="${cx}" y1="${cy - 24}" x2="${cx}" y2="${cy - 16}" stroke="currentColor" stroke-width="1.5"/>
    <line x1="${cx}" y1="${cy + 16}" x2="${cx}" y2="${cy + 24}" stroke="currentColor" stroke-width="1.5"/>
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="10" fill="currentColor">+</text>
    <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-size="10" fill="currentColor">−</text>
  `;
}

function diodeSymbol(cx, cy, isLed) {
  const arrowStr = isLed
    ? `<line x1="${cx + 8}" y1="${cy - 10}" x2="${cx + 14}" y2="${cy - 16}" stroke="currentColor" stroke-width="1"/>
       <line x1="${cx + 12}" y1="${cy - 6}" x2="${cx + 18}" y2="${cy - 12}" stroke="currentColor" stroke-width="1"/>`
    : "";
  return `
    <line x1="${cx - 20}" y1="${cy}" x2="${cx - 8}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
    <polygon points="${cx - 8},${cy - 10} ${cx + 8},${cy} ${cx - 8},${cy + 10}" fill="currentColor" opacity="0.8"/>
    <line x1="${cx + 8}" y1="${cy - 10}" x2="${cx + 8}" y2="${cy + 10}" stroke="currentColor" stroke-width="2"/>
    <line x1="${cx + 8}" y1="${cy}" x2="${cx + 20}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
    ${arrowStr}
  `;
}

// function transistorSymbol(cx, cy, polarity) {
//   const dir = polarity === "npn" ? 1 : -1;
//   return `
//     <line x1="${cx - 16}" y1="${cy}" x2="${cx - 6}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx - 6}" y1="${cy - 14}" x2="${cx - 6}" y2="${cy + 14}" stroke="currentColor" stroke-width="2"/>
//     <line x1="${cx - 6}" y1="${cy - 8}" x2="${cx + 10}" y2="${cy - 18}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx - 6}" y1="${cy + 8}" x2="${cx + 10}" y2="${cy + 18}" stroke="currentColor" stroke-width="1.5"/>
//     <polygon points="${cx + 4},${cy + ${dir * 10}} ${cx + 10},${cy + ${dir * 18}} ${cx + ${dir > 0 ? 10 : 4}},${cy + ${dir * 10}}" fill="currentColor"/>
//     <line x1="${cx + 10}" y1="${cy - 18}" x2="${cx + 10}" y2="${cy - 24}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx + 10}" y1="${cy + 18}" x2="${cx + 10}" y2="${cy + 24}" stroke="currentColor" stroke-width="1.5"/>
//   `;
// }

// function groundSymbol(cx, cy) {
//   return `
//     <line x1="${cx}" y1="${cy - 16}" x2="${cx}" y2="${cy}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx - 12}" y1="${cy}" x2="${cx + 12}" y2="${cy}" stroke="currentColor" stroke-width="2"/>
//     <line x1="${cx - 8}" y1="${cy + 5}" x2="${cx + 8}" y2="${cy + 5}" stroke="currentColor" stroke-width="2"/>
//     <line x1="${cx - 4}" y1="${cy + 10}" x2="${cx + 4}" y2="${cy + 10}" stroke="currentColor" stroke-width="2"/>
//   `;
// }

// function genericSymbol(cx, cy, type) {
//   return `
//     <rect x="${cx - 20}" y="${cy - 16}" width="40" height="32" fill="none" stroke="currentColor" stroke-width="1.5" rx="3"/>
//     <text x="${cx}" y="${cy + 5}" text-anchor="middle" font-size="9" fill="currentColor">${type.toUpperCase()}</text>
//     <line x1="${cx - 24}" y1="${cy - 8}" x2="${cx - 20}" y2="${cy - 8}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx - 24}" y1="${cy + 8}" x2="${cx - 20}" y2="${cy + 8}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx + 20}" y1="${cy - 8}" x2="${cx + 24}" y2="${cy - 8}" stroke="currentColor" stroke-width="1.5"/>
//     <line x1="${cx + 20}" y1="${cy + 8}" x2="${cx + 24}" y2="${cy + 8}" stroke="currentColor" stroke-width="1.5"/>
//   `;
// }

// export function renderWire(wire) {
//   if (!wire.points || wire.points.length < 2) return "";
//   const d = wire.points.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
//   return `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.7"/>
//   `;
// } 