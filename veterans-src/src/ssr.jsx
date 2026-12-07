/* Build-time prerender (Node). Each route becomes a static HTML file so direct loads,
 * no-JS reading and share-card crawlers get the full page; the client then hydrates it. */
import { renderToString } from "react-dom/server";
import { App } from "./app/App.jsx";
import GuideIndex from "./routes/guide-index.jsx";
import GuideBenefits from "./routes/guide-benefits.jsx";
import GuideCalculators from "./routes/guide-calculators.jsx";
import GuideTimeline from "./routes/guide-timeline.jsx";
import GuideStates from "./routes/guide-states.jsx";
import GuideSources from "./routes/guide-sources.jsx";
import GuidePrivacy from "./routes/guide-privacy.jsx";
import QuestIndex from "./routes/quest-index.jsx";
import QuestBenefits from "./routes/quest-benefits.jsx";
import QuestCalculators from "./routes/quest-calculators.jsx";
import QuestTimeline from "./routes/quest-timeline.jsx";
import QuestStates from "./routes/quest-states.jsx";
import QuestSources from "./routes/quest-sources.jsx";

const R = {
  guide: { index: GuideIndex, benefits: GuideBenefits, calculators: GuideCalculators, timeline: GuideTimeline, states: GuideStates, sources: GuideSources, privacy: GuidePrivacy },
  quest: { index: QuestIndex, benefits: QuestBenefits, calculators: QuestCalculators, timeline: QuestTimeline, states: QuestStates, sources: QuestSources }
};
export function render(variant, page) {
  return renderToString(<App variant={variant} page={page} Initial={R[variant][page]} htmlStyle={false} />);
}
