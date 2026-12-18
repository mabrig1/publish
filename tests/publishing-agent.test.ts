import assert from "node:assert/strict";
import test from "node:test";
import { buildPublishingPlan, compareRankedJournals, rankScopusJournals, type PublishingAgentInput } from "../lib/publishing-agent";
import { screenAiBriefing } from "../lib/briefing-guard";
import { scopusJournals, type ScopusJournal } from "../lib/scopus-journals";

const base: Omit<PublishingAgentInput, "title" | "abstract" | "keywords" | "field"> = {
  articleType: "Original research article",
  budget: "zero",
  indexingGoal: "scopus",
  studyStage: "complete",
};

const gastro: PublishingAgentInput = {
  ...base,
  title: "Prevalence and risk factors of peptic ulcer disease among adults in southeastern Nigeria",
  abstract: "This community survey assessed peptic ulcer disease among adults. Participants completed a questionnaire; Helicobacter pylori infection was assessed by serology and upper endoscopy. Results showed high prevalence associated with NSAID use.",
  field: "Gastroenterology",
  keywords: "peptic ulcer, Helicobacter pylori, gastroenterology, Nigeria",
};

const ml: PublishingAgentInput = {
  ...base,
  title: "A deep learning approach to forecasting crop yields",
  abstract: "We train neural network models and evaluate machine learning baselines on a new benchmark dataset. Results show improved accuracy over classical methods.",
  field: "Computer Science",
  keywords: "machine learning, deep learning, forecasting",
};

const publicAdmin: PublishingAgentInput = {
  ...base,
  title: "Decentralisation and service delivery in Nigerian local government areas",
  abstract: "Using a survey of civil servants, we examine governance and public administration reforms.",
  field: "Public Administration",
  keywords: "local government, governance",
};

const filler: PublishingAgentInput = { ...base, title: "", abstract: "q".repeat(130), field: "", keywords: "" };

const csJournalIds = new Set(["jmlr", "joss", "lmcs", "theory-of-computing", "jstatsoft"]);
const medicalJournalIds = new Set(["balkan-medical-journal", "emerging-infectious-diseases"]);

test("medical abstract returns a medical journal in the top 3 and no CS journal", () => {
  const results = rankScopusJournals(gastro);
  assert.ok(results.slice(0, 3).some((journal) => medicalJournalIds.has(journal.id)), results.map((j) => j.id).join(", "));
  assert.ok(!results.some((journal) => csJournalIds.has(journal.id)), results.map((j) => j.id).join(", "));
});

test("machine-learning abstract returns JMLR or an adjacent CS journal first", () => {
  const [first] = rankScopusJournals(ml);
  assert.ok(first, "expected at least one candidate");
  assert.ok(csJournalIds.has(first.id), first.id);
  assert.equal(first.id, "jmlr");
});

test("filler abstract returns no candidates", () => {
  assert.deepEqual(rankScopusJournals(filler), []);
  assert.deepEqual(buildPublishingPlan(filler).candidates, []);
});

test("no candidate is ever returned with zero matched tags", () => {
  for (const input of [gastro, ml, filler, { ...gastro, budget: "flexible" as const }]) {
    for (const journal of rankScopusJournals(input, 100)) {
      assert.ok(journal.matchedTags.length > 0, `${journal.id} returned with no matched tags`);
    }
  }
});

test("partial words do not match tags (logic is not biological)", () => {
  const results = rankScopusJournals({ ...base, title: "Biological activity of plant extracts", abstract: "Phytochemical screening in vitro.", field: "", keywords: "" });
  assert.ok(!results.some((journal) => journal.id === "lmcs" || journal.id === "philosophers-imprint"));
});

test("matchScore does not change when only the budget changes", () => {
  const budgets: PublishingAgentInput["budget"][] = ["zero", "low", "moderate", "flexible"];
  for (const input of [gastro, ml]) {
    const scoresByBudget = budgets.map((budget) =>
      new Map(rankScopusJournals({ ...input, budget }, 100).map((journal) => [journal.id, journal.matchScore])),
    );
    const [reference, ...rest] = scoresByBudget;
    for (const scores of rest) assert.deepEqual([...scores].sort(), [...reference].sort());
  }
});

function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const copy = [...items];
  let state = seed;
  for (let i = copy.length - 1; i > 0; i -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const j = state % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

test("ranking is independent of the order of entries in scopusJournals", () => {
  for (const input of [gastro, ml, publicAdmin, { ...gastro, budget: "flexible" as const }]) {
    const expected = rankScopusJournals(input, 100).map((journal) => journal.id);
    for (const seed of [1, 7, 42, 2026, 99991]) {
      const shuffled = seededShuffle(scopusJournals, seed);
      assert.deepEqual(rankScopusJournals(input, 100, shuffled).map((journal) => journal.id), expected, `seed ${seed}`);
      assert.deepEqual(rankScopusJournals(input, 100, [...shuffled].reverse()).map((journal) => journal.id), expected, `reversed seed ${seed}`);
    }
  }
});

test("exact ties break on name, never on array position", () => {
  const template = scopusJournals.find((journal) => journal.id === "balkan-medical-journal") as ScopusJournal;
  const twins: ScopusJournal[] = [
    { ...template, id: "z-twin", name: "Zeta Medical Journal" },
    { ...template, id: "a-twin", name: "Alpha Medical Journal" },
  ];
  for (const order of [twins, [...twins].reverse()]) {
    assert.deepEqual(rankScopusJournals(gastro, 10, order).map((journal) => journal.id), ["a-twin", "z-twin"]);
  }
  const [a, z] = rankScopusJournals(gastro, 10, twins);
  assert.ok(compareRankedJournals(a, z) < 0 && compareRankedJournals(z, a) > 0);
});

test("buildPublishingPlan keeps every existing key", () => {
  const plan = buildPublishingPlan(gastro);
  for (const key of ["readiness", "candidates", "pathway", "costPlan", "stages", "redFlags", "evidenceSources"]) {
    assert.ok(key in plan, key);
  }
  assert.equal(typeof plan.readiness.score, "number");
  assert.equal(typeof plan.pathway, "string");
  assert.ok(Array.isArray(plan.candidates) && Array.isArray(plan.stages) && Array.isArray(plan.redFlags));
});

const cleanBriefing = `Technical diagnosis
The abstract states the design and findings clearly; add the sampling frame and ethics approval.

Best journal ladder
Balkan Medical Journal is a plausible primary target because its scope covers clinical research. Emerging Infectious Diseases is a fallback if the Helicobacter pylori findings are framed for surveillance.

Final verification gate
Verify current Scopus coverage and the official fee page for each journal on the day you submit.`;

test("briefing filter passes a clean briefing unchanged", () => {
  const result = screenAiBriefing(cleanBriefing);
  assert.equal(result.text, cleanBriefing);
  assert.deepEqual(result.violations, []);
});

test("briefing filter rejects a fabricated quartile claim", () => {
  const fabricated = `Balkan Medical Journal is a Q1 journal and is indexed in Scopus, so acceptance is guaranteed.\n${cleanBriefing}`;
  const result = screenAiBriefing(fabricated);
  assert.ok(result.violations.includes("quartile ranking"));
  assert.ok(result.text === null || !/Q1|guaranteed|indexed in Scopus/.test(result.text));
});

test("briefing filter catches each forbidden claim type", () => {
  const cases: Record<string, string> = {
    "quartile ranking": "It sits in the top quartile of its category.",
    "journal metric": "Its impact factor is 4.2.",
    "Scopus indexing assertion": "This is a Scopus-indexed title.",
    guarantee: "Publication is guaranteed within a month.",
    "acceptance rate": "The journal accepts 35% of submissions.",
    "fee amount": "The APC is US$ 1,200 after the discount.",
  };
  for (const [label, sentence] of Object.entries(cases)) {
    const result = screenAiBriefing(`${cleanBriefing}\n${sentence}`);
    assert.ok(result.violations.includes(label), `${label}: ${JSON.stringify(result.violations)}`);
    assert.ok(!result.text?.includes(sentence), `${label} sentence survived`);
  }
});

test("briefing filter drops a briefing that is mostly forbidden claims", () => {
  const result = screenAiBriefing("Journal A is Q2. Journal B has an impact factor of 3. Fees are $500. Acceptance is guaranteed. Verify everything.");
  assert.equal(result.text, null);
});

test("briefing filter treats empty output as no briefing", () => {
  assert.equal(screenAiBriefing(null).text, null);
  assert.equal(screenAiBriefing("   ").text, null);
});

test("Scopus corpus verification fields are well-formed and never claim unreviewed evidence", () => {
  for (const journal of scopusJournals) {
    assert.ok(journal.issn === "" || /^\d{4}-\d{3}[\dX]$/.test(journal.issn), `${journal.id} ISSN ${journal.issn}`);
    assert.ok(journal.checkedAt === "" || /^\d{4}-\d{2}-\d{2}$/.test(journal.checkedAt), `${journal.id} checkedAt`);
    assert.ok(journal.feeEvidence === "" || /^https:\/\//.test(journal.feeEvidence), `${journal.id} feeEvidence`);
    assert.equal(Boolean(journal.checkedAt), Boolean(journal.feeEvidence), `${journal.id}: checkedAt and feeEvidence must be set together`);
  }
  assert.equal(new Set(scopusJournals.map((journal) => journal.issn).filter(Boolean)).size, scopusJournals.filter((journal) => journal.issn).length, "duplicate ISSN");
});

test("briefing filter strips \"Scopus-ready\" marketing claims", () => {
  const result = screenAiBriefing(`${cleanBriefing}\nThis journal is Scopus-ready and Scopus-approved.`);
  assert.ok(result.violations.includes("Scopus indexing assertion"));
  assert.ok(!result.text?.includes("Scopus-ready"));
});

test("plan points authors to ISSN Portal and COPE checks and warns about Scopus-ready claims", () => {
  const plan = buildPublishingPlan(gastro);
  const labels = plan.evidenceSources.map((source) => source.label);
  assert.ok(labels.includes("ISSN Portal") && labels.includes("COPE Core Practices"));
  assert.ok(plan.evidenceSources.every((source) => source.url.startsWith("https://")));
  assert.ok(plan.redFlags.some((flag) => flag.includes("Scopus-ready")));
  assert.ok(plan.stages.find((stage) => stage.id === "shortlist")?.actions.some((action) => action.includes("ISSN Portal")));
});
