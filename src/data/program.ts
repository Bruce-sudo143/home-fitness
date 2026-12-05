export type PersonId = 'me' | 'wife'

export interface Person {
  id: PersonId
  name: string
  goal: string
  /** 'weekdays'：固定星期（1=周一…7=周日）；'rotation'：不固定，按 A→B→C 顺延 */
  schedule: { mode: 'weekdays'; days: number[] } | { mode: 'rotation' }
}

export interface Prescription {
  exerciseId: string
  sets: number
  /** 次数区间（time 类为秒，distance 类为米） */
  min: number
  max: number
  /** 每侧计 */
  perSide?: boolean
  /** 做到力竭（max 仅为参考） */
  toFailure?: boolean
  /** 建议起始重量 kg（自重/计时动作省略） */
  startKg?: number
  /** 双重渐进：所有组都达到 max 后，下次加重的幅度 */
  stepKg?: number
  restSec: number
  /** 节奏，例如 "3-1-1"（离心-停顿-向心） */
  tempo?: string
  note?: string
}

export interface MobilityItem {
  exerciseId: string
  /** 显示用剂量，如 "10 次" / "每侧 30 秒" */
  dose: string
}

export interface Session {
  id: 'A' | 'B' | 'C'
  title: string
  focus: string
  warmup: MobilityItem[]
  main: Prescription[]
  cooldown: MobilityItem[]
}

export interface Program {
  personId: PersonId
  sessions: Session[]
}

/** 可调哑铃的上限：到顶后不再加重，改为加次数/放慢离心/加停顿 */
export const MAX_DUMBBELL_KG = 12.5
export const MIN_DUMBBELL_KG = 2

export const PEOPLE: Person[] = [
  { id: 'wife', name: '老婆', goal: '改善久坐体态 · 强身健体', schedule: { mode: 'weekdays', days: [1, 3, 5] } },
  { id: 'me', name: '我', goal: '维持形体 · 手臂与肩', schedule: { mode: 'rotation' } },
]

const WARMUP: MobilityItem[] = [
  { exerciseId: 'cat-cow', dose: '10 次' },
  { exerciseId: 'wall-angel', dose: '10 次' },
  { exerciseId: 'hip-flexor-stretch', dose: '每侧 30 秒' },
]

const COOLDOWN: MobilityItem[] = [
  { exerciseId: 'chest-stretch', dose: '每侧 30 秒' },
  { exerciseId: 'hip-flexor-stretch', dose: '每侧 45 秒' },
  { exerciseId: 'neck-stretch', dose: '每侧 20 秒' },
]

export const WIFE_PROGRAM: Program = {
  personId: 'wife',
  sessions: [
    {
      id: 'A', title: '后链与背', focus: '唤醒臀腿 · 拉回肩膀', warmup: WARMUP, cooldown: COOLDOWN,
      main: [
        { exerciseId: 'db-rdl', sets: 3, min: 10, max: 12, startKg: 6, stepKg: 1, restSec: 75 },
        { exerciseId: 'bent-row', sets: 3, min: 10, max: 12, startKg: 4, stepKg: 1, restSec: 75 },
        { exerciseId: 'glute-bridge', sets: 3, min: 12, max: 15, startKg: 8, stepKg: 2, restSec: 60 },
        { exerciseId: 'rear-delt-fly', sets: 3, min: 12, max: 15, startKg: 2, stepKg: 0.5, restSec: 45 },
        { exerciseId: 'dead-bug', sets: 3, min: 8, max: 10, perSide: true, restSec: 45 },
      ],
    },
    {
      id: 'B', title: '全身力量', focus: '腿 · 背 · 肩均衡发展', warmup: WARMUP, cooldown: COOLDOWN,
      main: [
        { exerciseId: 'goblet-squat', sets: 3, min: 10, max: 12, startKg: 6, stepKg: 1, restSec: 75 },
        { exerciseId: 'one-arm-row', sets: 3, min: 10, max: 12, perSide: true, startKg: 5, stepKg: 1, restSec: 60 },
        { exerciseId: 'seated-press', sets: 3, min: 8, max: 10, startKg: 3, stepKg: 1, restSec: 75 },
        { exerciseId: 'lateral-raise', sets: 2, min: 12, max: 15, startKg: 2, stepKg: 0.5, restSec: 45 },
        { exerciseId: 'bird-dog', sets: 3, min: 8, max: 10, perSide: true, restSec: 45 },
      ],
    },
    {
      id: 'C', title: '体态与核心', focus: '打开胸廓 · 稳定骨盆', warmup: WARMUP, cooldown: COOLDOWN,
      main: [
        { exerciseId: 'reverse-lunge', sets: 3, min: 8, max: 10, perSide: true, startKg: 4, stepKg: 1, restSec: 75 },
        { exerciseId: 'floor-press', sets: 3, min: 10, max: 12, startKg: 4, stepKg: 1, restSec: 60 },
        { exerciseId: 'scaption', sets: 3, min: 10, max: 12, startKg: 2, stepKg: 0.5, restSec: 45 },
        { exerciseId: 'sumo-squat', sets: 3, min: 12, max: 15, startKg: 8, stepKg: 2, restSec: 60 },
        { exerciseId: 'side-plank', sets: 3, min: 20, max: 40, perSide: true, restSec: 30 },
      ],
    },
  ],
}

export const ME_PROGRAM: Program = {
  personId: 'me',
  sessions: [
    {
      id: 'A', title: '推 · 三头', focus: '胸 · 肩 · 肱三头', warmup: [
        { exerciseId: 'wall-angel', dose: '10 次' },
        { exerciseId: 'worlds-greatest', dose: '每侧 5 次' },
      ], cooldown: [{ exerciseId: 'chest-stretch', dose: '每侧 30 秒' }],
      main: [
        { exerciseId: 'floor-press', sets: 4, min: 10, max: 12, startKg: 12.5, stepKg: 2.5, restSec: 90, tempo: '3-1-1', note: '到顶后靠底部停顿和慢放加难度' },
        { exerciseId: 'seated-press', sets: 4, min: 8, max: 12, startKg: 10, stepKg: 2.5, restSec: 90 },
        { exerciseId: 'lateral-raise', sets: 3, min: 12, max: 15, startKg: 5, stepKg: 1, restSec: 60 },
        { exerciseId: 'oh-tricep-ext', sets: 3, min: 10, max: 12, startKg: 12.5, stepKg: 2.5, restSec: 60 },
        { exerciseId: 'close-pushup', sets: 3, min: 8, max: 20, toFailure: true, restSec: 60 },
      ],
    },
    {
      id: 'B', title: '拉 · 二头', focus: '背 · 肩后束 · 肱二头', warmup: [
        { exerciseId: 'cat-cow', dose: '10 次' },
        { exerciseId: 'wall-angel', dose: '10 次' },
      ], cooldown: [{ exerciseId: 'neck-stretch', dose: '每侧 20 秒' }],
      main: [
        { exerciseId: 'one-arm-row', sets: 4, min: 10, max: 12, perSide: true, startKg: 12.5, stepKg: 2.5, restSec: 75, tempo: '2-1-3' },
        { exerciseId: 'rear-delt-fly', sets: 3, min: 12, max: 15, startKg: 5, stepKg: 1, restSec: 60 },
        { exerciseId: 'db-curl', sets: 3, min: 8, max: 12, startKg: 10, stepKg: 2.5, restSec: 75, tempo: '1-1-3' },
        { exerciseId: 'hammer-curl', sets: 3, min: 10, max: 12, startKg: 10, stepKg: 2.5, restSec: 60 },
        { exerciseId: 'concentration-curl', sets: 2, min: 10, max: 12, perSide: true, startKg: 7.5, stepKg: 2.5, restSec: 45 },
        { exerciseId: 'shrug', sets: 3, min: 12, max: 15, startKg: 12.5, stepKg: 2.5, restSec: 45 },
      ],
    },
    {
      id: 'C', title: '腿 · 核心', focus: '单腿动作弥补重量', warmup: [
        { exerciseId: 'worlds-greatest', dose: '每侧 5 次' },
        { exerciseId: 'hip-flexor-stretch', dose: '每侧 30 秒' },
      ], cooldown: [{ exerciseId: 'hip-flexor-stretch', dose: '每侧 45 秒' }],
      main: [
        { exerciseId: 'bulgarian', sets: 3, min: 8, max: 12, perSide: true, startKg: 10, stepKg: 2.5, restSec: 90, tempo: '3-0-1' },
        { exerciseId: 'db-sl-rdl', sets: 3, min: 8, max: 12, perSide: true, startKg: 10, stepKg: 2.5, restSec: 75 },
        { exerciseId: 'goblet-squat-tempo', sets: 3, min: 10, max: 12, startKg: 12.5, stepKg: 2.5, restSec: 75, tempo: '3-1-1' },
        { exerciseId: 'sl-glute-bridge', sets: 3, min: 12, max: 15, perSide: true, startKg: 12.5, stepKg: 2.5, restSec: 45 },
        { exerciseId: 'farmer-walk', sets: 3, min: 30, max: 40, startKg: 12.5, restSec: 60, note: '记录距离（米）' },
        { exerciseId: 'plank', sets: 2, min: 45, max: 60, restSec: 45 },
      ],
    },
  ],
}

export const DEFAULT_PROGRAMS: Record<PersonId, Program> = { wife: WIFE_PROGRAM, me: ME_PROGRAM }

/** 训练原则，在网站"计划"页展示 */
export const PRINCIPLES = [
  { title: '双重渐进', body: '每个动作有次数区间。当所有组都达到区间上限，下次训练加重一档；加重后次数回到下限，重新累积。' },
  { title: '哑铃到顶怎么办', body: '12.5kg 是上限。到顶后依次：①加 1–2 次 ②离心放慢到 3–4 秒 ③底部停顿 1–2 秒 ④缩短组间休息。' },
  { title: 'RPE 自我评估', body: '每组结束后凭感觉打分 1–10。正式组控制在 7–9：还能再做 1–3 次的程度。' },
  { title: '体态优先', body: '久坐人群先把动作做标准再加重量。肩膀下沉后收、核心收紧、骨盆中立是所有动作的共同要求。' },
  { title: '恢复', body: '同一人两次训练之间至少间隔一天。老婆一三五；我和健身房错开，不固定星期，按 A→B→C 顺延。' },
]
