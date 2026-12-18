// Specialist vocabulary → the broader `fieldTags` used in lib/scopus-journals.ts.
//
// Journal tags are deliberately broad ("medicine", "clinical"), but manuscripts
// use specialist terms ("gastroenterology", "Helicobacter pylori"). Without this
// layer a perfectly matched journal shares no literal token with the manuscript.
//
// Keys and values are matched as whole words after the normalization in
// lib/publishing-agent.ts (lowercase, punctuation stripped, trailing plural "s"
// removed), so "ulcers" matches "ulcer" and "logic" never matches "biological".
// Keep keys specific: a term that is common in unrelated fields (e.g.
// "prevalence", "development") would pull in journals on weak evidence.

const clinical = ["medicine", "clinical", "health"];
const infection = ["infectious disease", "microbiology", "health"];
const publicHealth = ["public health", "health"];

export const topicSynonyms: Record<string, string[]> = {
  // Clinical specialties
  gastroenterology: clinical,
  gastrointestinal: clinical,
  hepatology: clinical,
  cardiology: clinical,
  cardiovascular: clinical,
  oncology: clinical,
  cancer: clinical,
  tumour: clinical,
  tumor: clinical,
  nephrology: clinical,
  neurology: clinical,
  psychiatry: clinical,
  dermatology: clinical,
  endocrinology: clinical,
  diabetes: clinical,
  hypertension: clinical,
  pediatrics: clinical,
  paediatrics: clinical,
  pediatric: clinical,
  paediatric: clinical,
  obstetrics: clinical,
  gynaecology: clinical,
  gynecology: clinical,
  ophthalmology: clinical,
  radiology: clinical,
  pathology: [...clinical, "biomedical"],
  pharmacology: [...clinical, "biomedical"],
  haematology: clinical,
  hematology: clinical,
  urology: clinical,
  nursing: clinical,
  patient: clinical,
  hospital: clinical,
  disease: clinical,
  ulcer: clinical,
  "peptic ulcer": clinical,
  endoscopy: clinical,
  endoscopic: clinical,
  "clinical trial": clinical,
  morbidity: clinical,
  serology: [...clinical, "biomedical"],
  serological: [...clinical, "biomedical"],
  biomarker: ["biomedical", "clinical"],

  // Surgery
  surgical: ["surgery", "clinical", "medicine"],
  laparoscopic: ["surgery", "clinical", "medicine"],
  orthopaedic: ["surgery", "clinical", "medicine"],
  orthopedic: ["surgery", "clinical", "medicine"],
  anaesthesia: ["surgery", "clinical", "medicine"],
  anesthesia: ["surgery", "clinical", "medicine"],

  // Infection and microbiology
  infection: infection,
  infectious: infection,
  helicobacter: infection,
  "helicobacter pylori": infection,
  "h pylori": infection,
  pathogen: infection,
  bacteria: infection,
  bacterial: infection,
  virus: infection,
  viral: infection,
  malaria: [...infection, "public health"],
  tuberculosis: [...infection, "public health"],
  hiv: [...infection, "public health"],
  hepatitis: [...infection, "medicine"],
  cholera: [...infection, "outbreak"],
  "lassa fever": [...infection, "outbreak"],
  covid: [...infection, "outbreak"],
  "sars cov": [...infection, "outbreak"],
  antimicrobial: infection,
  "antibiotic resistance": infection,
  sepsis: [...infection, "clinical"],

  // Epidemiology and public health
  epidemiological: ["epidemiology", "public health"],
  epidemiologic: ["epidemiology", "public health"],
  seroprevalence: ["epidemiology", "infectious disease"],
  "disease burden": ["epidemiology", "public health"],
  "disease surveillance": ["epidemiology", "public health"],
  vaccination: publicHealth,
  immunization: publicHealth,
  immunisation: publicHealth,
  "maternal health": publicHealth,
  sanitation: publicHealth,
  malnutrition: publicHealth,

  // Machine learning and computing
  "deep learning": ["machine learning", "artificial intelligence"],
  "neural network": ["machine learning", "artificial intelligence"],
  "reinforcement learning": ["machine learning", "artificial intelligence"],
  "large language model": ["artificial intelligence", "machine learning"],
  "language model": ["artificial intelligence", "machine learning"],
  "computational complexity": ["complexity", "theoretical computer science"],
  bayesian: ["statistics"],

  // Education
  "e learning": ["online learning", "educational technology", "education"],
  elearning: ["online learning", "educational technology", "education"],
  "blended learning": ["online learning", "educational technology", "education"],
  mooc: ["online learning", "educational technology", "education"],
  pedagogy: ["education", "teaching"],
  pedagogical: ["education", "teaching"],
  curriculum: ["education", "teaching"],
  classroom: ["education", "teaching"],
  teacher: ["education", "teaching"],
  undergraduate: ["higher education", "university"],
  postgraduate: ["higher education", "university"],
  tertiary: ["higher education", "university"],

  // Public administration
  decentralisation: ["decentralization", "governance"],
  "civil servant": ["civil service", "public administration"],
  "local council": ["local government"],
  municipality: ["municipal", "local government"],
  bureaucracy: ["public administration", "governance"],

  // Ecology and earth science
  wildlife: ["conservation", "biodiversity", "ecology"],
  deforestation: ["forest", "conservation", "environment"],
  petrology: ["geology", "earth science"],
  tectonic: ["geology", "earth science"],
  sediment: ["geology", "earth science"],

  // Chemistry
  spectroscopy: ["chemistry"],
  catalyst: ["catalysis", "chemistry"],
  polymer: ["materials", "chemistry"],

  // Finance
  "stock market": ["capital market", "finance"],
  "stock exchange": ["capital market", "finance"],
  fintech: ["finance", "banking"],
  "monetary policy": ["economics", "finance"],

  // Linguistics and libraries
  dialect: ["linguistics", "language"],
  bilingual: ["linguistics", "language"],
  librarian: ["library", "information science"],

  // Survey methodology
  nonresponse: ["survey methodology", "sampling"],
  "questionnaire design": ["survey methodology", "questionnaire"],
};
