// timings.json is written by narrate.py: how long each scene's narration lasts and when each
// sentence starts, so scenes are sized to the voice and animations land on the words.
import { Easing, interpolate, staticFile } from "remotion";

export interface Sentence {
	text: string;
	start: number;
	end: number;
}

export interface SceneTiming {
	title: string;
	audio: string;
	duration: number;
	sentences: Sentence[];
}

export interface Timings {
	lesson: string;
	voice: string;
	speed: number;
	scenes: SceneTiming[];
}

export async function loadTimings(lesson: string): Promise<Timings> {
	const res = await fetch(staticFile(`audio/${lesson}/timings.json`));
	if (!res.ok) throw new Error(`No narration for "${lesson}". Run narrate.py ${lesson} first.`);
	return (await res.json()) as Timings;
}

export const sceneFrames = (s: SceneTiming, fps: number): number => Math.ceil(s.duration * fps);

/** The frame each sentence starts on, within its scene. */
export const cues = (s: SceneTiming, fps: number): number[] => s.sentences.map((x) => Math.round(x.start * fps));

/** The frame a fraction of the way through a sentence, e.g. 0.6 for where a late phrase is spoken. */
export const within = (s: SceneTiming, i: number, share: number, fps: number): number => {
	const x = s.sentences[i];
	return Math.round((x.start + (x.end - x.start) * share) * fps);
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 to 1 over `length` frames from `start`. */
export const fadeIn = (frame: number, start: number, length = 12): number =>
	interpolate(frame, [start, start + length], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

/** Moves from `from` to `to` between two frames, easing in and out. */
export const tween = (frame: number, start: number, end: number, from: number, to: number): number =>
	interpolate(frame, [start, end], [from, to], { ...clamp, easing: Easing.inOut(Easing.cubic) });
