export type SpotifyRef = { kind: "track" | "album" | "playlist" | "episode"; id: string };

/** Accepts a Spotify link or URI and pulls out what we need to embed it. */
export function parseSpotify(input: string): SpotifyRef | null {
  const value = input.trim();
  if (!value) return null;
  const uri = value.match(/^spotify:(track|album|playlist|episode):([A-Za-z0-9]+)/);
  if (uri?.[1] && uri[2]) return { kind: uri[1] as SpotifyRef["kind"], id: uri[2] };
  const url = value.match(
    /open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/,
  );
  if (url?.[1] && url[2]) return { kind: url[1] as SpotifyRef["kind"], id: url[2] };
  return null;
}

export function embedUrl(kind: string, id: string) {
  return `https://open.spotify.com/embed/${kind}/${id}?utm_source=ourplace&theme=0`;
}
