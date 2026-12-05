// Dehradun areas a member can pick. Distances are measured between rough area
// centres, so no one's exact location is ever collected.
const CENTRES = {
  "Rajpur Road": [30.356, 78.064],
  Jakhan: [30.372, 78.075],
  Dalanwala: [30.321, 78.058],
  "Vasant Vihar": [30.327, 77.999],
  "Sahastradhara Road": [30.355, 78.095],
  "Race Course": [30.31, 78.042],
  "Clement Town": [30.268, 78.007],
  Hathibarkala: [30.347, 78.048],
  "Prem Nagar": [30.334, 77.96],
  "Kishan Nagar": [30.335, 78.02],
  "Mussoorie Road": [30.395, 78.078],
  Malsi: [30.391, 78.075],
};

export const DEHRADUN_AREAS = Object.keys(CENTRES);

// Kilometres between two areas, to one decimal; null if either is unknown.
export function distanceBetween(from, to) {
  if (!Object.hasOwn(CENTRES, from) || !Object.hasOwn(CENTRES, to)) return null;
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const [lat1, lon1] = CENTRES[from].map(radians);
  const [lat2, lon2] = CENTRES[to].map(radians);
  const a = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lon2 - lon1) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(a)) * 10) / 10;
}
