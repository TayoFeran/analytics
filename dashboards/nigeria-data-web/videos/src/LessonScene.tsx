// The frame every scene sits in: background, header, narration audio and captions.
import type React from "react";
import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, STAGE } from "./theme";
import { fadeIn, type SceneTiming } from "./timing";

function Captions({ scene }: { scene: SceneTiming }) {
	const frame = useCurrentFrame();
	const { fps } = useVideoConfig();
	const t = frame / fps;
	// A sentence stays up through the pause after it, until the next one starts
	const index = scene.sentences.findLastIndex((s) => s.start <= t);
	if (index < 0) return null;
	const sentence = scene.sentences[index];
	const opacity = fadeIn(frame, Math.round(sentence.start * fps), 6);
	return (
		<div style={{ position: "absolute", left: 0, right: 0, bottom: 48, display: "flex", justifyContent: "center" }}>
			<div
				style={{
					maxWidth: 1560,
					padding: "18px 34px",
					borderRadius: 18,
					background: "rgba(11, 61, 46, 0.94)",
					color: "#fff",
					fontSize: 44,
					lineHeight: 1.3,
					fontWeight: 500,
					textAlign: "center",
					opacity,
				}}
			>
				{sentence.text}
			</div>
		</div>
	);
}

export function LessonScene({ scene, lesson, children }: { scene: SceneTiming; lesson: string; children: React.ReactNode }) {
	return (
		<AbsoluteFill style={{ background: C.canvas, fontFamily: FONT, color: C.text }}>
			<div
				style={{
					position: "absolute",
					top: 44,
					left: 120,
					right: 120,
					display: "flex",
					justifyContent: "space-between",
					alignItems: "baseline",
					fontSize: 34,
				}}
			>
				<div>
					<span style={{ fontWeight: 800, color: C.ink }}>OpenPurse</span>
					<span style={{ color: C.muted }}> · Learn</span>
				</div>
				<div style={{ color: C.muted, fontWeight: 600 }}>{lesson}</div>
			</div>
			<div style={{ position: "absolute", top: 120, left: 120, width: STAGE.width, height: STAGE.height }}>{children}</div>
			<Html5Audio src={staticFile(scene.audio)} />
			<Captions scene={scene} />
		</AbsoluteFill>
	);
}
