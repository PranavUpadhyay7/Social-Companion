// Demo people for the prototype, taken from the Clubbers design. They are only
// loaded when ENABLE_DEMO_DATA=true. Event ids refer to data/events.js.

const person = ([key, name, age, pronouns, area, portrait, uploads, music, events, bio, willMatch = false]) => ({
  id: `demo-${key}`,
  name,
  age,
  gender: pronouns === "he/him" ? "Man" : "Woman",
  pronouns,
  city: "Dehradun",
  area,
  image: `/images/placeholders/${portrait}.svg`,
  media: Array.from({ length: uploads }, (_, index) => ({
    id: `demo-${key}-${index + 1}`,
    type: "image",
    src: `/images/placeholders/${portrait}.svg`,
    alt: `Placeholder portrait of ${name}, photo ${index + 1}`,
  })),
  music,
  events: events.map(([eventId, status]) => ({ eventId, status })),
  bio,
  willMatch,
});

const going = [[10, "going"]];

export const clubbers = [
  ["ananya", "Ananya", 24, "she/her", "Rajpur Road", "p1", 4, ["Techno", "Melodic house", "Afro house", "Hindi indie", "Disco"], going, "Architect by day, front-left of the dance floor by night. Usually the one who knows the opener's set. Looking for people who stay till the last track.", true],
  ["kabir", "Kabir", 26, "he/him", "Jakhan", "p2", 3, ["Techno", "Drum and bass"], going, "Always near the speakers and happy to share a ride home."],
  ["ishita", "Ishita", 23, "she/her", "Dalanwala", "p3", 5, ["Melodic house", "Disco"], going, "Here for long warm-up sets and good company."],
  ["rohan", "Rohan", 25, "he/him", "Vasant Vihar", "p4", 3, ["Hip-hop", "UK Garage"], going, "I come for the music and stay for the people."],
  ["meher", "Meher", 22, "she/her", "Sahastradhara Road", "p5", 4, ["Afro house", "R&B"], going, "New in town and building a crew for weekends.", true],
  ["tanvi", "Tanvi", 24, "she/her", "Race Course", "p7", 2, ["Bollywood nights", "Disco"], going, "Dancing first, introductions later."],
  ["vihaan", "Vihaan", 25, "he/him", "Clement Town", "p8", 3, ["Techno", "Electronic"], going, "Warehouse sets, filter coffee and late drives."],
  ["naina", "Naina", 23, "she/her", "Hathibarkala", "p9", 4, ["Deep house", "Indie"], going, "Photographer who forgets to take photos once the set starts."],
  ["zoya", "Zoya", 26, "she/her", "Prem Nagar", "p10", 3, ["Techno", "Electronic"], [[11, "interested"]], "Looking for a friendly crowd and a loud floor."],
  ["sanya", "Sanya", 24, "she/her", "Kishan Nagar", "p11", 4, ["Disco", "Pop"], [[10, "interested"], [14, "interested"]], "Sunsets, terraces and anyone who will sing along."],
  ["dev", "Dev", 28, "he/him", "Mussoorie Road", "p12", 3, ["Deep house", "Jazz"], [[12, "going"]], "Slow sets, small rooms, good conversation."],
].map(person);
