// Recorded lessons on YouTube (channel @darpol2431), shown on /teaching/videos/.
// All are unlisted on YouTube, so this page is the only index of them.
//
// `recorded` is the teaching date, taken from the video title or the date the
// video description gives; `uploaded` is YouTube's own upload timestamp, which
// is what the VideoObject structured data reports. `seconds` is the length.
// Every video is spoken in Bahasa Indonesia, so titles are marked lang="id".

export interface TeachingVideo {
  id: string;
  title: string;
  recorded: string; // YYYY-MM-DD
  uploaded: string; // ISO 8601, from YouTube
  seconds: number;
  /** Short write-up. Omitted for parts of a series, which share the series write-up. */
  summary?: string;
  /** Label for a part of a series, e.g. "Part 3". */
  part?: string;
}

export interface VideoSeries {
  title: string;
  summary: string;
  videos: TeachingVideo[];
}

export interface VideoGroup {
  id: string;
  title: string;
  years: string;
  intro: string;
  videos?: TeachingVideo[];
  series?: VideoSeries[];
}

export const videoGroups: VideoGroup[] = [
  {
    id: 'calculus-1',
    title: 'Calculus 1 tutorials, Universitas Indonesia',
    years: '2024',
    intro:
      'Teaching-assistant sessions (asistensi) for Calculus 1 in the 2024 short semester at the Faculty of Computer Science. Each one is a full live session: a review of the material, then worked problems and questions from the class.',
    videos: [
      {
        id: 'JFPG3ISFv9M',
        title: 'Asistensi Kalkulus 1 04 Juli: Quiz 2 Prep',
        recorded: '2024-07-04',
        uploaded: '2024-07-04T08:45:15-07:00',
        seconds: 4237,
        summary:
          'Preparation for the second quiz: reviewing the topics it covers and working through practice problems of the kind the quiz asks.',
      },
      {
        id: 'zZfym5IzW3w',
        title: 'Asistensi Pra UTS Kalkulus SP 2024/2025 10/07/2024 Sesi 1',
        recorded: '2024-07-10',
        uploaded: '2024-07-10T00:18:52-07:00',
        seconds: 3556,
        summary:
          'Part one of the pre-midterm (pra-UTS) review: going back over the material the midterm covers and solving practice problems together.',
      },
      {
        id: '3mYgWUWzB6U',
        title: 'Asistensi Pra UTS Kalkulus SP 2024/2025 10/07/2024 Sesi 2',
        recorded: '2024-07-10',
        uploaded: '2024-07-10T03:17:33-07:00',
        seconds: 5348,
        summary:
          'Part two of the same pre-midterm review, recorded later that day: more practice problems and the questions students brought.',
      },
      {
        id: 'Zf-qWRBEE9c',
        title: 'Diskusi Kuis 4 Kalkulus Semester Pendek',
        recorded: '2024-07-30',
        uploaded: '2024-07-30T08:08:46-07:00',
        seconds: 5309,
        summary: 'A walkthrough of Quiz 4: each problem, how to approach it, and how to solve it.',
      },
    ],
  },
  {
    id: 'tutoring',
    title: 'Tutoring sessions',
    years: '2024',
    intro:
      'Long-form tutoring sessions from early 2024, each built around one topic area and spent mostly on problem solving.',
    videos: [
      {
        id: 'AbjZ5hA7tlc',
        title: 'Pengukuran dan Geometri 1',
        recorded: '2024-01-04',
        uploaded: '2024-01-17T06:58:31-08:00',
        seconds: 6515,
        summary: 'The first of two sessions on measurement and geometry, working through problems one by one.',
      },
      {
        id: 'wn-Jgs2VW8A',
        title: 'Bilangan, Himpunan, dan Fungsi',
        recorded: '2024-01-17',
        uploaded: '2024-01-17T07:10:50-08:00',
        seconds: 8514,
        summary: 'Numbers, sets and functions: the basic ideas behind each, then problems that use them.',
      },
      {
        id: '168G5J1hb-Q',
        title: 'Pengukuran dan Geometri 2',
        recorded: '2024-01-31',
        uploaded: '2024-01-31T06:34:42-08:00',
        seconds: 7429,
        summary: 'The second measurement and geometry session, continuing with more problems.',
      },
      {
        id: 'qbjwkYdDHh4',
        title: 'Computational Thinking: Asah Otak #3',
        recorded: '2024-03-01',
        uploaded: '2024-03-01T07:24:58-08:00',
        seconds: 2427,
        summary:
          'The third "Asah Otak" (brain-teaser) session: computational-thinking puzzles, solved by breaking each one down step by step.',
      },
    ],
  },
  {
    id: 'explainers',
    title: 'Short explainers',
    years: '2022-2024',
    intro: 'Stand-alone videos, each on one idea or one problem.',
    videos: [
      {
        id: 'VeBpUWI5ZEQ',
        title: 'Epsilon Delta Definition of Limit',
        recorded: '2022-09-08',
        uploaded: '2022-09-08T03:38:08-07:00',
        seconds: 454,
        summary:
          'The formal (ε-δ) definition of a limit, explained from scratch. I first made it so that I would not forget the idea myself; it has turned out to be the most-watched video here.',
      },
      {
        id: 'pDUDRRQOYfA',
        title: 'UTBK! Persamaan Kuadrat Menyinggung Persamaan Garis',
        recorded: '2024-03-01',
        uploaded: '2024-03-01T07:33:25-08:00',
        seconds: 367,
        summary:
          'An entrance-exam (UTBK) problem from a teaching interview: when is a line tangent to a parabola? Set the two equal and require the discriminant of the resulting quadratic to be zero. One known slip: the discriminant is b² − 4ac.',
      },
    ],
  },
  {
    id: 'high-school',
    title: 'High-school maths and physics',
    years: '2020-2021',
    intro:
      'My first recorded lessons, made during remote schooling in the pandemic: short videos on advanced high-school mathematics (Matematika Peminatan) and Grade 10 physics.',
    series: [
      {
        title: 'Matematika Peminatan: Trigonometri',
        summary:
          'A six-part series on trigonometry from the advanced-maths track, recorded in March and May 2021. It builds from the core identities and formulas up to longer worked problems in parts 4 and 5.',
        videos: [
          { id: '28MHjhB_gAo', title: 'Matematika Minat: Trigonometri Video 1', part: 'Part 1', recorded: '2021-03-05', uploaded: '2021-05-14T18:36:53-07:00', seconds: 805 },
          { id: 'gAy3mTRCugo', title: 'Matematika Minat: Trigonometri Video 2', part: 'Part 2', recorded: '2021-03-06', uploaded: '2021-05-14T18:38:59-07:00', seconds: 794 },
          { id: 'IQBoftef92Q', title: 'Matematika Minat: Trigonometri Video 3', part: 'Part 3', recorded: '2021-03-06', uploaded: '2021-05-14T18:39:54-07:00', seconds: 506 },
          { id: '9ibkh4loBxM', title: 'Matematika Minat: Trigonometri Video 4', part: 'Part 4', recorded: '2021-03-10', uploaded: '2021-05-14T18:40:34-07:00', seconds: 2438 },
          { id: 'pl2EXF5BpOg', title: 'Matematika Minat: Trigonometri Video 5', part: 'Part 5', recorded: '2021-03-10', uploaded: '2021-05-14T18:41:07-07:00', seconds: 1987 },
          { id: '0Z2x7fgBdP4', title: 'Matematika Minat: Trigonometri Video 6', part: 'Part 6', recorded: '2021-05-15', uploaded: '2021-05-14T18:41:44-07:00', seconds: 851 },
        ],
      },
      {
        title: 'Matematika Peminatan: Vektor',
        summary:
          'Vectors from the advanced-maths track, recorded in April and May 2020: what a vector is and how to work with vectors, from the basic operations to problems that combine them.',
        videos: [
          { id: 'wDLp_2Ci5FU', title: 'Matematika Minat: Vektor Video 1', part: 'Part 1', recorded: '2020-04-14', uploaded: '2021-04-27T20:35:08-07:00', seconds: 343 },
          { id: 'VxZICm6LA5k', title: 'Matematika Minat: Vektor Video 3', part: 'Part 3', recorded: '2020-04-23', uploaded: '2021-04-27T22:03:26-07:00', seconds: 759 },
          { id: 'FumKCuD6-no', title: 'Matematika Minat: Vektor Video 4', part: 'Part 4', recorded: '2020-05-01', uploaded: '2021-04-27T22:08:21-07:00', seconds: 456 },
        ],
      },
    ],
    videos: [
      {
        id: 'W1kNgyKSiwQ',
        title: 'Fisika Kelas 10: Impuls & Momentum dan GHS',
        recorded: '2021-06-04',
        uploaded: '2021-06-03T23:24:23-07:00',
        seconds: 1378,
        summary:
          'Grade 10 physics: impulse and momentum, then simple harmonic motion, with problems on both.',
      },
      {
        id: 'BgvlP_qHoIQ',
        title: 'Fisika: Gerak Harmonis Sederhana',
        recorded: '2020-05-06',
        uploaded: '2021-05-05T01:25:44-07:00',
        seconds: 380,
        summary: 'Simple harmonic motion (gerak harmonis sederhana): oscillating springs and pendulums, and how to describe their motion.',
      },
      {
        id: 'sn_aPPStSIA',
        title: 'Fisika Kelas 10: Tumbukan',
        recorded: '2020-04-06',
        uploaded: '2021-05-05T01:27:07-07:00',
        seconds: 204,
        summary:
          'Collisions in under four minutes: conservation of momentum and the difference between elastic and inelastic collisions. My first recording, made as the pandemic began.',
      },
    ],
  },
];

export function allVideos(): TeachingVideo[] {
  return videoGroups.flatMap((g) => [...(g.videos ?? []), ...(g.series ?? []).flatMap((s) => s.videos)]);
}

/** 4237 -> "1:10:37", 343 -> "5:42" */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 4237 -> "PT1H10M37S", for schema.org VideoObject.duration */
export function isoDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s}S`;
}

/** "2024-07-04" -> "4 Jul 2024" */
export function formatDate(date: string): string {
  return new Date(`${date}T12:00:00+07:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}

export function thumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
