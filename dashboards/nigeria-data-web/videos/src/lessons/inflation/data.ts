// The inflation figures shown on screen, from the site's own export (export_site_data.py).
import rows from "../../../../src/data/economy_month.json";

interface Row {
	month_date: string;
	inflation_yoy: number | null;
}

const data = rows as Row[];

function rateIn(month: string): number {
	const row = data.find((r) => r.month_date.startsWith(month));
	if (!row || row.inflation_yoy == null) throw new Error(`No inflation for ${month} in economy_month.json`);
	return row.inflation_yoy;
}

export const PEAK = rateIn("2024-12");
export const JULY_2025 = rateIn("2025-07");
export const LATEST = rateIn("2026-07");

// The narration speaks these numbers, so stop the render if the data no longer matches the script
const spoken: [string, number, number][] = [
	["December 2024", PEAK, 34.8],
	["July 2025", JULY_2025, 24.9],
	["July 2026", LATEST, 15.4],
];
for (const [month, rate, said] of spoken) {
	if (Math.round(rate * 1000) / 10 !== said) {
		throw new Error(`Inflation for ${month} is now ${(rate * 100).toFixed(2)}%, but the script says ${said}%. Update the script.`);
	}
}

/** Monthly inflation from January 2023 to July 2026, for the opening chart. */
export const SERIES = data
	.filter((r) => r.month_date >= "2023-01" && r.month_date < "2026-08" && r.inflation_yoy != null)
	.map((r) => ({ month: r.month_date.slice(0, 7), rate: r.inflation_yoy as number }));

/** A ₦10,000 bag of rice whose price rises with inflation: July 2024, 2025 and 2026. */
export const RICE = [10000, 10000 * (1 + JULY_2025), 10000 * (1 + JULY_2025) * (1 + LATEST)].map(Math.round);
