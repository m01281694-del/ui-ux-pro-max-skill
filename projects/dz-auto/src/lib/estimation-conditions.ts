/** États proposés dans le formulaire d'estimation (ZD AUTO rachète tout, quel que soit l'état). */
export const VEHICLE_CONDITIONS = {
  roulant: "Roule, bon état général",
  reparer: "Roule, mais à réparer",
  panne: "En panne, ne roule pas",
  accidente: "Accidenté",
  pieces: "Pour pièces / épave",
  autre: "Autre (préciser)",
} as const;
export type VehicleCondition = keyof typeof VEHICLE_CONDITIONS;
