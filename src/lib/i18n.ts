import { cookies } from "next/headers";

// Words on the worker screens, in English and Nigerian Pidgin.
// To translate another screen: add its words to EN, then to PCM (TypeScript
// will complain until both match), then read them with `const t = await getT()`.

export type Lang = "en" | "pcm";
export const LANGS: { value: Lang; label: string; sub: string }[] = [
  { value: "en", label: "English", sub: "Use English" },
  { value: "pcm", label: "Pidgin", sub: "Use Pidgin" },
];
export const LANG_COOKIE = "lang";

const EN = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  prompt: "What would you like to record?",

  stockIn: "Stock in",
  stockInHint: "Something arrived",
  stockOut: "Stock out",
  stockOutHint: "Something was used",
  sold: "Sold",
  soldHint: "Eggs, fish, crops",
  spent: "Spent money",
  spentHint: "Paid for something",
  animals: "Animals",
  animalsHint: "Eggs, deaths, feed",
  vaccines: "Vaccines",
  vaccinesHint: "Due today",
  medicine: "Medicine",
  medicineHint: "Treated animals",
  jobDone: "Job done",
  jobDoneHint: "Finished a job",

  dueTitle: (n: number) => (n === 1 ? "1 vaccine or medicine due" : `${n} vaccines or medicines due`),
  dueHint: "Tap to see which animals",

  recordedToday: "You recorded today",
  nothingYet: "Nothing yet. Tap a button above to start.",
  entryStockIn: "Stock in",
  entryStockOut: "Stock out",
  entryStockCount: "Stock count",
  entrySale: "Sale",
  entryExpense: "Expense",
  entryDone: "Done",
  entryAnimals: "Animals",
  entryEggs: (n: number) => `${n} eggs`,
  entryDied: (n: number) => `${n} died`,
  entryFed: "fed",
  entryNote: "note",

  overview: "Overview",
  signOut: "Sign out",
  settings: "Settings",

  settingsTitle: "Settings",
  settingsIntro: "Small things you can change for yourself.",
  languageTitle: "Language",
  languageHint: "Pick the words you like to read.",
  back: "Home",
  saved: "Saved",
} as const;

type Dict = { [K in keyof typeof EN]: (typeof EN)[K] extends (...a: infer A) => string ? (...a: A) => string : string };

const PCM: Dict = {
  morning: "Good morning",
  afternoon: "Good afternoon",
  evening: "Good evening",
  prompt: "Wetin you wan write down?",

  stockIn: "Wetin enter",
  stockInHint: "Something don arrive",
  stockOut: "Wetin comot",
  stockOutHint: "We use something",
  sold: "I sell",
  soldHint: "Egg, fish, crops",
  spent: "I spend money",
  spentHint: "I pay for something",
  animals: "Animals",
  animalsHint: "Egg, wey die, feed",
  vaccines: "Vaccine",
  vaccinesHint: "Wey reach today",
  medicine: "Medicine",
  medicineHint: "I treat animals",
  jobDone: "Work don finish",
  jobDoneHint: "I finish one work",

  dueTitle: (n) => (n === 1 ? "1 vaccine or medicine don reach time" : `${n} vaccine or medicine don reach time`),
  dueHint: "Press make you see which animals",

  recordedToday: "Wetin you write today",
  nothingYet: "Nothing yet. Press one button up there to start.",
  entryStockIn: "Wetin enter",
  entryStockOut: "Wetin comot",
  entryStockCount: "Stock count",
  entrySale: "Sell",
  entryExpense: "Spend",
  entryDone: "Don finish",
  entryAnimals: "Animals",
  entryEggs: (n) => `${n} egg`,
  entryDied: (n) => `${n} die`,
  entryFed: "chop",
  entryNote: "note",

  overview: "Overview",
  signOut: "Comot",
  settings: "Settings",

  settingsTitle: "Settings",
  settingsIntro: "Small things wey you fit change for yourself.",
  languageTitle: "Language",
  languageHint: "Pick the one wey you like read.",
  back: "Home",
  saved: "Done save am",
};

const DICTS: Record<Lang, Dict> = { en: EN as unknown as Dict, pcm: PCM };

/** The language this person picked (English until they choose). */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === "pcm" ? "pcm" : "en";
}

/** The words for this person's language: `const t = await getT(); t.prompt`. */
export async function getT(): Promise<Dict> {
  return DICTS[await getLang()];
}
