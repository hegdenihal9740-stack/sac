import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { settingsQuery } from "@/lib/public-data";
import { show } from "@/lib/content";
import stageWin from "@/assets/prizes-student-winners.jpg";

export const Route = createFileRoute("/prizes")({
  head: () => ({
    meta: [
      { title: "Prizes — Appthon" },
      { name: "description", content: "First Prize, Second Prize and participation certificates at Appthon." },
      { property: "og:title", content: "Prizes — Appthon" },
      { property: "og:description", content: "First Prize, Second Prize and participation certificates at Appthon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: Prizes,
});

function Prizes() {
  const { data: s } = useSuspenseQuery(settingsQuery);
  const items = [
    { n: "01", t: "First Prize", v: show(s.firstPrize), d: "Awarded to the highest-scoring team in the final round." },
    { n: "02", t: "Second Prize", v: show(s.secondPrize), d: "Awarded to the second-highest-scoring team in the final round." },
    { n: "—", t: "Participation Certificates", v: "Every participant with a valid submission", d: "Issued to both members of every team that submits a valid project. Disqualified teams forfeit prizes and certificates." },
  ];
  return (
    <SiteLayout>
      <PageHero eyebrow="Recognition" title={<>Build something good. <em className="text-primary">Get recognised for it.</em></>} />
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-12 sm:px-8 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
        <ol className="divide-y divide-border border-y border-border">
          {items.map((p) => (
            <li key={p.t} className="grid gap-2 py-8 sm:grid-cols-[4rem_1fr]">
              <span className="font-display text-4xl italic text-primary/50">{p.n}</span>
              <div>
                <h2 className="font-display text-3xl">{p.t}</h2>
                <p className="mt-1 text-lg font-medium text-primary">{p.v}</p>
                <p className="mt-2 text-muted-foreground">{p.d}</p>
              </div>
            </li>
          ))}
        </ol>
        <div>
          <img src={stageWin} alt="Two students on stage at the awards moment holding a trophy, a certificate and their laptop" width={1024} height={1024} loading="lazy" className="aspect-[4/5] w-full rounded-xl object-cover" />
          <p className="mt-4 text-sm text-muted-foreground">Scoring follows the seven criteria in the <Link to="/rules" hash="evaluation" className="text-primary underline underline-offset-4">Rulebook</Link>.</p>
        </div>
      </section>
    </SiteLayout>
  );
}
