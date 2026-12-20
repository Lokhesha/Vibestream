import type { Track } from "@/types/music";

// Public Audius tracks keep the UI playable while a discovery request retries.
// They are only a safety net; normal sessions replace them with live results.
const stream = (id: string) => `https://api.audius.co/v1/tracks/${id}/stream?app_name=VibeStream`;

export const demoTracks: Track[] = [
  {
    id: "Zp6ZvE7",
    title: "Str8 MissiLLz Mix",
    artist: "@iLLPeTiLL",
    artworkUrl: "https://cn3.mainnet.audiusindex.org/content/baeaaaiqseaivdcg5leyzkmsmxz5lw3tdjxjdcnkmjw4xqvukzf7yz2idhas6q/480x480.jpg",
    duration: 856,
    genre: "Dubstep",
    playCount: 3883,
    streamUrl: stream("Zp6ZvE7"),
    source: "audius",
  },
  {
    id: "bpP18AM",
    title: "Baila - Rixx",
    artist: "RIXX",
    artworkUrl: "https://v.monophonic.digital/content/baeaaaiqsec6q7s3oo7kv6a7jv2ga3ex7bdmryez6ghkxtj4ynkpcvqyxffnl2/480x480.jpg",
    duration: 252,
    genre: "Electronic",
    playCount: 2708,
    streamUrl: stream("bpP18AM"),
    source: "audius",
  },
  {
    id: "zbG67m7",
    title: "A voicemail I got from a Burger King in Houston",
    artist: "Ronnie Stelly",
    artworkUrl: "https://audius-content-8.figment.io/content/baeaaaiqsecavm5vptduiwyt6c7io2paxzb7ekue5kwz55aife5t5mvownhdrs/480x480.jpg",
    duration: 232,
    genre: "Electronic",
    playCount: 595,
    streamUrl: stream("zbG67m7"),
    source: "audius",
  },
  {
    id: "vjjmm6K",
    title: "Doomsday",
    artist: "Fer Bronckers",
    artworkUrl: "https://val020.open-audio-validator.com/content/baeaaaiqsech7aq4l5d3ttdj3lpuvwpwdk7kzckupycbyudh35b7pqmrylv6oo/480x480.jpg",
    duration: 224,
    genre: "Trance",
    playCount: 987,
    streamUrl: stream("vjjmm6K"),
    source: "audius",
  },
];
