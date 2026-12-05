import { useEffect, useRef, useState } from 'react'

/**
 * 线稿动作动画：关节点在两姿态之间插值（easeInOut），节奏与照片一致：
 * hold 0.9s → 过渡 0.35s → hold 0.9s → 过渡回 0.35s，循环。
 */
const CYCLE = 2500
const ease = (x: number) => x * x * (3 - 2 * x)

/** 0..1 循环相位：0 = 姿态A, 1 = 姿态B */
function phaseAt(now: number): number {
  const t = now % CYCLE
  if (t < 900) return 0
  if (t < 1250) return ease((t - 900) / 350)
  if (t < 2150) return 1
  return 1 - ease((t - 2150) / 350)
}

type Pt = [number, number]
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

const INK = 'var(--ink)'
const SOFT = 'var(--ink-soft)'
const HAIR = 'var(--hairline)'
const SW = 3.4

function usePhase(playing: boolean) {
  const [t, setT] = useState(0)
  const raf = useRef(0)
  useEffect(() => {
    if (!playing) { setT(0); return }
    const loop = () => { setT(phaseAt(Date.now())); raf.current = requestAnimationFrame(loop) }
    raf.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf.current)
  }, [playing])
  return t
}

export function BirdDogSvg({ playing }: { playing: boolean }) {
  const t = usePhase(playing)
  // 侧视，面朝右。骨架关键点（姿态A 四点跪姿 / 姿态B 对侧伸展）
  const hip: Pt = [62, 66]
  const shoulder: Pt = [132, 66]
  const head: Pt = [152, 56]

  // 远侧臂：肩(128,70) → 手；A 撑地（略偏移） B 前伸（近水平微上）
  const farShoulder: Pt = [128, 70]
  const farHandA: Pt = [114, 122]
  const farHandB: Pt = [172, 64]
  // 远侧腿：髋(58,68) → 膝 → 脚；A 跪地 B 后伸（水平）
  const farKneeA: Pt = [50, 112]; const farFootA: Pt = [28, 118]
  const farKneeB: Pt = [44, 68]; const farFootB: Pt = [20, 66]
  // 近侧支撑臂：肩(124,68) → 手(122,124)，始终垂直撑地
  const nearHandA: Pt = [122, 124]; const nearHandB = nearHandA
  // 近侧支撑腿：膝在髋正下方，小腿向后贴地
  const nearKnee: Pt = [56, 118]
  const nearFoot: Pt = [34, 122]

  const fh = lerp(farHandA, farHandB, t)
  const fk = lerp(farKneeA, farKneeB, t)
  const ff = lerp(farFootA, farFootB, t)

  const L = (a: Pt, b: Pt, c: string = INK, w = SW) =>
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />

  return (
    <g>
      <line x1="14" y1="128" x2="186" y2="128" stroke={HAIR} strokeWidth="1.5" />
      {/* 远侧臂（淡、在后） */}
      {L(farShoulder, fh, SOFT, 2.6)}
      {/* 远侧伸展腿（淡、在后） */}
      <polyline points={`${hip[0]},${hip[1]} ${fk[0]},${fk[1]} ${ff[0]},${ff[1]}`}
        fill="none" stroke={SOFT} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      {/* 躯干：平直的背 */}
      {L(hip, shoulder)}
      {/* 颈 + 头 */}
      {L(shoulder, [142, 58])}
      <circle cx={head[0]} cy={head[1]} r="11" fill="none" stroke={INK} strokeWidth={SW} />
      {/* 近侧支撑臂（垂直撑地） */}
      {L([124, 68], lerp(nearHandA, nearHandB, t))}
      {/* 近侧支撑腿：膝在髋正下方，小腿贴地向后 */}
      <polyline points={`${hip[0]},${hip[1]} ${nearKnee[0]},${nearKnee[1]} ${nearFoot[0]},${nearFoot[1]}`} fill="none"
        stroke={INK} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

export function WallAngelSvg({ playing }: { playing: boolean }) {
  const t = usePhase(playing)
  // 正面，肩线在 y=66，头中心 y=36
  const shoulderC: Pt = [100, 66]
  const shL: Pt = [78, 66]
  const shR: Pt = [122, 66]

  // W 姿态：大臂水平向外，肘 90°，小臂竖直向上（肘低于肩线）
  const elbL_A: Pt = [60, 66]; const handL_A: Pt = [60, 44]
  const elbR_A: Pt = [140, 66]; const handR_A: Pt = [140, 44]
  // Y 姿态：手臂斜上伸直
  const elbL_B: Pt = [70, 48]; const handL_B: Pt = [58, 22]
  const elbR_B: Pt = [130, 48]; const handR_B: Pt = [142, 22]

  const el = lerp(elbL_A, elbL_B, t); const hl = lerp(handL_A, handL_B, t)
  const er = lerp(elbR_A, elbR_B, t); const hr = lerp(handR_A, handR_B, t)

  return (
    <g>
      {/* 墙 */}
      <rect x="42" y="8" width="116" height="132" fill="none" stroke={HAIR} strokeDasharray="2 5" />
      {/* 头 */}
      <circle cx="100" cy="36" r="13" fill="none" stroke={INK} strokeWidth={SW} />
      {/* 肩线 */}
      <line x1={shL[0]} y1={shL[1]} x2={shR[0]} y2={shR[1]} stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      {/* 躯干 */}
      <line x1={shoulderC[0]} y1={shoulderC[1]} x2="100" y2="112" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      {/* 腿 + 脚 */}
      <polyline points="100,112 90,132 88,140" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      <polyline points="100,112 110,132 112,140" fill="none" stroke={INK} strokeWidth={SW} strokeLinecap="round" />
      {/* 双臂：肩→肘→手 */}
      <polyline points={`${shL[0]},${shL[1]} ${el[0]},${el[1]} ${hl[0]},${hl[1]}`} fill="none"
        stroke={INK} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={`${shR[0]},${shR[1]} ${er[0]},${er[1]} ${hr[0]},${hr[1]}`} fill="none"
        stroke={INK} strokeWidth={SW} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={hl[0]} cy={hl[1]} r="3" fill={INK} />
      <circle cx={hr[0]} cy={hr[1]} r="3" fill={INK} />
    </g>
  )
}
