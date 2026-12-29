import type { CalculatorSlug, UnitSystem } from '../lib/types.ts';
import { fmt, num, str } from '../lib/units.ts';

interface BlueprintDiagramProps {
  slug: CalculatorSlug;
  data: Record<string, number | string | boolean>;
  unit: UnitSystem;
}

export function BlueprintDiagram({ slug, data, unit }: BlueprintDiagramProps) {
  const lenU = unit === 'imperial' ? 'ft' : 'm';
  const smU = unit === 'imperial' ? 'in' : 'cm';

  const strokePrimary = 'stroke-[#0F172A] dark:stroke-[#E2E8F0]';
  const strokeAccent = 'stroke-[#EA580C] dark:stroke-[#F59E0B]';
  const fillAccentSoft = 'fill-[#EA580C]/15 dark:fill-[#F59E0B]/18';
  const fillSlab = 'fill-[#CBD5E1]/55 dark:fill-[#334155]/70';
  const fillSlateMid = 'fill-[#94A3B8]/40 dark:fill-[#475569]/60';
  const textMain = 'fill-[#0F172A] dark:fill-[#F1F5F9]';
  const textMuted = 'fill-[#475569] dark:fill-[#94A3B8]';
  const textAccent = 'fill-[#C2410C] dark:fill-[#FBBF24]';

  const renderDiagram = () => {
    switch (slug) {
      case 'concrete-slab': {
        const shape = str(data.shape, 'slab');
        const l = num(data.length, 12);
        const w = num(data.width, 10);
        const t = num(data.thickness, 4);
        if (shape === 'column') {
          const d = num(data.diameter, 12);
          const h = num(data.height, 4);
          return (
            <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Concrete column blueprint diagram">
              <ellipse cx="180" cy="160" rx="52" ry="18" className={`${fillSlateMid} ${strokePrimary}`} strokeWidth="1.8" />
              <rect x="128" y="54" width="104" height="106" className={fillSlab} />
              <line x1="128" y1="54" x2="128" y2="160" className={strokePrimary} strokeWidth="1.8" />
              <line x1="232" y1="54" x2="232" y2="160" className={strokePrimary} strokeWidth="1.8" />
              <ellipse cx="180" cy="54" rx="52" ry="18" className={`${fillAccentSoft} ${strokeAccent}`} strokeWidth="1.8" />
              {/* Diameter arrow */}
              <line x1="128" y1="26" x2="232" y2="26" className={strokeAccent} strokeWidth="1.4" strokeDasharray="3 2" />
              <line x1="128" y1="20" x2="128" y2="50" className={strokePrimary} strokeWidth="0.9" strokeOpacity="0.4" />
              <line x1="232" y1="20" x2="232" y2="50" className={strokePrimary} strokeWidth="0.9" strokeOpacity="0.4" />
              <text x="180" y="19" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
                Ø {fmt(d, 1)} {smU}
              </text>
              {/* Height dimension */}
              <line x1="258" y1="54" x2="258" y2="160" className={strokePrimary} strokeWidth="1.4" />
              <line x1="242" y1="54" x2="266" y2="54" className={strokePrimary} strokeWidth="1" />
              <line x1="242" y1="160" x2="266" y2="160" className={strokePrimary} strokeWidth="1" />
              <text x="272" y="111" className={`font-mono text-[11px] font-semibold ${textMain}`}>
                H {fmt(h, 1)} {lenU}
              </text>
              <text x="180" y="198" textAnchor="middle" className={`font-mono text-[11px] ${textMuted}`}>
                Qty: {num(data.qty, 1)} × {str(data.totalLabel, '')}
              </text>
            </svg>
          );
        }
        // Isometric slab / footing
        const ratio = Math.min(1.6, Math.max(0.6, l / Math.max(0.5, w)));
        const boxW = Math.round(130 * Math.min(1.25, ratio));
        const boxD = Math.round(46);
        const depthH = Math.min(34, Math.max(14, t * (unit === 'imperial' ? 4 : 1.5)));
        const x0 = 180 - boxW / 2 - 18;
        const y0 = 76;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Concrete slab isometric blueprint">
            {/* Top face */}
            <polygon
              points={`${x0},${y0} ${x0 + boxW},${y0} ${x0 + boxW + boxD},${y0 - 26} ${x0 + boxD},${y0 - 26}`}
              className={`${fillAccentSoft} ${strokeAccent}`}
              strokeWidth="1.8"
            />
            {/* Front face */}
            <polygon
              points={`${x0},${y0} ${x0 + boxW},${y0} ${x0 + boxW},${y0 + depthH} ${x0},${y0 + depthH}`}
              className={`${fillSlab} ${strokePrimary}`}
              strokeWidth="1.6"
            />
            {/* Right side face */}
            <polygon
              points={`${x0 + boxW},${y0} ${x0 + boxW + boxD},${y0 - 26} ${x0 + boxW + boxD},${y0 - 26 + depthH} ${x0 + boxW},${y0 + depthH}`}
              className={`${fillSlateMid} ${strokePrimary}`}
              strokeWidth="1.6"
            />
            {/* Dimension: Length */}
            <line x1={x0} y1={y0 + depthH + 22} x2={x0 + boxW} y2={y0 + depthH + 22} className={strokeAccent} strokeWidth="1.4" />
            <line x1={x0} y1={y0 + depthH + 14} x2={x0} y2={y0 + depthH + 28} className={strokeAccent} strokeWidth="1.2" />
            <line x1={x0 + boxW} y1={y0 + depthH + 14} x2={x0 + boxW} y2={y0 + depthH + 28} className={strokeAccent} strokeWidth="1.2" />
            <text x={x0 + boxW / 2} y={y0 + depthH + 38} textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              L = {fmt(l, 1)} {lenU}
            </text>
            {/* Dimension: Width */}
            <line x1={x0 + boxW + 10} y1={y0 + depthH + 12} x2={x0 + boxW + boxD + 10} y2={y0 - 14 + depthH} className={strokePrimary} strokeWidth="1.2" />
            <text x={x0 + boxW + boxD + 16} y={y0 + depthH + 4} className={`font-mono text-[11px] font-semibold ${textMain}`}>
              W = {fmt(w, 1)} {lenU}
            </text>
            {/* Dimension: Thickness */}
            <line x1={x0 - 16} y1={y0} x2={x0 - 16} y2={y0 + depthH} className={strokePrimary} strokeWidth="1.3" />
            <line x1={x0 - 22} y1={y0} x2={x0 - 8} y2={y0} className={strokePrimary} strokeWidth="1" />
            <line x1={x0 - 22} y1={y0 + depthH} x2={x0 - 8} y2={y0 + depthH} className={strokePrimary} strokeWidth="1" />
            <text x={x0 - 26} y={y0 + depthH / 2 + 4} textAnchor="end" className={`font-mono text-[11px] font-semibold ${textMain}`}>
              {fmt(t, 1)} {smU}
            </text>
            {/* Plan summary */}
            <text x="180" y="196" textAnchor="middle" className={`font-mono text-[11px] ${textMuted}`}>
              {shape === 'footing' ? 'STRIP FOOTING SECTION' : 'SLAB POUR SECTION'} · {str(data.totalLabel, '')}
            </text>
          </svg>
        );
      }

      case 'rebar-grid': {
        const bx = Math.max(2, num(data.barsX, 8));
        const by = Math.max(2, num(data.barsY, 8));
        const pad = 42;
        const gw = 260;
        const gh = 128;
        const gx0 = 50;
        const gy0 = 32;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Rebar grid blueprint diagram">
            <rect x={gx0} y={gy0} width={gw} height={gh} className={`${fillSlab} ${strokePrimary}`} strokeWidth="2" rx="2" />
            <rect x={gx0 + 10} y={gy0 + 10} width={gw - 20} height={gh - 20} className="fill-none stroke-[#EA580C]/40 dark:stroke-[#F59E0B]/40" strokeDasharray="3 2" strokeWidth="1" />
            {Array.from({ length: bx }).map((_, i) => {
              const x = gx0 + 10 + (i * (gw - 20)) / Math.max(1, bx - 1);
              return <line key={`vx-${i}`} x1={x} y1={gy0 + 10} x2={x} y2={gy0 + gh - 10} className={strokeAccent} strokeWidth="1.6" />;
            })}
            {Array.from({ length: by }).map((_, i) => {
              const y = gy0 + 10 + (i * (gh - 20)) / Math.max(1, by - 1);
              return <line key={`hy-${i}`} x1={gx0 + 10} y1={y} x2={gx0 + gw - 10} y2={y} className={strokePrimary} strokeWidth="1.4" strokeOpacity="0.85" />;
            })}
            <text x={gx0 + gw / 2} y={gy0 - 10} textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.length, 20), 1)} {lenU} ({num(data.actualBarsX, bx)} transverse bars)
            </text>
            <text x={gx0 + gw / 2} y={gy0 + gh + 20} textAnchor="middle" className={`font-mono text-[11px] ${textMuted}`}>
              {num(data.actualBarsY, by)} longitudinal · {num(data.spacingIn, 12)}″ O.C. · #{str(data.barSize, '4')} rebar
            </text>
            <text x={pad - 18} y={gy0 + gh / 2} textAnchor="middle" transform={`rotate(-90 ${pad - 18} ${gy0 + gh / 2})`} className={`font-mono text-[10px] font-semibold ${textMain}`}>
              {fmt(num(data.width, 20), 1)} {lenU}
            </text>
          </svg>
        );
      }

      case 'brick-block': {
        const isCMU = Boolean(data.isCMU);
        const courses = Math.max(2, Math.min(10, num(data.courses, 6)));
        const cols = Math.max(4, Math.min(12, num(data.cols, 8)));
        const x0 = 44;
        const y0 = 28;
        const w = 272;
        const h = 132;
        const rh = h / courses;
        const cw = w / cols;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Masonry wall running bond blueprint">
            <rect x={x0} y={y0} width={w} height={h} className={`${fillSlab} ${strokePrimary}`} strokeWidth="2" />
            {Array.from({ length: courses }).map((_, r) => {
              const y = y0 + r * rh;
              const offset = r % 2 === 1 ? cw / 2 : 0;
              return (
                <g key={`row-${r}`}>
                  <line x1={x0} y1={y} x2={x0 + w} y2={y} className={strokePrimary} strokeWidth="1" />
                  {Array.from({ length: cols + 1 }).map((__, c) => {
                    const lx = x0 + c * cw - offset;
                    if (lx <= x0 + 1 || lx >= x0 + w - 1) return null;
                    return <line key={`col-${r}-${c}`} x1={lx} y1={y} x2={lx} y2={y + rh} className={isCMU ? strokePrimary : strokeAccent} strokeWidth="1.2" />;
                  })}
                </g>
              );
            })}
            <text x="180" y="182" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.wallLength, 20), 1)} {lenU} L × {fmt(num(data.wallHeight, 6), 1)} {lenU} H ({num(data.actualCourses, courses)} courses)
            </text>
            <text x="180" y="198" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              RUNNING BOND {isCMU ? 'CMU BLOCK' : 'BRICK'} ELEVATION · 3/8″ MORTAR JOINT
            </text>
          </svg>
        );
      }

      case 'stair-stringer': {
        const risers = Math.max(2, Math.min(16, num(data.risers, 12)));
        const x0 = 56;
        const yBottom = 162;
        const maxW = 240;
        const maxH = 118;
        const stepW = maxW / Math.max(1, risers - 1);
        const stepH = maxH / risers;
        let pathD = `M ${x0} ${yBottom}`;
        for (let i = 0; i < risers; i++) {
          const cy = yBottom - i * stepH;
          pathD += ` L ${x0 + i * stepW} ${cy - stepH}`;
          if (i < risers - 1) {
            pathD += ` L ${x0 + (i + 1) * stepW} ${cy - stepH}`;
          }
        }
        const topX = x0 + (risers - 1) * stepW;
        const topY = yBottom - risers * stepH;
        // Closed polygon back along stringer throat
        const polyD = `${pathD} L ${topX} ${topY + 26} L ${x0 + 28} ${yBottom} Z`;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Stair stringer side profile blueprint">
            <path d={polyD} className={`${fillAccentSoft} ${strokeAccent}`} strokeWidth="2" strokeLinejoin="miter" />
            <line x1={x0} y1={yBottom} x2={topX} y2={yBottom} className={strokePrimary} strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={topX} y1={topY} x2={topX} y2={yBottom} className={strokePrimary} strokeWidth="1.2" strokeDasharray="4 3" />
            <text x={topX + 8} y={(topY + yBottom) / 2} className={`font-mono text-[10px] font-semibold ${textMain}`}>
              Rise {fmt(num(data.totalRiseIn, 108) * (unit === 'imperial' ? 1 : 2.54), 0)}{smU}
            </text>
            <text x={(x0 + topX) / 2} y={yBottom + 18} textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              Run {fmt((num(data.totalRunIn, 126) / 12) * (unit === 'imperial' ? 1 : 0.3048), 1)} {lenU} ({num(data.actualRisers, risers)} steps)
            </text>
            <text x={x0 + 48} y={topY + 14} className={`font-mono text-[10px] ${textMuted}`}>
              Slope {fmt(num(data.angleDeg, 35), 1)}° · Stringer {fmt(num(data.stringerLenFt, 14) * (unit === 'imperial' ? 1 : 0.3048), 1)} {lenU}
            </text>
          </svg>
        );
      }

      case 'roof-pitch': {
        const pitchRise = num(data.pitchRise, 6);
        const peakY = Math.max(28, 126 - pitchRise * 8.2);
        const leftX = 56;
        const rightX = 304;
        const baseY = 148;
        const midX = 180;
        const ovh = Math.min(24, num(data.overhangFt, 1) * 10);
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Gable roof pitch and rafter triangle blueprint">
            {/* Truss triangle */}
            <polygon points={`${leftX},${baseY} ${rightX},${baseY} ${midX},${peakY}`} className={`${fillAccentSoft} ${strokePrimary}`} strokeWidth="1.6" />
            {/* Rafters with overhang */}
            <line x1={leftX - ovh} y1={baseY + ovh * (pitchRise / 12) * 0.7} x2={midX} y2={peakY} className={strokeAccent} strokeWidth="3.5" strokeLinecap="round" />
            <line x1={rightX + ovh} y1={baseY + ovh * (pitchRise / 12) * 0.7} x2={midX} y2={peakY} className={strokeAccent} strokeWidth="3.5" strokeLinecap="round" />
            {/* Ridge center line */}
            <line x1={midX} y1={peakY} x2={midX} y2={baseY} className={strokePrimary} strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Pitch triangle icon */}
            <polyline points={`${midX - 54},${peakY + 40} ${midX - 24},${peakY + 40} ${midX - 24},${peakY + 40 - pitchRise * 2}`} className={`fill-none ${strokePrimary}`} strokeWidth="1.2" />
            <text x={midX + 6} y={(peakY + baseY) / 2 + 4} className={`font-mono text-[10px] font-semibold ${textMain}`}>
              Rise {fmt(num(data.ridgeRiseFt, 6) * (unit === 'imperial' ? 1 : 0.3048), 1)} {lenU}
            </text>
            <text x="180" y="170" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textMain}`}>
              Span {fmt(num(data.spanFt, 24) * (unit === 'imperial' ? 1 : 0.3048), 1)} {lenU}
            </text>
            <text x="180" y="192" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {pitchRise}/12 Pitch ({fmt(num(data.angleDeg, 26.6), 1)}°) · Rafter {fmt(num(data.rafterLenFt, 14) * (unit === 'imperial' ? 1 : 0.3048), 1)} {lenU}
            </text>
          </svg>
        );
      }

      case 'deck-boards': {
        const rows = Math.max(4, Math.min(18, num(data.rows, 12)));
        const joists = Math.max(3, Math.min(12, num(data.joists, 7)));
        const x0 = 50;
        const y0 = 32;
        const w = 260;
        const h = 122;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Deck boards and joists plan blueprint">
            <rect x={x0} y={y0} width={w} height={h} className={`${fillSlab} ${strokePrimary}`} strokeWidth="2" />
            {/* Joists underneath */}
            {Array.from({ length: joists }).map((_, i) => {
              const x = x0 + (i * w) / Math.max(1, joists - 1);
              return <line key={`j-${i}`} x1={x} y1={y0} x2={x} y2={y0 + h} className={strokePrimary} strokeWidth="1.2" strokeDasharray="3 3" strokeOpacity="0.65" />;
            })}
            {/* Deck boards */}
            {Array.from({ length: rows }).map((_, i) => {
              const y = y0 + (i * h) / rows;
              return <line key={`b-${i}`} x1={x0} y1={y} x2={x0 + w} y2={y} className={strokeAccent} strokeWidth="1.3" />;
            })}
            <text x="180" y="176" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.length, 16), 1)} {lenU} (boards) × {fmt(num(data.width, 12), 1)} {lenU} (joist span)
            </text>
            <text x="180" y="194" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              {num(data.actualRows, rows)} BOARD ROWS · {num(data.actualJoists, joists)} JOISTS (DASHED)
            </text>
          </svg>
        );
      }

      case 'fence-post': {
        const bays = Math.max(2, Math.min(6, num(data.bays, 4)));
        const rails = Math.max(2, Math.min(4, num(data.railsPerBay, 3)));
        const x0 = 42;
        const groundY = 148;
        const postTopY = 58;
        const totalW = 276;
        const bayW = totalW / bays;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Fence post and rail elevation blueprint">
            {/* Ground line */}
            <line x1="22" y1={groundY} x2="338" y2={groundY} className={strokePrimary} strokeWidth="1.5" strokeDasharray="5 3" />
            {/* Rails */}
            {Array.from({ length: rails }).map((_, r) => {
              const ry = postTopY + 14 + (r * (groundY - postTopY - 28)) / Math.max(1, rails - 1);
              return <rect key={`rail-${r}`} x={x0} y={ry} width={totalW} height="6" className={fillAccentSoft} stroke="#EA580C" strokeWidth="1.1" />;
            })}
            {/* Posts + concrete footings */}
            {Array.from({ length: bays + 1 }).map((_, i) => {
              const px = x0 + i * bayW;
              return (
                <g key={`post-${i}`}>
                  <rect x={px - 6} y={groundY} width="12" height="24" className={`${fillSlateMid} ${strokePrimary}`} strokeWidth="1" rx="1" />
                  <rect x={px - 3.5} y={postTopY} width="7" height={groundY - postTopY + 18} className={fillSlab} stroke="#0F172A" strokeWidth="1.3" />
                </g>
              );
            })}
            <text x="180" y="38" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {num(data.actualBays, bays)} bays @ {num(data.bayFt, 8)} ft spacing · {rails} rails/bay
            </text>
            <text x="180" y="194" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              POST HOLE FOOTINGS SHOWN BELOW GRADE LINE
            </text>
          </svg>
        );
      }

      case 'tile-grout': {
        const cols = Math.max(3, Math.min(12, num(data.cols, 8)));
        const rows = Math.max(3, Math.min(10, num(data.rows, 6)));
        const x0 = 56;
        const y0 = 28;
        const w = 248;
        const h = 128;
        const cw = w / cols;
        const rh = h / rows;
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Tile layout grid blueprint">
            <rect x={x0} y={y0} width={w} height={h} className={`${fillAccentSoft} ${strokePrimary}`} strokeWidth="2" />
            {Array.from({ length: cols - 1 }).map((_, i) => (
              <line key={`tc-${i}`} x1={x0 + (i + 1) * cw} y1={y0} x2={x0 + (i + 1) * cw} y2={y0 + h} className={strokeAccent} strokeWidth="1.2" />
            ))}
            {Array.from({ length: rows - 1 }).map((_, i) => (
              <line key={`tr-${i}`} x1={x0} y1={y0 + (i + 1) * rh} x2={x0 + w} y2={y0 + (i + 1) * rh} className={strokeAccent} strokeWidth="1.2" />
            ))}
            <text x="180" y="178" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.length, 12), 1)} {lenU} × {fmt(num(data.width, 10), 1)} {lenU}
            </text>
            <text x="180" y="196" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              TILE FORMAT: {num(data.tileWIn, 12)}″ × {num(data.tileLIn, 12)}″ GRID LAYOUT
            </text>
          </svg>
        );
      }

      case 'drywall': {
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Room wall elevation blueprint for drywall">
            {/* Unfolded 4 walls strip */}
            <rect x="34" y="46" width="292" height="104" className={`${fillSlab} ${strokePrimary}`} strokeWidth="1.8" />
            <line x1="112" y1="46" x2="112" y2="150" className={strokePrimary} strokeWidth="1.2" strokeDasharray="3 2" />
            <line x1="180" y1="46" x2="180" y2="150" className={strokePrimary} strokeWidth="1.2" strokeDasharray="3 2" />
            <line x1="258" y1="46" x2="258" y2="150" className={strokePrimary} strokeWidth="1.2" strokeDasharray="3 2" />
            {/* Horizontal sheet seam */}
            <line x1="34" y1="98" x2="326" y2="98" className={strokeAccent} strokeWidth="1.4" strokeDasharray="6 3" />
            {/* Door cutout */}
            {num(data.doors, 1) > 0 && <rect x="62" y="84" width="24" height="66" className="fill-[#F8FAFC] dark:fill-[#0B1120] stroke-[#EA580C] dark:stroke-[#F59E0B]" strokeWidth="1.5" />}
            {/* Window cutout */}
            {num(data.windows, 2) > 0 && <rect x="206" y="72" width="32" height="36" className="fill-[#F8FAFC] dark:fill-[#0B1120] stroke-[#EA580C] dark:stroke-[#F59E0B]" strokeWidth="1.5" />}
            <text x="180" y="34" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.roomLength, 14), 1)} × {fmt(num(data.roomWidth, 12), 1)} {lenU} · H = {fmt(num(data.wallHeight, 8), 1)} {lenU}
            </text>
            <text x="180" y="176" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              {data.includeCeiling ? 'WALLS + CEILING INCLUDED' : 'WALLS ONLY'} · {num(data.doors, 1)} DOORS · {num(data.windows, 2)} WINDOWS
            </text>
          </svg>
        );
      }

      case 'gravel-mulch':
      case 'topsoil-sod':
      case 'asphalt': {
        const l = num(data.length, 20);
        const w = num(data.width, 12);
        const d = num(data.depth, 4);
        const isAsphalt = slug === 'asphalt';
        const isLawn = slug === 'topsoil-sod';
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Material cross-section depth diagram">
            {/* Compacted subgrade */}
            <rect x="42" y="114" width="276" height="36" className={`${fillSlateMid} ${strokePrimary}`} strokeWidth="1.4" />
            <text x="180" y="136" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              {isAsphalt ? '6 IN COMPACTED GRAVEL SUB-BASE' : 'COMPACTED NATIVE SUBGRADE'}
            </text>
            {/* Active material layer */}
            <rect x="42" y="68" width="276" height="46" className={`${isAsphalt ? 'fill-[#1E293B] dark:fill-[#0F172A]' : isLawn ? 'fill-emerald-600/20 dark:fill-emerald-500/20' : fillAccentSoft} ${strokeAccent}`} strokeWidth="2" />
            <text x="180" y="95" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${isAsphalt ? 'fill-white' : textAccent}`}>
              {isAsphalt ? 'HOT-MIX ASPHALT LIFT' : isLawn ? 'SCREENED TOPSOIL + SOD' : str(data.label, 'AGGREGATE LAYER').toUpperCase()}
            </text>
            {/* Depth indicator */}
            <line x1="330" y1="68" x2="330" y2="114" className={strokeAccent} strokeWidth="1.5" />
            <text x="330" y="56" textAnchor="end" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              Depth {fmt(d, 1)} {smU}
            </text>
            <text x="180" y="178" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textMain}`}>
              Footprint: {fmt(l, 1)} {lenU} × {fmt(w, 1)} {lenU}
            </text>
          </svg>
        );
      }

      case 'board-feet': {
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Lumber board cross-section blueprint">
            <polygon points="62,102 248,60 302,88 116,130" className={`${fillAccentSoft} ${strokeAccent}`} strokeWidth="1.8" />
            <polygon points="62,102 116,130 116,158 62,130" className={`${fillSlab} ${strokePrimary}`} strokeWidth="1.8" />
            <polygon points="116,130 302,88 302,116 116,158" className={`${fillSlateMid} ${strokePrimary}`} strokeWidth="1.6" />
            <text x="180" y="42" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.thickIn, 2), 2)}″ T × {fmt(num(data.widIn, 6), 1)}″ W × {fmt(num(data.lenFt, 12), 1)} ft L
            </text>
            <text x="180" y="188" textAnchor="middle" className={`font-mono text-[11px] ${textMuted}`}>
              {num(data.qty, 10)} BOARDS · {fmt(num(data.bfPerBoard, 12), 2)} BOARD FT / PIECE
            </text>
          </svg>
        );
      }

      case 'paint-coverage': {
        const coats = num(data.coats, 2);
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Wall paint coverage blueprint">
            <rect x="70" y="38" width="220" height="114" className={`${fillSlab} ${strokePrimary}`} strokeWidth="1.8" />
            <rect x="70" y="38" width="150" height="114" className={`${fillAccentSoft} ${strokeAccent}`} strokeWidth="1.4" />
            <line x1="220" y1="38" x2="220" y2="152" className={strokeAccent} strokeWidth="2.5" />
            <text x="145" y="99" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {coats} COAT{coats > 1 ? 'S' : ''}
            </text>
            <text x="255" y="99" textAnchor="middle" className={`font-mono text-[10px] ${textMuted}`}>
              {data.includePrimer ? 'PRIMER' : 'BASE'}
            </text>
            <text x="180" y="180" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textMain}`}>
              {fmt(num(data.netSqFt, 400), 0)} sq ft paintable wall area
            </text>
          </svg>
        );
      }

      default: {
        // cubic-yards volume cube
        return (
          <svg viewBox="0 0 360 210" className="w-full h-auto" role="img" aria-label="Cubic yard volume diagram">
            <polygon points="122,74 180,44 238,74 180,104" className={`${fillAccentSoft} ${strokeAccent}`} strokeWidth="1.8" />
            <polygon points="122,74 180,104 180,162 122,132" className={`${fillSlab} ${strokePrimary}`} strokeWidth="1.6" />
            <polygon points="238,74 180,104 180,162 238,132" className={`${fillSlateMid} ${strokePrimary}`} strokeWidth="1.6" />
            <text x="180" y="186" textAnchor="middle" className={`font-mono text-[11px] font-semibold ${textAccent}`}>
              {fmt(num(data.cuYd, 1), 2)} yd³ = {fmt(num(data.cuM, 0.76), 2)} m³
            </text>
          </svg>
        );
      }
    }
  };

  return (
    <div className="blueprint-grid rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white/80 dark:bg-slate-900/70 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Live 2D Blueprint Diagram
        </span>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          {unit === 'imperial' ? 'IMPERIAL (FT / IN)' : 'METRIC (M / CM)'}
        </span>
      </div>
      {renderDiagram()}
    </div>
  );
}
