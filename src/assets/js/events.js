/**
 * Place each event when the Events page opens.
 * An event stays under Upcoming through the end of its last day in Ontario.
 */

import { isUpcoming, torontoToday } from "./ontario-date.js";

export function placeEvents(root, today = torontoToday()) {
  if (!root) return;
  const upcomingList = root.querySelector('[data-gc-events-list="upcoming"]');
  const pastList = root.querySelector('[data-gc-events-list="past"]');
  if (!upcomingList || !pastList) return;

  const upcoming = [];
  const past = [];
  for (const item of root.querySelectorAll("[data-event-end]")) {
    const end = item.getAttribute("data-event-end") || "";
    const start = item.getAttribute("data-event-start") || end;
    const row = { item, start, end };
    if (isUpcoming(end, today)) upcoming.push(row);
    else past.push(row);
  }

  upcoming.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  past.sort((a, b) => b.end.localeCompare(a.end) || b.start.localeCompare(a.start));

  for (const row of upcoming) upcomingList.append(row.item);
  for (const row of past) pastList.append(row.item);

  const hasUpcoming = upcoming.length > 0;
  const hasPast = past.length > 0;
  const upcomingGroup = root.querySelector('[data-gc-events-group="upcoming"]');
  const pastGroup = root.querySelector('[data-gc-events-group="past"]');
  if (upcomingGroup) upcomingGroup.hidden = !hasUpcoming;
  if (pastGroup) pastGroup.hidden = !hasPast;
  const empty = root.querySelector("[data-gc-events-empty]");
  if (empty) empty.hidden = hasUpcoming || hasPast;
}

export function initEvents() {
  placeEvents(document.querySelector("[data-gc-events]"));
}
