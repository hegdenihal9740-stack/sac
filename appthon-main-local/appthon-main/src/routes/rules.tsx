import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Rulebook } from "@/components/site/Rulebook";

export const Route = createFileRoute("/rules")({
  head: () => ({
    meta: [
      { title: "The Rulebook — Appthon" },
      { name: "description", content: "Eligibility, team rules, originality, submission, presentation, the seven judging criteria and disqualification rules." },
      { property: "og:title", content: "The Appthon Rulebook" },
      { property: "og:description", content: "Play fair. Build honestly. Every rule, criterion and disqualification condition." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <Rulebook />
    </SiteLayout>
  ),
});
