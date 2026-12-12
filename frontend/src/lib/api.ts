import type { CSSProperties } from "react";

export type UserRole = "host" | "guest";

export type AppUser = {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  birthday: string | null;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
};

export type SignupPayload = {
  firstName: string;
  lastName: string;
  birthday: string;
};

export type UpdateProfilePayload = {
  firstName: string;
  lastName: string;
  birthday: string;
};

export type AuthSession = {
  customToken: string;
  user: AppUser;
};

export type SignupPendingResponse = {
  message: string;
};

export class ApiError extends Error {
  code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

export type ImageRecord = {
  id: number;
  imageUrl: string;
  date: string;
  partyId: number | null;
  eventId: number | null;
  teamId: number | null;
  userIds: number[];
  homepage: boolean;
  notes: string;
  uploadedAt: string;
};

export type PartyRecord = {
  id: number;
  label: string;
  date: string;
  summary: string;
  partifulUrl: string;
  mediaUrl: string;
  mediaWidth: number;
  mediaHeight: number;
  mediaPosX: number;
  mediaPosY: number;
  mediaCropWidth: number;
  mediaCropHeight: number;
  themePrimary: string;
  themeAccent: string;
  themeBackground: string;
  themeFont: string;
  byom: boolean;
};

export const DEFAULT_PARTY_THEME_PRIMARY = "#f2b8c4";
export const DEFAULT_PARTY_THEME_ACCENT = "#b8926a";
export const DEFAULT_PARTY_THEME_BACKGROUND = "#030303";
export const DEFAULT_PARTY_THEME_FONT = "cinzel-decorative";

export const DEFAULT_PARTY_MEDIA_WIDTH = 360;
export const DEFAULT_PARTY_MEDIA_HEIGHT = 440;
export const MIN_PARTY_MEDIA_WIDTH = 180;
export const MAX_PARTY_MEDIA_WIDTH = 640;
export const MIN_PARTY_MEDIA_HEIGHT = 140;
export const MAX_PARTY_MEDIA_HEIGHT = 760;

export function partyMediaFrameSize(width?: number, height?: number) {
  const nextWidth = width && width > 0 ? width : DEFAULT_PARTY_MEDIA_WIDTH;
  const nextHeight = height && height > 0 ? height : DEFAULT_PARTY_MEDIA_HEIGHT;
  return {
    width: Math.min(MAX_PARTY_MEDIA_WIDTH, Math.max(MIN_PARTY_MEDIA_WIDTH, nextWidth)),
    height: Math.min(MAX_PARTY_MEDIA_HEIGHT, Math.max(MIN_PARTY_MEDIA_HEIGHT, nextHeight)),
  };
}

export function partyMediaPosition(value?: number) {
  if (value == null || Number.isNaN(value)) {
    return 50;
  }
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function partyMediaObjectPosition(posX?: number, posY?: number) {
  return `${partyMediaPosition(posX)}% ${partyMediaPosition(posY)}%`;
}

export function partyMediaFrameStyle(width: number, height: number): CSSProperties {
  return {
    "--party-media-width": `${width}px`,
    "--party-media-height": `${height}px`,
    "--party-media-aspect": `${width} / ${height}`,
  } as CSSProperties;
}

export type PartyThemeFontOption = {
  id: string;
  label: string;
  family: string;
};

export const PARTY_THEME_FONTS: PartyThemeFontOption[] = [
  { id: "cinzel-decorative", label: "Cinzel Decorative", family: '"Cinzel Decorative", Cinzel, Georgia, serif' },
  { id: "playfair-display", label: "Playfair Display", family: '"Playfair Display", Georgia, serif' },
  { id: "great-vibes", label: "Great Vibes", family: '"Great Vibes", "Brush Script MT", cursive' },
  { id: "bebas-neue", label: "Bebas Neue", family: '"Bebas Neue", Impact, "Arial Narrow", sans-serif' },
  { id: "pacifico", label: "Pacifico", family: 'Pacifico, "Comic Sans MS", cursive' },
  { id: "abril-fatface", label: "Abril Fatface", family: '"Abril Fatface", Georgia, serif' },
  { id: "lobster", label: "Lobster", family: 'Lobster, "Brush Script MT", cursive' },
  { id: "righteous", label: "Righteous", family: "Righteous, Impact, sans-serif" },
  { id: "orbitron", label: "Orbitron", family: 'Orbitron, "Segoe UI", sans-serif' },
  { id: "press-start-2p", label: "Press Start 2P", family: '"Press Start 2P", "Courier New", monospace' },
  { id: "bangers", label: "Bangers", family: "Bangers, Impact, sans-serif" },
  { id: "dancing-script", label: "Dancing Script", family: '"Dancing Script", "Brush Script MT", cursive' },
  { id: "unifrakturmaguntia", label: "Unifraktur Maguntia", family: 'UnifrakturMaguntia, "Times New Roman", serif' },
  { id: "fredoka", label: "Fredoka", family: 'Fredoka, "Trebuchet MS", sans-serif' },
  { id: "archivo-black", label: "Archivo Black", family: '"Archivo Black", Impact, sans-serif' },
];

const partyThemeFontById = new Map(PARTY_THEME_FONTS.map((font) => [font.id, font]));

export function normalizePartyThemeHex(value: string | undefined, fallback: string) {
  const trimmed = (value || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return fallback;
}

export function normalizePartyThemeFont(value: string | undefined) {
  const id = (value || "").trim().toLowerCase();
  return partyThemeFontById.has(id) ? id : DEFAULT_PARTY_THEME_FONT;
}

export function partyThemeFontFamily(value: string | undefined) {
  const font = partyThemeFontById.get(normalizePartyThemeFont(value));
  return font?.family || partyThemeFontById.get(DEFAULT_PARTY_THEME_FONT)!.family;
}

export function partyThemeStyle(party: {
  themePrimary?: string;
  themeAccent?: string;
  themeBackground?: string;
  themeFont?: string;
}): Record<string, string> {
  return {
    "--party-theme-primary": normalizePartyThemeHex(party.themePrimary, DEFAULT_PARTY_THEME_PRIMARY),
    "--party-theme-accent": normalizePartyThemeHex(party.themeAccent, DEFAULT_PARTY_THEME_ACCENT),
    "--party-theme-background": normalizePartyThemeHex(party.themeBackground, DEFAULT_PARTY_THEME_BACKGROUND),
    "--party-theme-font": partyThemeFontFamily(party.themeFont),
  };
}

export function partyRouteIdentifier(party: Pick<PartyRecord, "id" | "label">) {
  const slug = party.label
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `party-${party.id}`;
}

export type PartyRsvpStatus = "going" | "maybe" | "not_going";

export type PartyAttendeeRecord = {
  id: number;
  partyId: number;
  userId: number | null;
  firstName: string;
  lastName: string;
  email: string;
  plusOneOf: number | null;
  note: string;
  rsvpStatus: PartyRsvpStatus;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type PartySignupItemRecord = {
  id: number;
  partyId: number;
  userId: number | null;
  label: string;
  note: string;
  hostCreated: boolean;
  sortOrder: number;
  createdAt: string;
};

export type CreatePartySignupItemPayload = {
  label?: string;
  note?: string;
  hostCreated?: boolean;
};

export type UpdatePartySignupItemPayload = {
  label?: string;
  note?: string;
  claim?: boolean;
};

export type EventType = "0" | "1";

export const eventTypeLabels: Record<EventType, string> = {
  "0": "Costume Contest",
  "1": "Bracket",
};

export type EventRecord = {
  id: number;
  label: string;
  partyId: number | null;
  startDate: string | null;
  endDate: string | null;
  completedAt: string | null;
  type: EventType;
  description: string;
  metadata: Record<string, unknown>;
};

export function eventRouteIdentifier(event: EventRecord) {
  const slug = event.label
    .trim()
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `event-${event.id}`;
}

export type EventUserRecord = {
  eventId: number;
  userId: number;
  contestant: boolean;
  metadata: Record<string, unknown>;
};

export type EventTeamRecord = {
  id: number;
  eventId: number;
  name: string;
  userIds: number[];
  metadata: Record<string, unknown>;
};

export type EventVoteRecord = {
  eventId: number;
  userId: number;
  metadata: Record<string, unknown>;
};

export type EventAttendeeRecord = {
  eventId: number;
  userId: number;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type BracketParticipant = {
  key: string;
  type: "individual" | "team";
  userIds: number[];
  teamId?: number | null;
  label: string;
};

export type EventRoundRecord = {
  id: number;
  eventId: number;
  roundNumber: number;
  position: number;
  participantOne: BracketParticipant | null;
  participantTwo: BracketParticipant | null;
  winner: BracketParticipant | null;
  completedAt: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type EventDetail = {
  event: EventRecord;
  users: EventUserRecord[];
  teams: EventTeamRecord[];
  attendees: EventAttendeeRecord[];
  rounds: EventRoundRecord[];
};

export type CreateContestantPayload = {
  userIds: number[];
  teamName?: string;
  costume?: string;
  team: boolean;
};

export type CreateContestantResponse = {
  detail: EventDetail;
  team?: EventTeamRecord;
};

export type CreatePartyPayload = {
  label: string;
  date: string;
  summary?: string;
  partifulUrl?: string;
  mediaUrl?: string;
  mediaWidth?: number;
  mediaHeight?: number;
  mediaPosX?: number;
  mediaPosY?: number;
  mediaCropWidth?: number;
  mediaCropHeight?: number;
  themePrimary?: string;
  themeAccent?: string;
  themeBackground?: string;
  themeFont?: string;
  byom?: boolean;
};

export type MediaSearchType = "image" | "gif";

export type MediaSearchItem = {
  title: string;
  link: string;
  thumbnail: string;
  context: string;
  mime: string;
};

export type CreatePartyAttendeePayload = {
  userId?: number;
  firstName?: string;
  lastName?: string;
  email?: string;
  plusOneOf?: number;
  note?: string;
  rsvpStatus?: PartyRsvpStatus;
  metadata?: Record<string, unknown>;
};

export type CreateEventPayload = {
  label: string;
  partyId?: number | null;
  startDate?: string;
  endDate?: string;
  type: EventType;
  description: string;
  metadata?: Record<string, unknown>;
};

export type UploadImageOptions = {
  partyId?: number | null;
  eventId?: number | null;
  teamId?: number | null;
  homepage?: boolean;
  notes?: string;
  userIds?: number[];
};

export type SendEmailPayload = {
  to: string;
  subject: string;
  message: string;
};

export type SendEmailResponse = {
  id: string;
};

export type HomepageContent = {
  html: string;
  images: ImageRecord[];
};

export type HTMLDraftPayload = {
  type: "homepage";
  instructions: string;
  existingHtml: string;
  imageUrls?: string[];
};

export type HTMLDraftResponse = {
  html: string;
};

export type PartySummaryRevisePayload = {
  title: string;
  summary: string;
};

export type PartySummaryReviseResponse = {
  summary: string;
};

export type PartyThemeSuggestPayload = {
  title: string;
  summary: string;
};

export type PartyThemeSuggestResponse = {
  themePrimary: string;
  themeAccent: string;
  themeBackground: string;
  themeFont: string;
};

export type AIImageUploadResponse = {
  imageUrl: string;
};

async function publicFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body.error === "string" ? body.error : "request failed";
    const code = typeof body.code === "string" ? body.code : undefined;
    throw new ApiError(message, code);
  }

  return body as T;
}

async function apiFetch<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (!(init?.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
  });

  const body = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body.error === "string" ? body.error : "request failed";
    const code = typeof body.code === "string" ? body.code : undefined;
    throw new ApiError(message, code);
  }

  return body as T;
}

export function loginUser(email: string, password: string) {
  return publicFetch<AuthSession>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function signupUser(email: string, password: string, profile: SignupPayload) {
  return publicFetch<SignupPendingResponse>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ email, password, ...profile }),
  });
}

export function confirmSignup(token: string) {
  return publicFetch<AuthSession>("/auth/confirm-signup", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
}

export function resendSignupConfirmation(email: string) {
  return publicFetch<SignupPendingResponse>("/auth/resend-confirmation", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function requestPasswordReset(email: string) {
  return publicFetch<{ message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function resetPasswordWithToken(token: string, password: string) {
  return publicFetch<{ message: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export function getSession(token: string) {
  return apiFetch<AppUser>("/auth/session", token);
}

export function updateProfile(token: string, payload: UpdateProfilePayload) {
  return apiFetch<AppUser>("/users/me", token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function uploadAvatar(token: string, file: File) {
  const formData = new FormData();
  formData.append("image", file);
  return apiFetch<AppUser>("/users/me/avatar", token, {
    method: "POST",
    body: formData,
  });
}

export function listImages(token: string) {
  return apiFetch<ImageRecord[] | null>("/images", token).then((images) => images ?? []);
}

export function listParties(token: string) {
  return apiFetch<PartyRecord[] | null>("/parties", token).then((parties) => parties ?? []);
}

export function getParty(token: string, id: number) {
  return apiFetch<PartyRecord>(`/parties/${id}`, token);
}

export function searchMedia(token: string, query: string, type: MediaSearchType) {
  const params = new URLSearchParams({
    q: query,
    type,
  });
  return apiFetch<{ items: MediaSearchItem[] | null }>(`/media/search?${params.toString()}`, token).then(
    (response) => response.items ?? [],
  );
}

export function saveMediaFromURL(token: string, url: string) {
  return apiFetch<{ imageUrl: string }>("/media/from-url", token, {
    method: "POST",
    body: JSON.stringify({ url }),
  });
}

export function uploadPartyMedia(token: string, file: File) {
  const formData = new FormData();
  formData.append("image", file);
  return apiFetch<{ imageUrl: string }>("/media/upload", token, {
    method: "POST",
    body: formData,
  });
}

export function createParty(token: string, payload: CreatePartyPayload) {
  return apiFetch<PartyRecord>("/parties", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateParty(token: string, id: number, payload: CreatePartyPayload) {
  return apiFetch<PartyRecord>(`/parties/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteParty(token: string, id: number) {
  return apiFetch<Record<string, never>>(`/parties/${id}`, token, {
    method: "DELETE",
  });
}

export function sendPartyInvite(token: string, id: number, options?: { test?: boolean }) {
  return apiFetch<{ sent: number; test?: boolean }>(`/parties/${id}/invite`, token, {
    method: "POST",
    body: JSON.stringify(options?.test ? { test: true } : {}),
  });
}

export function listPartyAttendees(token: string, partyId: number) {
  return apiFetch<PartyAttendeeRecord[] | null>(`/parties/${partyId}/attendees`, token).then(
    (attendees) => attendees ?? [],
  );
}

export function addPartyAttendee(token: string, partyId: number, payload: CreatePartyAttendeePayload = {}) {
  return apiFetch<PartyAttendeeRecord>(`/parties/${partyId}/attendees`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function removePartyAttendee(token: string, partyId: number, attendeeId: number) {
  return apiFetch<Record<string, never>>(`/parties/${partyId}/attendees/${attendeeId}`, token, {
    method: "DELETE",
  });
}

export function listPartySignupItems(token: string, partyId: number) {
  return apiFetch<PartySignupItemRecord[] | null>(`/parties/${partyId}/signup-items`, token).then(
    (items) => items ?? [],
  );
}

export function createPartySignupItem(token: string, partyId: number, payload: CreatePartySignupItemPayload = {}) {
  return apiFetch<PartySignupItemRecord>(`/parties/${partyId}/signup-items`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updatePartySignupItem(
  token: string,
  partyId: number,
  itemId: number,
  payload: UpdatePartySignupItemPayload,
) {
  return apiFetch<PartySignupItemRecord>(`/parties/${partyId}/signup-items/${itemId}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deletePartySignupItem(token: string, partyId: number, itemId: number) {
  return apiFetch<Record<string, never>>(`/parties/${partyId}/signup-items/${itemId}`, token, {
    method: "DELETE",
  });
}

export function listEvents(token: string) {
  return apiFetch<EventRecord[] | null>("/events", token).then((events) => events ?? []);
}

export function createEvent(token: string, payload: CreateEventPayload) {
  return apiFetch<EventRecord>("/events", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(token: string, id: number) {
  return apiFetch<Record<string, never>>(`/events/${id}`, token, {
    method: "DELETE",
  });
}

export function startBracketEvent(token: string, id: number, participants: BracketParticipant[]) {
  return apiFetch<EventDetail>(`/events/${id}/bracket/start`, token, {
    method: "POST",
    body: JSON.stringify({ participants }),
  });
}

export function reportBracketWinner(token: string, id: number, roundId: number, winnerKey: string) {
  return apiFetch<EventDetail>(`/events/${id}/bracket/report`, token, {
    method: "POST",
    body: JSON.stringify({ roundId, winnerKey }),
  });
}

export function getEventDetail(token: string, id: number) {
  return apiFetch<EventDetail>(`/events/${id}`, token);
}

export function updateEventMetadata(token: string, id: number, metadata: Record<string, unknown>) {
  return apiFetch<EventRecord>(`/events/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ metadata }),
  });
}

export function startEvent(token: string, id: number) {
  return apiFetch<EventRecord>(`/events/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ startNow: true }),
  });
}

export function completeEvent(token: string, id: number) {
  return apiFetch<EventRecord>(`/events/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ completeNow: true }),
  });
}

export function createEventContestant(token: string, id: number, payload: CreateContestantPayload) {
  return apiFetch<CreateContestantResponse>(`/events/${id}/contestants`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteEventContestant(token: string, id: number, payload: { userIds: number[]; teamId?: number | null }) {
  return apiFetch<EventDetail>(`/events/${id}/contestants`, token, {
    method: "DELETE",
    body: JSON.stringify(payload),
  });
}

export function submitEventVote(token: string, id: number, metadata: Record<string, unknown>) {
  return apiFetch<EventVoteRecord>(`/events/${id}/votes`, token, {
    method: "POST",
    body: JSON.stringify({ metadata }),
  });
}

export function listEventVotes(token: string, id: number) {
  return apiFetch<EventVoteRecord[] | null>(`/events/${id}/votes`, token).then((votes) => votes ?? []);
}

export function listEventAttendees(token: string, id: number) {
  return apiFetch<EventAttendeeRecord[] | null>(`/events/${id}/attendees`, token).then((attendees) => attendees ?? []);
}

export function addEventAttendee(token: string, id: number, payload: { userId?: number; metadata?: Record<string, unknown> } = {}) {
  return apiFetch<EventAttendeeRecord>(`/events/${id}/attendees`, token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function removeEventAttendee(token: string, id: number, userId?: number) {
  return apiFetch<Record<string, never>>(`/events/${id}/attendees`, token, {
    method: "DELETE",
    body: JSON.stringify(userId ? { userId } : {}),
  });
}

export function getHomepage(token: string) {
  return apiFetch<HomepageContent>("/homepage", token);
}

export function getHomepageImages() {
  return publicFetch<ImageRecord[] | null>("/homepage/images").then((images) => images ?? []);
}

export function updateHomepage(token: string, html: string) {
  return apiFetch<HomepageContent>("/homepage", token, {
    method: "PATCH",
    body: JSON.stringify({ html }),
  });
}

export function generateHTMLDraft(token: string, payload: HTMLDraftPayload) {
  return apiFetch<HTMLDraftResponse>("/ai/html-draft", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function revisePartySummary(token: string, payload: PartySummaryRevisePayload) {
  return apiFetch<PartySummaryReviseResponse>("/ai/party-summary-revise", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function suggestPartyTheme(token: string, payload: PartyThemeSuggestPayload) {
  return apiFetch<PartyThemeSuggestResponse>("/ai/party-theme-suggest", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function uploadAIImage(token: string, file: File) {
  const formData = new FormData();
  formData.append("image", file);

  return apiFetch<AIImageUploadResponse>("/ai/images", token, {
    method: "POST",
    body: formData,
  });
}

export function listUsers(token: string) {
  return apiFetch<AppUser[] | null>("/users", token).then((users) => users ?? []);
}

export function deleteUser(token: string, id: number) {
  return apiFetch<Record<string, never>>(`/users/${id}`, token, {
    method: "DELETE",
  });
}

export function sendUserPasswordReset(token: string, id: number) {
  return apiFetch<{ message: string; delivery?: string; email?: string }>(`/users/${id}/password-reset`, token, {
    method: "POST",
  });
}

export function uploadImage(token: string, file: File, date: string, options: UploadImageOptions = {}) {
  const formData = new FormData();
  formData.append("image", file);
  if (date) {
    formData.append("date", date);
  }
  if (options.partyId) {
    formData.append("partyId", String(options.partyId));
  }
  if (options.eventId) {
    formData.append("eventId", String(options.eventId));
  }
  if (options.teamId) {
    formData.append("teamId", String(options.teamId));
  }
  if (options.homepage) {
    formData.append("homepage", "true");
  }
  if (options.notes) {
    formData.append("notes", options.notes);
  }
  if (options.userIds) {
    options.userIds.forEach((userId) => formData.append("userIds", String(userId)));
  }

  return apiFetch<ImageRecord>("/images", token, {
    method: "POST",
    body: formData,
  });
}

export function deleteImage(token: string, id: number) {
  return apiFetch<Record<string, never>>(`/images/${id}`, token, {
    method: "DELETE",
  });
}

export function updateImageHomepage(token: string, id: number, homepage: boolean) {
  return apiFetch<ImageRecord>(`/images/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ homepage }),
  });
}

export function updateImageTags(token: string, id: number, userIds: number[]) {
  return apiFetch<ImageRecord>(`/images/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify({ userIds }),
  });
}

export function updateImageEventAssignment(token: string, id: number, payload: { eventId?: number; teamId?: number; userIds?: number[] }) {
  return apiFetch<ImageRecord>(`/images/${id}`, token, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function sendHostEmail(token: string, payload: SendEmailPayload) {
  return apiFetch<SendEmailResponse>("/emails", token, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
