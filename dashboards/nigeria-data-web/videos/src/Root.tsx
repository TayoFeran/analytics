// One composition per lesson. Each is sized from its narration (timings.json), not a fixed length.
import { Composition } from "remotion";
import { Inflation } from "./lessons/inflation/Inflation";
import { FPS, HEIGHT, WIDTH } from "./theme";
import { loadTimings, sceneFrames, type Timings } from "./timing";

export function Root() {
	return (
		<Composition
			id="Inflation"
			component={Inflation}
			fps={FPS}
			width={WIDTH}
			height={HEIGHT}
			durationInFrames={FPS}
			defaultProps={{ timings: null as Timings | null }}
			calculateMetadata={async () => {
				const timings = await loadTimings("inflation");
				return {
					durationInFrames: timings.scenes.reduce((n, s) => n + sceneFrames(s, FPS), 0),
					props: { timings },
				};
			}}
		/>
	);
}
