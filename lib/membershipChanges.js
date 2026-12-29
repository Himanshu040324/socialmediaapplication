// The communities that this browser tab has joined or left. The Back button shows
// pages that were loaded before that, so they have to be brought up to date.
const changes = [];

// How many changes there were when each page arrived. The key is an object or array
// that came with the page, because Back and Forward show the page with the same one.
const arrivals = new WeakMap();

export function rememberMembership(communityId, isMember) {
  changes.push({ communityId, isMember });
}

export function noteArrival(pageData) {
  if (!arrivals.has(pageData)) arrivals.set(pageData, changes.length);
}

function getLaterChanges(pageData) {
  noteArrival(pageData);
  return changes.slice(arrivals.get(pageData));
}

// Whether the user has joined or left any community since the page arrived.
export function isOutdated(pageData) {
  return getLaterChanges(pageData).length > 0;
}

// The same membership after joining or leaving.
export function changeMembership(membership, isMember) {
  if (membership.isMember === isMember) return membership;
  return { isMember, memberCount: membership.memberCount + (isMember ? 1 : -1) };
}

// Brings a membership up to date with what was saved after it arrived.
export function applyLaterChanges(communityId, membership) {
  const lastChange = getLaterChanges(membership).findLast(
    (change) => change.communityId === communityId,
  );
  return lastChange
    ? changeMembership(membership, lastChange.isMember)
    : membership;
}
