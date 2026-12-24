export interface ProcessStage {
  num: string;
  discipline: string;
  name: string;
  description: string;
  x: string;
  y: string;
}

/** The four steps of the Cliqover method, shown on the homepage dial and on the website and app page. */
export const STAGES: ProcessStage[] = [
  {
    num: '01',
    discipline: 'RESEARCH & STRATEGY',
    name: 'Discover',
    description:
      'Understand your business, your audience and the challenge before we create.',
    x: '0',
    y: '-1',
  },
  {
    num: '02',
    discipline: 'BRAND & INTERFACE',
    name: 'Design',
    description:
      'Shape the strategy, identity and digital experience around your goals.',
    x: '1',
    y: '0',
  },
  {
    num: '03',
    discipline: 'CODE & MOTION',
    name: 'Build',
    description:
      'Bring ideas to life through creativity, code, content and technology.',
    x: '0',
    y: '1',
  },
  {
    num: '04',
    discipline: 'LAUNCH & SCALE',
    name: 'Grow',
    description:
      'Launch, measure, refine and turn good work into lasting growth.',
    x: '-1',
    y: '0',
  },
];
