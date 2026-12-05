// Ready-made schedules a farm can start from. They are only a starting point:
// once loaded, the farm owns its copy and edits it with its vet.

export type TemplateStep = { dayFrom: number; dayTo?: number; title: string; route?: string; remark?: string; kind?: "vaccine" | "medicine" | "care" };

export type HealthTemplate = { key: string; name: string; source: string; steps: TemplateStep[] };

/**
 * Poultry immunization programme, typed from a vet's printed chart (Treasure
 * Veterinary Services, Port Harcourt) shared by Oak Path Farms. Some lines on
 * the paper were faded or torn; those are marked "check with your vet".
 */
export const POULTRY_VET_CHART: HealthTemplate = {
  key: "poultry-vet-chart",
  name: "Poultry immunization (vet chart)",
  source: "From a printed vet chart. Check every dose with your vet before relying on it.",
  steps: [
    { dayFrom: 1, title: "Marek's disease vaccine", route: "S/C", remark: "Usually given at the hatchery (pullets)" },
    { dayFrom: 1, title: "Newcastle disease vaccine (I/O)", route: "I/O", remark: "Usually given at the hatchery" },
    { dayFrom: 1, dayTo: 7, title: "Antibiotics and vitamins", route: "Oral", remark: "First week of life", kind: "medicine" },
    { dayFrom: 9, title: "1st Gumboro vaccine", route: "Oral", remark: "Give multivitamins 2 days before and after" },
    { dayFrom: 14, title: "1st Anticoccidiosis", route: "Oral", remark: "Consult your vet", kind: "medicine" },
    { dayFrom: 21, title: "1st Lasota / Bronchitis vaccine", route: "Oral" },
    { dayFrom: 28, title: "E. coli vaccine", route: "S/C", remark: "Pullets only" },
    { dayFrom: 31, title: "Broilers: switch to finisher feed", remark: "Broilers only", kind: "care" },
    { dayFrom: 35, title: "2nd Gumboro vaccine", route: "Oral" },
    { dayFrom: 37, title: "2nd Lasota / Bronchitis vaccine", route: "Oral", remark: "Repeat medication and consult vet" },
    { dayFrom: 42, title: "Anticoccidiosis", route: "Oral", remark: "Consult vet", kind: "medicine" },
    { dayFrom: 44, title: "Infectious coryza vaccine", route: "S/C", remark: "Consult vet" },
    { dayFrom: 49, title: "3rd Gumboro vaccine", route: "Oral" },
    { dayFrom: 51, title: "Fowl pox vaccine", route: "Wing web" },
    { dayFrom: 56, dayTo: 59, title: "Deworming", route: "Oral", kind: "medicine" },
    { dayFrom: 61, title: "Anticoccidiosis", route: "Oral", remark: "Pullets", kind: "medicine" },
    { dayFrom: 63, title: "Mycoplasma vaccine", route: "S/C" },
    { dayFrom: 63, dayTo: 70, title: "Give growers mash to pullets and cockerels", kind: "care" },
    { dayFrom: 63, dayTo: 70, title: "Fowl typhoid vaccine", route: "S/C", remark: "Day not clear on the chart: check with your vet" },
    { dayFrom: 63, dayTo: 70, title: "Fowl cholera vaccine", route: "S/C", remark: "Day not clear on the chart: check with your vet" },
    { dayFrom: 77, title: "1st ND/K (Newcastle) vaccine", route: "I/M", remark: "Consult vet" },
    { dayFrom: 84, title: "Anticoccidiosis", route: "Oral", remark: "Consult vet", kind: "medicine" },
    { dayFrom: 91, dayTo: 96, title: "2nd ND/K (Newcastle) vaccine", route: "I/M" },
    { dayFrom: 98, title: "Debeaking", kind: "care" },
    { dayFrom: 112, title: "Deworming / Lasota", route: "Oral", kind: "medicine" },
    { dayFrom: 126, title: "Give layers mash", remark: "On the day of 10% total production", kind: "care" },
  ],
};

export const HEALTH_TEMPLATES = [POULTRY_VET_CHART];
