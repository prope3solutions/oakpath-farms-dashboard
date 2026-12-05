import { cookies } from "next/headers";

// Words on the worker screens, in English, Nigerian Pidgin, Hausa, Yoruba and Igbo.
// The Hausa, Yoruba and Igbo words were written without a native speaker: have
// someone who speaks each one read them before you rely on them.
// To translate another screen: add its words to EN, then to PCM (TypeScript
// will complain until both match), then read them with `const t = await getT()`.

export type Lang = "en" | "pcm" | "ha" | "yo" | "ig";
export const LANGS: { value: Lang; label: string; sub: string }[] = [
  { value: "en", label: "English", sub: "Use English" },
  { value: "pcm", label: "Pidgin", sub: "Use Pidgin" },
  { value: "ha", label: "Hausa", sub: "Yi amfani da Hausa" },
  { value: "yo", label: "Yorùbá", sub: "Lo èdè Yorùbá" },
  { value: "ig", label: "Igbo", sub: "Jiri asụsụ Igbo" },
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


const HA: Dict = {
  morning: "Barka da safiya",
  afternoon: "Barka da rana",
  evening: "Barka da yamma",
  prompt: "Me kake so ka rubuta?",

  stockIn: "Kaya sun shigo",
  stockInHint: "Wani abu ya iso",
  stockOut: "Kaya sun fita",
  stockOutHint: "An yi amfani da wani abu",
  sold: "An sayar",
  soldHint: "Kwai, kifi, amfanin gona",
  spent: "An kashe kuɗi",
  spentHint: "An biya wani abu",
  animals: "Dabbobi",
  animalsHint: "Kwai, mutuwa, abinci",
  vaccines: "Alluran rigakafi",
  vaccinesHint: "Na yau",
  medicine: "Magani",
  medicineHint: "An yi wa dabbobi magani",
  jobDone: "An gama aiki",
  jobDoneHint: "Na gama wani aiki",

  dueTitle: (n) => (n === 1 ? "Allurar rigakafi ko magani 1 ya yi lokaci" : `Alluran rigakafi ko magunguna ${n} sun yi lokaci`),
  dueHint: "Danna ka ga waɗanne dabbobi ne",

  recordedToday: "Abin da ka rubuta a yau",
  nothingYet: "Babu komai tukuna. Danna wani maɓalli a sama ka fara.",
  entryStockIn: "Kaya sun shigo",
  entryStockOut: "Kaya sun fita",
  entryStockCount: "Kirga kaya",
  entrySale: "Sayarwa",
  entryExpense: "Kashe kuɗi",
  entryDone: "An gama",
  entryAnimals: "Dabbobi",
  entryEggs: (n) => `kwai ${n}`,
  entryDied: (n) => `${n} sun mutu`,
  entryFed: "an ciyar",
  entryNote: "bayani",

  overview: "Taƙaitaccen bayani",
  signOut: "Fita",
  settings: "Saituna",

  settingsTitle: "Saituna",
  settingsIntro: "Ƙananan abubuwan da za ka iya canzawa da kanka.",
  languageTitle: "Harshe",
  languageHint: "Zaɓi harshen da kake son karantawa.",
  back: "Gida",
  saved: "An adana",
};

const YO: Dict = {
  morning: "Ẹ káàrọ̀",
  afternoon: "Ẹ káàsán",
  evening: "Ẹ káalẹ́",
  prompt: "Kí lo fẹ́ kọ sílẹ̀?",

  stockIn: "Ọjà wọlé",
  stockInHint: "Nǹkan ti dé",
  stockOut: "Ọjà jáde",
  stockOutHint: "A lo nǹkan kan",
  sold: "A tà",
  soldHint: "Ẹyin, ẹja, irè oko",
  spent: "A ná owó",
  spentHint: "A san owó fún nǹkan kan",
  animals: "Àwọn ẹran",
  animalsHint: "Ẹyin, ikú, oúnjẹ",
  vaccines: "Abẹ́rẹ́ àjẹsára",
  vaccinesHint: "Ti lónìí",
  medicine: "Oògùn",
  medicineHint: "A tọ́jú àwọn ẹran",
  jobDone: "A ti parí iṣẹ́",
  jobDoneHint: "Mo ti parí iṣẹ́ kan",

  dueTitle: (n) => (n === 1 ? "Abẹ́rẹ́ àjẹsára tàbí oògùn kan ti tó àkókò" : `Abẹ́rẹ́ àjẹsára tàbí oògùn ${n} ti tó àkókò`),
  dueHint: "Tẹ̀ láti rí àwọn ẹran náà",

  recordedToday: "Ohun tí o kọ lónìí",
  nothingYet: "Kò sí nǹkan síbẹ̀. Tẹ bọ́tìnì kan lókè láti bẹ̀rẹ̀.",
  entryStockIn: "Ọjà wọlé",
  entryStockOut: "Ọjà jáde",
  entryStockCount: "Ìkà ọjà",
  entrySale: "Títà",
  entryExpense: "Ìnáwó",
  entryDone: "Ti parí",
  entryAnimals: "Àwọn ẹran",
  entryEggs: (n) => `ẹyin ${n}`,
  entryDied: (n) => `${n} kú`,
  entryFed: "a fún lóúnjẹ",
  entryNote: "àkọsílẹ̀",

  overview: "Àkópọ̀",
  signOut: "Jáde",
  settings: "Ètò",

  settingsTitle: "Ètò",
  settingsIntro: "Àwọn nǹkan kékeré tí o lè yípadà fún ara rẹ.",
  languageTitle: "Èdè",
  languageHint: "Yan èdè tí o fẹ́ kà.",
  back: "Ilé",
  saved: "A ti fi pamọ́",
};

const IG: Dict = {
  morning: "Ụtụtụ ọma",
  afternoon: "Ehihie ọma",
  evening: "Mgbede ọma",
  prompt: "Gịnị ka ị chọrọ ide?",

  stockIn: "Ngwa abata",
  stockInHint: "Ihe rutere",
  stockOut: "Ngwa apụọla",
  stockOutHint: "E ji ihe mee ihe",
  sold: "E rere ya",
  soldHint: "Àkwá, azụ, ihe ubi",
  spent: "Ịkwụ ụgwọ",
  spentHint: "Akwụrụ m ụgwọ ihe",
  animals: "Anụmanụ",
  animalsHint: "Àkwá, ọnwụ, nri",
  vaccines: "Ọgwụ mgbochi",
  vaccinesHint: "Nke taa",
  medicine: "Ọgwụ",
  medicineHint: "Agwọla anụmanụ",
  jobDone: "Ọrụ agwụla",
  jobDoneHint: "Emechala m otu ọrụ",

  dueTitle: (n) => (n === 1 ? "Otu ọgwụ mgbochi ma ọ bụ ọgwụ oge ya erugo" : `Ọgwụ mgbochi ma ọ bụ ọgwụ ${n} oge ha erugo`),
  dueHint: "Pịa ka ị hụ anụmanụ ndị ahụ",

  recordedToday: "Ihe ị dere taa",
  nothingYet: "Enweghị ihe ọ bụla ugbu a. Pịa otu bọtịnụ n'elu ka ịmalite.",
  entryStockIn: "Ngwa abata",
  entryStockOut: "Ngwa apụọla",
  entryStockCount: "Ọnụ ọgụgụ ngwa",
  entrySale: "Ahịa",
  entryExpense: "Mmefu",
  entryDone: "Emechara",
  entryAnimals: "Anụmanụ",
  entryEggs: (n) => `àkwá ${n}`,
  entryDied: (n) => `${n} nwụrụ`,
  entryFed: "e nyere nri",
  entryNote: "ndetu",

  overview: "Nchịkọta",
  signOut: "Pụọ",
  settings: "Ntọala",

  settingsTitle: "Ntọala",
  settingsIntro: "Obere ihe ị nwere ike ịgbanwe maka onwe gị.",
  languageTitle: "Asụsụ",
  languageHint: "Họrọ asụsụ ị chọrọ ịgụ.",
  back: "Ụlọ",
  saved: "Echekwara",
};

const DICTS: Record<Lang, Dict> = { en: EN as unknown as Dict, pcm: PCM, ha: HA, yo: YO, ig: IG };

/** The language this person picked (English until they choose). */
export async function getLang(): Promise<Lang> {
  const v = (await cookies()).get(LANG_COOKIE)?.value;
  return v === "pcm" || v === "ha" || v === "yo" || v === "ig" ? v : "en";
}

/** The words for this person's language: `const t = await getT(); t.prompt`. */
export async function getT(): Promise<Dict> {
  return DICTS[await getLang()];
}
