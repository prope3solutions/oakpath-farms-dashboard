// Feed stages: what an animal is fed as it grows. Suggested from the group's
// kind of animal; other kinds simply have no stage to pick. To add another
// animal, add a line to STAGES below.

export type FeedStage = { value: string; hint?: string };

const STAGES: { match: RegExp; stages: FeedStage[] }[] = [
  { match: /broiler/i, stages: [{ value: "Starter" }, { value: "Grower" }, { value: "Finisher" }] },
  { match: /layer|pullet|\bhens?\b/i, stages: [{ value: "Starter", hint: "0 to 10 weeks" }, { value: "Grower" }, { value: "Layer mash" }] },
];

/** The feed stages to offer for a group (by what animals it holds). */
export function feedStagesFor(kind: string, name = ""): FeedStage[] {
  const text = `${kind} ${name}`;
  return STAGES.find((s) => s.match.test(text))?.stages ?? [];
}
