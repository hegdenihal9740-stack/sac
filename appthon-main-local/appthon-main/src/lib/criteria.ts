import { z } from "zod";

/** The seven official judging criteria from the Rulebook. Weights total 100. */
export const CRITERIA = [
  { key: "social_impact", title: "Social Impact and Relevance", max: 25, note: "Who benefits, how many, and how real and meaningful the impact on the community is." },
  { key: "innovation", title: "Innovation and Originality", max: 15, note: "Is the idea new, and does it solve the problem in a fresh way?" },
  { key: "problem_solving", title: "Problem-solving Effectiveness", max: 15, note: "Does the application actually address the social problem it set out to solve?" },
  { key: "functional", title: "Functional Application", max: 15, note: "Does it work? Completeness and reliability of the live demo." },
  { key: "ui_ux", title: "UI/UX and User Experience", max: 10, note: "Is the application clear, usable and well-designed for its intended users?" },
  { key: "technical", title: "Technical Implementation", max: 10, note: "Code quality, sound architecture and how well the team understands what they built." },
  { key: "presentation", title: "Presentation and Scalability", max: 10, note: "Can the team explain the project clearly, and can it grow beyond the prototype?" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];
export const MAX_TOTAL = CRITERIA.reduce((s, c) => s + c.max, 0);

const scoreField = (max: number) => z.number().int("Whole marks only").min(0).max(max, `Maximum ${max}`);

export const scoreSchema = z.object({
  social_impact: scoreField(25),
  innovation: scoreField(15),
  problem_solving: scoreField(15),
  functional: scoreField(15),
  ui_ux: scoreField(10),
  technical: scoreField(10),
  presentation: scoreField(10),
  comments: z.string().trim().max(4000).optional(),
});
export type Scores = z.infer<typeof scoreSchema>;

export function totalScore(s: Record<CriterionKey, number>): number {
  return CRITERIA.reduce((sum, c) => sum + (s[c.key] ?? 0), 0);
}
