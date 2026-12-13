// The site's colours and font, so the videos look like OpenPurse.
import { COLOURS } from "../../src/lib/ui";

export const C = {
	...COLOURS,
	canvas: "#f3f6f4",
	card: "#ffffff",
	text: "#14231d",
	muted: "#5e6e67",
	line: "#e3e9e6",
	track: "#edf2ef",
	side2: "#1b5a45",
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// Scenes draw in an SVG of this size: the space between the header and the captions
export const STAGE = { width: 1680, height: 700 };
