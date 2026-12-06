export type DemoVideo = {
  file?: string
  mp4?: string
  source: string
  credit: string
  note?: string
}

function youtube(id: string, note?: string): DemoVideo {
  return {
    source: `https://www.youtube.com/watch?v=${id}`,
    credit: 'YouTube 原视频',
    note,
  }
}

const cc0 = (slug: string): DemoVideo => ({
  file: `${slug}.mp4`,
  source: `https://github.com/namnq/workout-free-videos/blob/v2.0.0/media/video/${slug}.mp4`,
  credit: 'Workout Free Videos · CC0',
})

const strengthLog = (slug: string, note?: string): DemoVideo => ({
  file: `${slug}.mp4`,
  source: `https://www.strengthlog.com/${slug}/`,
  credit: 'StrengthLog',
  note,
})

export const EXERCISE_VIDEOS: Readonly<Record<string, DemoVideo | undefined>> = {
  'db-rdl': strengthLog('dumbbell-romanian-deadlift'),
  'db-sl-rdl': youtube('gPE_sXiQHrs'),
  'glute-bridge': youtube('Y7eJutNBqok'),
  'sl-glute-bridge': strengthLog('one-legged-glute-bridge'),
  'goblet-squat': strengthLog('goblet-squat'),
  'goblet-squat-tempo': strengthLog('goblet-squat', '视频示范动作轨迹。训练时按本页的 3–1–1 节奏完成。'),
  'sumo-squat': youtube('A_YMt3r9pBI'),
  'reverse-lunge': strengthLog('reverse-dumbbell-lunge'),
  'bulgarian': youtube('p0ZwhGPfJe8'),
  'farmer-walk': youtube('nqGfgIVteoM'),
  'bent-row': youtube('yrkXOpp2714'),
  'one-arm-row': strengthLog('dumbbell-row'),
  'rear-delt-fly': strengthLog('reverse-dumbbell-flyes'),
  'scaption': youtube('XOAIGRH90RY'),
  'shrug': cc0('dumbbell-shrug'),
  'floor-press': strengthLog('dumbbell-floor-press'),
  'seated-press': strengthLog('seated-dumbbell-shoulder-press'),
  'lateral-raise': cc0('dumbbell-lateral-raise'),
  'close-pushup': strengthLog('close-grip-push-up'),
  'oh-tricep-ext': youtube('7h3lG2WnLXg'),
  'db-curl': strengthLog('dumbbell-curl'),
  'hammer-curl': strengthLog('hammer-curl'),
  'concentration-curl': strengthLog('concentration-curl'),
  'dead-bug': strengthLog('dead-bugs'),
  'bird-dog': {
    mp4: 'https://video.wixstatic.com/video/953634_c2f010531afc4a7381b79b4e5a8a0300/360p/mp4/file.mp4#t=29',
    source: 'https://www.livinghealthcare.net.au/post/bird-dog-exercises',
    credit: 'Living Health Care 真人示范',
  },
  'side-plank': youtube('44ND4bOB-T0'),
  'plank': youtube('3QZlgJ40LfU'),
  'cat-cow': youtube('MSBOBAIeLqI'),
  'wall-angel': {
    mp4: 'https://video.wixstatic.com/video/953634_be5ebfe0d80c4196bfceea8b79f1ecf7/360p/mp4/file.mp4#t=21,38',
    source: 'https://www.livinghealthcare.net.au/post/wall-angels-exercise',
    credit: 'Living Health Care 真人示范',
    note: '看示范者如何背靠墙，把手臂由 W 向上滑到 Y，再放回 W。',
  },
  'hip-flexor-stretch': youtube('K5EZ8ztNEcw'),
  'worlds-greatest': youtube('BTtiwMlXUVs'),
  'chest-stretch': youtube('jftkCSSW7y8'),
  'neck-stretch': youtube('54y0JAT46vE'),
}
