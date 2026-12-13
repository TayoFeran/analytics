// Lesson 1: "Inflation fell. So why are prices still rising?"
import { Series, useVideoConfig } from "remotion";
import { LessonScene } from "../../LessonScene";
import { sceneFrames, type Timings } from "../../timing";
import { BetterQuestion, Bus, Close, Deflation, Measures, Question, Rice } from "./scenes";

// Same order as the scenes in script.md
const SCENES = [Question, Measures, Bus, Rice, Deflation, BetterQuestion, Close];

export function Inflation({ timings }: { timings: Timings | null }) {
	const { fps } = useVideoConfig();
	if (!timings) return null;
	if (timings.scenes.length !== SCENES.length) {
		throw new Error(`script.md has ${timings.scenes.length} scenes but the video has ${SCENES.length}. Re-run narrate.py or update scenes.tsx.`);
	}
	return (
		<Series>
			{timings.scenes.map((scene, i) => {
				const Scene = SCENES[i];
				return (
					<Series.Sequence key={scene.title} durationInFrames={sceneFrames(scene, fps)}>
						<LessonScene scene={scene} lesson="Inflation">
							<Scene scene={scene} />
						</LessonScene>
					</Series.Sequence>
				);
			})}
		</Series>
	);
}
