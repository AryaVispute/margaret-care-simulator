import { Composition, Still } from "remotion";
import { Demo } from "./demo";
import { total } from "./plan";
import { Thumbnail } from "./thumbnail";

export const Root = () => (
  <>
    <Composition id="Demo" component={Demo} width={1920} height={1080} fps={30} durationInFrames={Math.round(total * 30)} />
    <Still id="Thumbnail" component={Thumbnail} width={1920} height={1080} />
  </>
);
