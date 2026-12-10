// Demo people vibe back by design. Unvibing one removes the match and my side,
// but their vibe stays, so a reset (or a second look) can match them again.
export function keepsTheirVibe(profileId, demoEnabled) {
  return demoEnabled === true && /^demo-/.test(String(profileId));
}
