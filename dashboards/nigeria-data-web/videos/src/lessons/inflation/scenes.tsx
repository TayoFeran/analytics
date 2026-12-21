// The seven scenes of lesson 1, in script order (videos/lessons/inflation/script.md).
// Each scene draws in a STAGE-sized SVG and times its animations to the narration's sentences.
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { naira } from "../../../../src/lib/format";
import { C, STAGE } from "../../theme";
import { cues, fadeIn, type SceneTiming, tween, within } from "../../timing";
import { LATEST, JULY_2025, PEAK, RICE, SERIES } from "./data";

type SceneProps = { scene: SceneTiming };

const pct = (rate: number) => `${(rate * 100).toFixed(1)}%`;

function Stage({ children }: { children: React.ReactNode }) {
	return (
		<svg width={STAGE.width} height={STAGE.height} viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} style={{ overflow: "visible" }}>
			{children}
		</svg>
	);
}

// --- 1. The question: inflation fell, so why are prices still rising? ----------------------

export function Question({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0, s1] = cues(scene, fps);

	const box = { l: 110, r: 1460, t: 70, b: 560 };
	const n = SERIES.length;
	const x = (i: number) => box.l + (i / (n - 1)) * (box.r - box.l);
	const y = (rate: number) => box.b - (rate / 0.4) * (box.b - box.t);
	const path = SERIES.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.rate).toFixed(1)}`).join(" ");

	const drawEnd = s0 + fps * 5;
	const drawn = tween(frame, s0 + 6, drawEnd, 0, 1);
	const peakI = SERIES.findIndex((p) => p.month === "2024-12");
	const peakAt = s0 + 6 + (peakI / (n - 1)) * (drawEnd - s0 - 6);
	const chart = tween(frame, s1, s1 + 15, 1, 0.1);
	const question = fadeIn(frame, s1 + 6, 15);
	const tags = ["Rice", "Garri", "Bread", "Transport"];

	return (
		<Stage>
			<g opacity={chart}>
				<text x={box.l} y={30} fontSize={34} fontWeight={700} fill={C.ink}>
					Inflation in Nigeria: how much prices rose over 12 months
				</text>
				{[0, 0.1, 0.2, 0.3, 0.4].map((v) => (
					<g key={v}>
						<line x1={box.l} x2={box.r} y1={y(v)} y2={y(v)} stroke={C.line} strokeWidth={2} />
						<text x={box.l - 18} y={y(v) + 10} fontSize={28} fill={C.muted} textAnchor="end">
							{v * 100}%
						</text>
					</g>
				))}
				{SERIES.map((p, i) =>
					p.month.endsWith("-01") ? (
						<text key={p.month} x={x(i)} y={box.b + 44} fontSize={28} fill={C.muted} textAnchor="middle">
							{p.month.slice(0, 4)}
						</text>
					) : null,
				)}
				<path d={path} fill="none" stroke={C.ink} strokeWidth={7} strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - drawn} />
				<g opacity={fadeIn(frame, peakAt)}>
					<circle cx={x(peakI)} cy={y(PEAK)} r={13} fill={C.worse} />
					<text x={x(peakI)} y={y(PEAK) - 30} fontSize={44} fontWeight={800} fill={C.worse} textAnchor="middle">
						{pct(PEAK)}
					</text>
					<text x={x(peakI) + 28} y={y(PEAK) + 12} fontSize={28} fill={C.muted}>
						Dec 2024
					</text>
				</g>
				<g opacity={fadeIn(frame, drawEnd)}>
					<circle cx={x(n - 1)} cy={y(LATEST)} r={13} fill={C.better} />
					<text x={x(n - 1) + 26} y={y(LATEST) + 4} fontSize={44} fontWeight={800} fill={C.better}>
						{pct(LATEST)}
					</text>
					<text x={x(n - 1) + 26} y={y(LATEST) + 42} fontSize={28} fill={C.muted}>
						Jul 2026
					</text>
				</g>
			</g>
			<g opacity={question}>
				{tags.map((t, i) => {
					const cx = 240 + i * 400;
					const lift = tween(frame, s1 + 10 + i * 6, s1 + 40 + i * 6, 0, -40);
					return (
						<g key={t} transform={`translate(${cx}, ${470 + lift})`}>
							<rect x={-170} y={-60} width={340} height={120} rx={20} fill={C.card} stroke={C.line} strokeWidth={3} />
							<text x={-140} y={16} fontSize={44} fontWeight={700} fill={C.text}>
								{t}
							</text>
							<text x={128} y={18} fontSize={48} fill={C.worse} textAnchor="middle">
								▲
							</text>
						</g>
					);
				})}
				<text x={STAGE.width / 2} y={300} fontSize={300} fontWeight={800} fill={C.gold} textAnchor="middle">
					?
				</text>
			</g>
		</Stage>
	);
}

// --- 2. What inflation measures: how fast, not how high ------------------------------------

export function Measures({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0, s1] = cues(scene, fps);
	const pop = spring({ frame: frame - s1, fps, config: { damping: 14 } });

	const card = (x: number, kicker: string, big: string, icon: React.ReactNode, opacity: number, highlight: number) => (
		<g transform={`translate(${x}, 70)`} opacity={opacity}>
			<rect width={720} height={460} rx={28} fill={C.card} stroke={highlight ? C.gold : C.line} strokeWidth={highlight ? 8 : 3} />
			<text x={50} y={80} fontSize={36} fontWeight={700} fill={C.muted}>
				{kicker}
			</text>
			<text x={50} y={150} fontSize={52} fontWeight={800} fill={C.ink}>
				{big}
			</text>
			<g transform="translate(50, 200)">{icon}</g>
		</g>
	);

	const levelIcon = (
		<g>
			{[90, 150, 210].map((h, i) => (
				<rect key={h} x={i * 110} y={220 - h} width={80} height={h} rx={8} fill={C.grey} />
			))}
			<text x={380} y={170} fontSize={110} fontWeight={800} fill={C.grey}>
				₦
			</text>
		</g>
	);
	const speedIcon = (
		<g>
			<path d="M 0 210 C 160 200, 260 120, 380 30" fill="none" stroke={C.gold} strokeWidth={14} strokeLinecap="round" />
			<path d="M 340 20 L 395 20 L 390 75" fill="none" stroke={C.gold} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
			{[0, 1, 2].map((i) => (
				<line key={i} x1={440} x2={600} y1={90 + i * 45} y2={90 + i * 45} stroke={C.track} strokeWidth={12} strokeLinecap="round" />
			))}
		</g>
	);

	return (
		<Stage>
			{card(60, "Price level", "How high prices are", levelIcon, fadeIn(frame, s0, 15) * (frame >= s1 ? tween(frame, s1, s1 + 15, 1, 0.45) : 1), 0)}
			<g opacity={fadeIn(frame, s0 + 25)}>
				<rect x={60} y={560} width={720} height={70} rx={14} fill="#fbeaea" />
				<text x={420} y={608} fontSize={34} fontWeight={700} fill={C.worse} textAnchor="middle">
					Not what inflation measures
				</text>
			</g>
			<g transform={`translate(${900 + 360}, ${300}) scale(${0.9 + 0.1 * pop}) translate(${-900 - 360}, ${-300})`}>
				{card(900, "Inflation", "How fast prices rise", speedIcon, fadeIn(frame, s1, 15), 1)}
			</g>
			<g opacity={fadeIn(frame, s1 + 30)}>
				<text x={1260} y={608} fontSize={34} fontWeight={700} fill={C.goldText} textAnchor="middle">
					Same things, compared with a year before
				</text>
			</g>
		</Stage>
	);
}

// --- 3. The bus: slower, but still moving forward ------------------------------------------

function Gauge({ speed, cx, cy, r }: { speed: number; cx: number; cy: number; r: number }) {
	// 0 km/h at bottom left, 120 at bottom right, sweeping clockwise over the top
	const angle = (v: number) => ((225 - (v / 120) * 270) * Math.PI) / 180;
	const at = (v: number, rr: number) => [cx + rr * Math.cos(angle(v)), cy - rr * Math.sin(angle(v))];
	const arc = (to: number) => {
		const [ax, ay] = at(0, r);
		const [bx, by] = at(to, r);
		return `M ${ax} ${ay} A ${r} ${r} 0 ${(to / 120) * 270 > 180 ? 1 : 0} 1 ${bx} ${by}`;
	};
	const [nx, ny] = at(speed, r - 28);
	return (
		<g>
			<path d={arc(120)} fill="none" stroke={C.track} strokeWidth={28} strokeLinecap="round" />
			<path d={arc(speed)} fill="none" stroke={C.gold} strokeWidth={28} strokeLinecap="round" />
			{[0, 20, 40, 60, 80, 100, 120].map((v) => {
				const [tx, ty] = at(v, r + 48);
				return (
					<text key={v} x={tx} y={ty + 10} fontSize={28} fill={C.muted} textAnchor="middle">
						{v}
					</text>
				);
			})}
			<line x1={cx} y1={cy} x2={nx} y2={ny} stroke={C.ink} strokeWidth={10} strokeLinecap="round" />
			<circle cx={cx} cy={cy} r={18} fill={C.ink} />
			<text x={cx} y={cy + 88} fontSize={72} fontWeight={800} fill={C.ink} textAnchor="middle">
				{Math.round(speed)}
			</text>
			<text x={cx} y={cy + 128} fontSize={30} fontWeight={600} fill={C.muted} textAnchor="middle">
				km/h
			</text>
		</g>
	);
}

function Danfo({ x, y, wheelTurn }: { x: number; y: number; wheelTurn: number }) {
	const wheel = (cx: number) => (
		<g transform={`translate(${cx}, 170) rotate(${wheelTurn})`}>
			<circle r={44} fill="#222" />
			<circle r={18} fill="#9aa5a0" />
			{[0, 60, 120].map((a) => (
				<line key={a} x1={0} y1={0} x2={0} y2={34} stroke="#9aa5a0" strokeWidth={6} transform={`rotate(${a})`} />
			))}
		</g>
	);
	return (
		<g transform={`translate(${x}, ${y})`}>
			<rect x={0} y={0} width={540} height={175} rx={26} fill="#F2C230" />
			<rect x={0} y={118} width={540} height={10} fill="#1d1d1d" />
			<rect x={0} y={136} width={540} height={10} fill="#1d1d1d" />
			{[0, 1, 2, 3].map((i) => (
				<rect key={i} x={30 + i * 100} y={22} width={84} height={62} rx={8} fill="#cfe3f0" />
			))}
			<rect x={440} y={22} width={78} height={88} rx={8} fill="#cfe3f0" />
			{wheel(110)}
			{wheel(430)}
		</g>
	);
}

export function Bus({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0, , s2] = cues(scene, fps);
	const brake = s0 + Math.round(fps * 1.6);
	const speedAt = (f: number) => tween(f, brake, brake + fps * 2.5, 100, 60);
	// Distance is the sum of the speed so far, so the road keeps scrolling after the bus slows
	let distance = 0;
	for (let f = 0; f < frame; f++) distance += speedAt(f) * 0.32;
	const speed = speedAt(frame);
	const roadTop = 545;

	return (
		<Stage>
			{[0, 1, 2, 3, 4, 5].map((i) => {
				const px = ((i * 420 - distance * 0.6) % 2520 + 2520) % 2520 - 200;
				return <rect key={i} x={px} y={300} width={16} height={roadTop - 300} fill={C.grey} rx={4} />;
			})}
			<rect x={-120} y={roadTop} width={STAGE.width + 240} height={150} fill="#3b4a44" />
			{Array.from({ length: 16 }, (_, i) => {
				const px = ((i * 140 - distance) % 2240 + 2240) % 2240 - 200;
				return <rect key={i} x={px} y={roadTop + 68} width={80} height={12} fill="#f3f6f4" rx={4} />;
			})}
			<Danfo x={110} y={roadTop - 205} wheelTurn={distance * 1.3} />
			<Gauge speed={speed} cx={1350} cy={250} r={170} />
			<g opacity={fadeIn(frame, s2, 15)}>
				<rect x={1110} y={430} width={480} height={74} rx={16} fill={C.gold} />
				<text x={1350} y={480} fontSize={36} fontWeight={800} fill={C.ink} textAnchor="middle">
					Speed = inflation
				</text>
			</g>
			<g opacity={fadeIn(frame, s2 + 20, 15)}>
				<text x={110} y={90} fontSize={40} fontWeight={800} fill={C.ink}>
					Distance covered = price level
				</text>
				<text x={110} y={145} fontSize={34} fill={C.muted}>
					still going up, just more slowly
				</text>
				<path d="M 110 190 L 760 190" stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
				<path d="M 730 172 L 765 190 L 730 208" fill="none" stroke={C.ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
			</g>
		</Stage>
	);
}

// --- 4. A bag of rice: the price still rose ------------------------------------------------

function RiceBag({ price }: { price: number }) {
	return (
		<g>
			<path d="M 60 120 Q 40 110 70 70 L 110 40 L 290 40 L 330 70 Q 360 110 340 120 L 370 470 Q 370 520 320 520 L 80 520 Q 30 520 30 470 Z" fill="#efe3c8" stroke="#b99d63" strokeWidth={6} />
			<path d="M 100 40 Q 200 10 300 40" fill="none" stroke="#b99d63" strokeWidth={8} />
			<rect x={90} y={230} width={220} height={130} rx={12} fill="#fff8e8" stroke="#b99d63" strokeWidth={4} />
			<text x={200} y={318} fontSize={64} fontWeight={800} fill={C.worse} textAnchor="middle">
				RICE
			</text>
			<g transform="translate(250, 400) rotate(-6)">
				<rect x={0} y={0} width={290} height={110} rx={16} fill={C.gold} />
				<circle cx={28} cy={55} r={10} fill={C.canvas} />
				<text x={160} y={74} fontSize={52} fontWeight={800} fill={C.ink} textAnchor="middle">
					{naira(price)}
				</text>
			</g>
		</g>
	);
}

export function Rice({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0, , , s3] = cues(scene, fps);
	// The new price appears as it is spoken, late in each sentence
	const rise1 = within(scene, 1, 0.55, fps);
	const rise2 = within(scene, 2, 0.6, fps);
	const price = frame < rise2 ? tween(frame, rise1, rise1 + 30, RICE[0], RICE[1]) : tween(frame, rise2, rise2 + 30, RICE[1], RICE[2]);

	const base = 600;
	const h = (v: number) => (v / 15000) * 520;
	const bars = [
		{ x: 700, label: "July 2024", show: s0 + 10 },
		{ x: 1010, label: "July 2025", show: rise1 },
		{ x: 1320, label: "July 2026", show: rise2 },
	];
	const steps = [
		{ text: `+${pct(JULY_2025)}`, between: 0, show: rise1 + 20 },
		{ text: `+${pct(LATEST)}`, between: 1, show: rise2 + 20 },
	];
	const end = fadeIn(frame, s3, 15);

	return (
		<Stage>
			<g transform="translate(40, 80)">
				<RiceBag price={Math.round(price)} />
			</g>
			<line x1={660} x2={1620} y1={base} y2={base} stroke={C.line} strokeWidth={4} />
			{bars.map((b, i) => {
				const grow = tween(frame, b.show, b.show + 24, 0, 1);
				// Dark: last year's price. Gold: this year's rise on top of it.
				const total = h(RICE[i]) * grow;
				const old = i ? Math.min(h(RICE[i - 1]), total) : total;
				return (
					<g key={b.label} opacity={grow > 0 ? 1 : 0}>
						<rect x={b.x} y={base - old} width={200} height={old} fill={C.ink} />
						<rect x={b.x} y={base - total} width={200} height={total - old} fill={C.gold} />
						<text x={b.x + 100} y={base - total - 20} fontSize={40} fontWeight={800} fill={C.ink} textAnchor="middle" opacity={fadeIn(frame, b.show + 18)}>
							{naira(RICE[i])}
						</text>
						<text x={b.x + 100} y={base + 50} fontSize={32} fill={C.muted} textAnchor="middle">
							{b.label}
						</text>
					</g>
				);
			})}
			{steps.map((s) => {
				const scale = 1 + 0.15 * end;
				const cx = bars[s.between + 1].x + 100;
				const cy = base - h(RICE[s.between + 1]) - 105;
				return (
					<g key={s.text} opacity={fadeIn(frame, s.show)} transform={`translate(${cx}, ${cy}) scale(${scale})`}>
						<rect x={-95} y={-36} width={190} height={64} rx={32} fill="#fbeaea" />
						<text x={0} y={10} fontSize={34} fontWeight={800} fill={C.worse} textAnchor="middle">
							{s.text}
						</text>
					</g>
				);
			})}
			<g opacity={end}>
				<text x={40} y={50} fontSize={42} fontWeight={800} fill={C.ink}>
					A smaller rise, but still a rise
				</text>
			</g>
		</Stage>
	);
}

// --- 5. Falling prices would need deflation ------------------------------------------------

export function Deflation({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0, s1, s2] = cues(scene, fps);
	const left = 140;
	const right = 1540;
	const x = (rate: number) => left + ((rate + 0.1) / 0.5) * (right - left);
	const lineY = 330;
	const zeroPulse = 1 + 0.25 * Math.max(0, Math.sin(((frame - s0) / fps) * Math.PI * 2)) * (frame > s0 && frame < s1 ? 1 : 0);

	return (
		<Stage>
			<rect x={left} y={lineY - 70} width={x(0) - left} height={140} fill="#fbeaea" opacity={fadeIn(frame, s1, 15)} />
			<rect x={x(0)} y={lineY - 70} width={right - x(0)} height={140} fill={C.track} opacity={fadeIn(frame, s0, 15)} />
			<line x1={left} x2={right} y1={lineY} y2={lineY} stroke={C.ink} strokeWidth={6} />
			{[-0.1, 0, 0.1, 0.2, 0.3, 0.4].map((v) => (
				<g key={v}>
					<line x1={x(v)} x2={x(v)} y1={lineY - 18} y2={lineY + 18} stroke={C.ink} strokeWidth={v === 0 ? 8 : 4} />
					<text x={x(v)} y={lineY + 70} fontSize={v === 0 ? 40 : 32} fontWeight={v === 0 ? 800 : 400} fill={C.muted} textAnchor="middle">
						{Math.round(v * 100)}%
					</text>
				</g>
			))}
			<circle cx={x(0)} cy={lineY} r={16 * zeroPulse} fill={C.ink} />
			<g opacity={fadeIn(frame, s0 + 10, 15)}>
				<text x={(x(0) + right) / 2} y={lineY - 100} fontSize={38} fontWeight={800} fill={C.ink} textAnchor="middle">
					Above 0: inflation, prices rise
				</text>
				<path d={`M ${x(LATEST)} ${lineY - 22} l -18 -30 l 36 0 Z`} fill={C.gold} />
				<text x={x(LATEST)} y={lineY + 140} fontSize={32} fontWeight={700} fill={C.goldText} textAnchor="middle">
					Nigeria, July 2026: {pct(LATEST)}
				</text>
			</g>
			<g opacity={fadeIn(frame, s1, 15)}>
				<text x={(left + x(0)) / 2} y={lineY - 130} fontSize={38} fontWeight={800} fill={C.worse} textAnchor="middle">
					Below 0: deflation
				</text>
				<text x={(left + x(0)) / 2} y={lineY - 88} fontSize={30} fill={C.worse} textAnchor="middle">
					prices fall
				</text>
			</g>
			<g opacity={fadeIn(frame, s2, 15)}>
				<rect x={left} y={540} width={720} height={100} rx={18} fill={C.card} stroke={C.worse} strokeWidth={4} />
				<text x={left + 360} y={603} fontSize={36} fontWeight={700} fill={C.worse} textAnchor="middle">
					Rare, and usually a sign of trouble
				</text>
			</g>
		</Stage>
	);
}

// --- 6. The better question: is my income rising faster than prices? ---------------------

export function BetterQuestion({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0, s1, s2] = cues(scene, fps);
	const strike = tween(frame, s1 - 6, s1 + 10, 0, 1);
	const grow = tween(frame, s1 + 15, s1 + fps * 2.5, 0, 1);
	const barX = 380;
	const full = 1150;
	const prices = 0.6 * full * grow;
	const income = 0.82 * full * grow;
	const gap = fadeIn(frame, s2, 15);

	return (
		<Stage>
			<g opacity={fadeIn(frame, s0, 15) * (1 - 0.5 * strike)}>
				<rect x={60} y={20} width={680} height={110} rx={22} fill={C.card} stroke={C.line} strokeWidth={3} />
				<text x={400} y={90} fontSize={42} fontWeight={700} fill={C.muted} textAnchor="middle">
					Are prices falling?
				</text>
				<line x1={110} x2={110 + 580 * strike} y1={78} y2={78} stroke={C.worse} strokeWidth={8} strokeLinecap="round" />
			</g>
			<g opacity={fadeIn(frame, s1, 15)}>
				<rect x={800} y={20} width={820} height={110} rx={22} fill={C.card} stroke={C.gold} strokeWidth={8} />
				<text x={1210} y={90} fontSize={40} fontWeight={800} fill={C.ink} textAnchor="middle">
					Is my income rising faster?
				</text>
			</g>
			<g opacity={fadeIn(frame, s1 + 10, 15)}>
				<text x={barX - 30} y={290} fontSize={40} fontWeight={700} fill={C.text} textAnchor="end">
					Prices
				</text>
				<rect x={barX} y={245} width={full} height={70} rx={12} fill={C.track} />
				<rect x={barX} y={245} width={prices} height={70} rx={12} fill={C.worse} />
				<text x={barX - 30} y={460} fontSize={40} fontWeight={700} fill={C.text} textAnchor="end">
					Your income
				</text>
				<rect x={barX} y={415} width={full} height={70} rx={12} fill={C.track} />
				<rect x={barX} y={415} width={income} height={70} rx={12} fill={C.ink} />
				<g opacity={gap}>
					<rect x={barX + prices} y={415} width={income - prices} height={70} fill={C.better} />
					<line x1={barX + prices} x2={barX + prices} y1={230} y2={500} stroke={C.better} strokeWidth={4} strokeDasharray="10 8" />
					<text x={barX + (prices + income) / 2} y={560} fontSize={40} fontWeight={800} fill={C.better} textAnchor="middle">
						Better off
					</text>
				</g>
			</g>
		</Stage>
	);
}

// --- 7. Close --------------------------------------------------------------------------------

export function Close({ scene }: SceneProps) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const [s0] = cues(scene, fps);
	const rise = interpolate(fadeIn(frame, s0, 18), [0, 1], [30, 0]);
	return (
		<Stage>
			<g opacity={fadeIn(frame, s0, 18)} transform={`translate(0, ${rise})`}>
				<text x={STAGE.width / 2} y={270} fontSize={150} fontWeight={800} fill={C.ink} textAnchor="middle">
					OpenPurse
				</text>
				<text x={STAGE.width / 2} y={370} fontSize={60} fontWeight={700} fill={C.goldText} textAnchor="middle">
					openpurse.pages.dev
				</text>
			</g>
			<text x={STAGE.width / 2} y={520} fontSize={32} fill={C.muted} textAnchor="middle" opacity={fadeIn(frame, s0 + 15, 18)}>
				Source: World Bank, from NBS data
			</text>
		</Stage>
	);
}
