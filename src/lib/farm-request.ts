// Options for the public "Book a demo" form. Plain lists so the form, the
// server action and the admin screen agree on the same words.

export const FARM_TYPES = [
  "Poultry (layers)",
  "Poultry (broilers)",
  "Fish (catfish)",
  "Fish (tilapia)",
  "Crops",
  "Vegetables",
  "Piggery",
  "Goats and sheep",
  "Cattle",
  "Snails",
  "Feed mill",
  "Other",
] as const;

export const TEAM_SIZES = ["Just me", "2 to 5", "6 to 15", "16 to 50", "More than 50"] as const;

export const CONTACT_VIA = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "Phone call" },
  { value: "email", label: "Email" },
] as const;

export const NG_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta",
  "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina",
  "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
  "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara", "Outside Nigeria",
] as const;

/** Ready-made colour pairs (main, accent) a farmer can pick instead of typing a colour. */
export const COLOUR_PAIRS = [
  { name: "Forest", primary: "#0D3B1E", accent: "#FFC954" },
  { name: "Earth", primary: "#5A2E12", accent: "#F2B33D" },
  { name: "River", primary: "#0E3A53", accent: "#7FD1AE" },
  { name: "Palm", primary: "#1F4D2B", accent: "#B0CB38" },
  { name: "Harvest", primary: "#7A1F1F", accent: "#FFB547" },
  { name: "Night", primary: "#1C2330", accent: "#4CB04A" },
] as const;
