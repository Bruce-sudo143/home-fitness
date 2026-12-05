export type Muscle =
  | 'chest' | 'upperBack' | 'lats' | 'rearDelts' | 'shoulders' | 'traps'
  | 'biceps' | 'triceps' | 'forearms' | 'core' | 'obliques' | 'lowerBack'
  | 'glutes' | 'quads' | 'hamstrings' | 'adductors' | 'hipFlexors' | 'neck'

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: '胸', upperBack: '上背/菱形肌', lats: '背阔肌', rearDelts: '三角肌后束', shoulders: '三角肌',
  traps: '斜方肌', biceps: '肱二头肌', triceps: '肱三头肌', forearms: '前臂', core: '核心',
  obliques: '腹斜肌', lowerBack: '下背', glutes: '臀', quads: '股四头肌', hamstrings: '腘绳肌',
  adductors: '大腿内侧', hipFlexors: '髋屈肌', neck: '颈部',
}

/** weight: 记录 kg×次数；bodyweight: 只记次数；time: 记秒；distance: 记米(+kg)；mobility: 只打勾 */
export type ExerciseKind = 'weight' | 'bodyweight' | 'time' | 'distance' | 'mobility'

export interface Exercise {
  id: string
  name: string
  en: string
  kind: ExerciseKind
  /** 两帧真人示范（public/exercises/ 下的文件名，不含路径） */
  frames?: [string, string]
  /** 无真人素材时使用的内置 SVG 动画 */
  svg?: 'birdDog' | 'wallAngel'
  primary: Muscle[]
  secondary: Muscle[]
  cues: string[]
  mistakes: string[]
  /** 针对久坐/体态的说明 */
  postureNote?: string
  /** 家里没有凳子等器械时的替代做法 */
  homeTip?: string
}

const f = (id: string): [string, string] => [`${id}_0.jpg`, `${id}_1.jpg`]

export const EXERCISES: Exercise[] = [
  // ───────── 下肢 / 后链 ─────────
  {
    id: 'db-rdl', name: '哑铃罗马尼亚硬拉', en: 'Dumbbell Romanian Deadlift', kind: 'weight',
    frames: f('Stiff-Legged_Dumbbell_Deadlift'), primary: ['hamstrings', 'glutes'], secondary: ['lowerBack', 'forearms'],
    cues: ['双脚与髋同宽，膝盖微屈并保持角度不变', '屁股向后推，哑铃贴着大腿前侧下滑', '下放到大腿后侧有明显拉伸感（约膝盖下方）', '臀部发力把髋向前顶，站直时夹紧臀部'],
    mistakes: ['弓背/低头看地', '变成蹲起（膝盖弯太多）', '站直时过度后仰'],
    postureNote: '久坐会让臀和腘绳肌"休眠"，这是唤醒后链、改善骨盆前倾的核心动作。',
  },
  {
    id: 'db-sl-rdl', name: '单腿罗马尼亚硬拉', en: 'Single-Leg RDL', kind: 'weight',
    frames: f('Kettlebell_One-Legged_Deadlift'), primary: ['hamstrings', 'glutes'], secondary: ['core', 'lowerBack'],
    cues: ['支撑腿微屈，另一条腿向后伸直与躯干成一条线', '髋部保持水平，不要向一侧翻开', '下放 3 秒，站起时臀部发力'],
    mistakes: ['骨盆外翻', '弓背', '速度太快失去平衡'],
    homeTip: '平衡不稳时用另一只手轻扶墙或椅背。12.5kg 双手各持一只即可，或单手持对侧哑铃加大抗旋转。',
  },
  {
    id: 'glute-bridge', name: '哑铃臀桥', en: 'Dumbbell Glute Bridge', kind: 'weight',
    frames: f('Butt_Lift_Bridge'), primary: ['glutes'], secondary: ['hamstrings', 'core'],
    cues: ['仰卧屈膝，脚跟靠近臀部，哑铃横放在髋骨上用手扶住', '先收紧腹部让下背贴地，再用脚跟推地抬髋', '顶峰时肩-髋-膝一条线，夹臀停 1–2 秒', '慢慢放下，臀部不完全着地即开始下一次'],
    mistakes: ['用腰顶起（下背过度弯曲）', '膝盖外翻或内扣', '脚离臀部太远变成腘绳肌发力'],
    postureNote: '激活臀大肌，对抗久坐造成的髋屈肌紧张与骨盆前倾。',
  },
  {
    id: 'sl-glute-bridge', name: '单腿臀桥', en: 'Single-Leg Glute Bridge', kind: 'weight',
    frames: f('Single_Leg_Glute_Bridge'), primary: ['glutes'], secondary: ['hamstrings', 'core'],
    cues: ['一条腿屈膝支撑，另一条腿伸直或抱膝', '支撑脚脚跟发力抬髋，髋部保持水平', '顶峰停 1 秒'],
    mistakes: ['骨盆一侧下沉', '用腰代偿'],
    homeTip: '想加难度可把哑铃压在支撑侧髋部，或把上背靠在沙发边做"臀推"。',
  },
  {
    id: 'goblet-squat', name: '高脚杯深蹲', en: 'Goblet Squat', kind: 'weight',
    frames: f('Goblet_Squat'), primary: ['quads', 'glutes'], secondary: ['core', 'adductors'],
    cues: ['双手竖握一只哑铃的一端，贴在胸前', '双脚略宽于肩，脚尖微外展', '挺胸，屁股向后向下坐，膝盖跟脚尖同方向', '蹲到大腿至少与地面平行，脚掌全脚发力站起'],
    mistakes: ['膝盖内扣', '脚跟离地', '弯腰塌胸'],
    postureNote: '哑铃前置迫使上背挺直，是同时练腿和体态的好动作。',
  },
  {
    id: 'goblet-squat-tempo', name: '高脚杯慢速深蹲', en: 'Tempo Goblet Squat', kind: 'weight',
    frames: f('Goblet_Squat'), primary: ['quads', 'glutes'], secondary: ['core', 'adductors'],
    cues: ['节奏 3-1-1：下蹲 3 秒，底部停 1 秒，1 秒站起', '底部停顿时保持核心紧张不放松', '重量不够时靠时间张力弥补'],
    mistakes: ['底部"弹"起来', '停顿时塌腰'],
  },
  {
    id: 'sumo-squat', name: '相扑深蹲', en: 'Dumbbell Sumo (Plié) Squat', kind: 'weight',
    frames: f('Plie_Dumbbell_Squat'), primary: ['adductors', 'glutes'], secondary: ['quads'],
    cues: ['宽站距，脚尖外展约 45°', '双手竖握哑铃垂于两腿之间', '躯干保持直立，垂直下蹲', '膝盖始终对准脚尖方向'],
    mistakes: ['膝盖内扣', '身体前倾'],
  },
  {
    id: 'reverse-lunge', name: '哑铃反向弓步', en: 'Dumbbell Reverse Lunge', kind: 'weight',
    frames: f('Dumbbell_Rear_Lunge'), primary: ['quads', 'glutes'], secondary: ['hamstrings', 'core'],
    cues: ['双手各持哑铃自然下垂', '一条腿向后迈一大步，后膝向地面下沉', '前膝约 90°，前脚全脚掌发力回到站姿', '躯干略前倾可增加臀部参与'],
    mistakes: ['步幅太小导致前膝过度前移', '身体左右晃动'],
    postureNote: '后撤步对膝盖更友好，同时拉伸后侧腿的髋屈肌。',
  },
  {
    id: 'bulgarian', name: '保加利亚分腿蹲', en: 'Bulgarian Split Squat', kind: 'weight',
    frames: f('Split_Squat_with_Dumbbells'), primary: ['quads', 'glutes'], secondary: ['hamstrings', 'adductors', 'core'],
    cues: ['后脚脚背搭在沙发/椅子上，前脚离椅子约一大步', '垂直下沉直到后膝接近地面', '前脚全脚掌发力站起，主要感受前腿', '下放 3 秒，12.5kg 也能练得很充分'],
    mistakes: ['前脚离椅子太近', '前膝内扣', '后腿发力过多'],
    homeTip: '用沙发边或稳固的椅子代替训练凳。单腿动作让 12.5kg 的哑铃相当于双腿深蹲的更大强度。',
  },
  {
    id: 'farmer-walk', name: '农夫行走', en: "Farmer's Walk", kind: 'distance',
    frames: f('Farmers_Walk'), primary: ['forearms', 'traps', 'core'], secondary: ['glutes', 'quads'],
    cues: ['双手各持最重的哑铃', '肩膀下沉后收，挺胸收腹', '小步快走，保持身体不晃'],
    mistakes: ['耸肩', '身体左右摇摆'],
    homeTip: '家里空间小就在客厅来回走，或原地站立负重计时 40–60 秒。',
  },
  // ───────── 背 / 肩胛 ─────────
  {
    id: 'bent-row', name: '俯身双臂划船', en: 'Bent-Over Dumbbell Row', kind: 'weight',
    frames: f('Bent_Over_Two-Dumbbell_Row'), primary: ['upperBack', 'lats'], secondary: ['rearDelts', 'biceps'],
    cues: ['屈髋俯身约 45°，背部挺直，膝盖微屈', '先把肩胛骨往后夹，再屈肘把哑铃拉向肚脐', '顶峰停 1 秒，慢慢放下'],
    mistakes: ['弓背', '耸肩用斜方肌拉', '用身体甩起来'],
    postureNote: '强化上背，直接对抗圆肩驼背。',
  },
  {
    id: 'one-arm-row', name: '单臂哑铃划船', en: 'One-Arm Dumbbell Row', kind: 'weight',
    frames: f('One-Arm_Dumbbell_Row'), primary: ['lats', 'upperBack'], secondary: ['rearDelts', 'biceps'],
    cues: ['同侧手和膝支撑在椅子/沙发上，背部与地面平行', '手肘贴近身体向后上方拉，想象"把手肘放进裤兜"', '顶峰停 1 秒，下放时充分伸展背阔肌'],
    mistakes: ['躯干扭转', '耸肩', '只用手臂拉'],
    homeTip: '没有训练凳就用稳固的椅子或沙发扶手支撑。',
  },
  {
    id: 'rear-delt-fly', name: '俯身反向飞鸟', en: 'Bent-Over Rear Delt Fly', kind: 'weight',
    frames: f('Seated_Bent-Over_Rear_Delt_Raise'), primary: ['rearDelts', 'upperBack'], secondary: ['traps'],
    cues: ['坐在椅子边缘俯身，胸口靠近大腿（或站姿俯身）', '手肘微屈固定角度，向两侧打开到与身体平齐', '用后背和肩后侧发力，顶峰夹紧肩胛'],
    mistakes: ['重量太大变成甩', '耸肩', '手肘角度变化变成划船'],
    postureNote: '三角肌后束和菱形肌是"拉回肩膀"的关键，久坐人群普遍偏弱。用轻重量、高次数。',
  },
  {
    id: 'scaption', name: 'Y 字上举', en: 'Dumbbell Scaption (Y-Raise)', kind: 'weight',
    frames: f('Dumbbell_Scaption'), primary: ['shoulders', 'traps'], secondary: ['upperBack'],
    cues: ['站直收腹，双手持轻哑铃，拇指朝上', '沿身体前方约 30° 的方向（肩胛骨平面）举起成 "Y" 字', '举到与肩同高或略高，下放 3 秒'],
    mistakes: ['耸肩', '腰部后仰借力', '重量过大'],
    postureNote: '强化下斜方肌和前锯肌，帮助肩胛骨回到正确位置，改善含胸。',
  },
  {
    id: 'shrug', name: '哑铃耸肩', en: 'Dumbbell Shrug', kind: 'weight',
    frames: f('Dumbbell_Shrug'), primary: ['traps'], secondary: ['forearms'],
    cues: ['双手持哑铃垂于体侧', '肩膀垂直向上耸向耳朵，顶峰停 1 秒', '慢慢放下到最低'],
    mistakes: ['转肩画圈', '屈肘借力'],
  },
  // ───────── 推 / 肩 ─────────
  {
    id: 'floor-press', name: '哑铃地板卧推', en: 'Dumbbell Floor Press', kind: 'weight',
    frames: f('Dumbbell_Floor_Press'), primary: ['chest', 'triceps'], secondary: ['shoulders'],
    cues: ['仰卧屈膝，双手持哑铃于胸部两侧', '大臂与身体约 45°，肩胛骨收紧贴地', '推起到手臂伸直，下放至大臂轻触地面停 1 秒'],
    mistakes: ['手肘外展 90°（伤肩）', '大臂砸地借弹力'],
    homeTip: '地板天然限制了下放幅度，对肩膀更安全，适合没有卧推凳的家庭。',
  },
  {
    id: 'seated-press', name: '坐姿哑铃推举', en: 'Seated Dumbbell Shoulder Press', kind: 'weight',
    frames: f('Seated_Dumbbell_Press'), primary: ['shoulders'], secondary: ['triceps', 'traps'],
    cues: ['坐在有靠背的椅子上，背部贴紧', '哑铃置于耳朵两侧，掌心朝前或微朝内', '向上推至手臂接近伸直，下放到耳朵高度'],
    mistakes: ['腰部离开椅背过度后仰', '推举时耸肩'],
  },
  {
    id: 'lateral-raise', name: '哑铃侧平举', en: 'Dumbbell Lateral Raise', kind: 'weight',
    frames: f('Side_Lateral_Raise'), primary: ['shoulders'], secondary: ['traps'],
    cues: ['站直，手肘微屈，身体略前倾', '用手肘"带"着哑铃向两侧抬起到与肩同高', '顶峰停 1 秒，下放 2–3 秒'],
    mistakes: ['耸肩', '甩身体借力', '举过肩太高'],
  },
  {
    id: 'close-pushup', name: '窄距俯卧撑', en: 'Close-Grip Push-Up', kind: 'bodyweight',
    frames: f('Push-Ups_-_Close_Triceps_Position'), primary: ['triceps', 'chest'], secondary: ['shoulders', 'core'],
    cues: ['双手间距略窄于肩，手肘贴近身体', '身体从头到脚一条直线', '胸口下降到接近地面，推起时手臂伸直'],
    mistakes: ['塌腰', '手肘外翻'],
    homeTip: '做到力竭；若不足 8 次可改为跪姿。',
  },
  // ───────── 手臂 ─────────
  {
    id: 'oh-tricep-ext', name: '过顶哑铃臂屈伸', en: 'Overhead Dumbbell Triceps Extension', kind: 'weight',
    frames: f('Standing_Dumbbell_Triceps_Extension'), primary: ['triceps'], secondary: [],
    cues: ['双手托住一只哑铃举过头顶', '大臂贴近耳朵固定不动', '屈肘把哑铃下放到脑后，感受三头拉伸，再伸直'],
    mistakes: ['手肘外张', '腰部后仰'],
    homeTip: '12.5kg 双手持一只即可；可坐在椅子上做以减少腰部代偿。',
  },
  {
    id: 'db-curl', name: '哑铃弯举', en: 'Dumbbell Biceps Curl', kind: 'weight',
    frames: f('Dumbbell_Bicep_Curl'), primary: ['biceps'], secondary: ['forearms'],
    cues: ['站直，大臂贴紧身体两侧', '掌心朝前弯举至最高点，顶峰收紧 1 秒', '下放 3 秒到手臂完全伸直'],
    mistakes: ['身体前后摆动借力', '大臂前移', '下放太快'],
  },
  {
    id: 'hammer-curl', name: '锤式弯举', en: 'Hammer Curl', kind: 'weight',
    frames: f('Hammer_Curls'), primary: ['biceps', 'forearms'], secondary: [],
    cues: ['掌心相对（像握锤子）', '大臂固定，弯举到最高点', '慢慢下放'],
    mistakes: ['甩动身体', '手腕弯曲'],
  },
  {
    id: 'concentration-curl', name: '集中弯举', en: 'Concentration Curl', kind: 'weight',
    frames: f('Concentration_Curls'), primary: ['biceps'], secondary: [],
    cues: ['坐在椅子上，手肘内侧抵住大腿内侧', '弯举到最高点用力挤压二头 1–2 秒', '完全伸直后再开始下一次'],
    mistakes: ['用肩膀拉', '没有完全伸直'],
  },
  // ───────── 核心 ─────────
  {
    id: 'dead-bug', name: '死虫', en: 'Dead Bug', kind: 'bodyweight',
    frames: f('Dead_Bug'), primary: ['core'], secondary: ['hipFlexors'],
    cues: ['仰卧，双臂指向天花板，屈髋屈膝 90°', '下背始终压紧地面', '对侧手脚同时缓慢伸展，呼气，再收回换边'],
    mistakes: ['下背离地', '动作太快', '憋气'],
    postureNote: '训练核心"抗伸展"，帮助骨盆回到中立位。',
  },
  {
    id: 'bird-dog', name: '鸟狗式', en: 'Bird Dog', kind: 'bodyweight',
    svg: 'birdDog', primary: ['core', 'lowerBack'], secondary: ['glutes', 'shoulders'],
    cues: ['四点跪姿，手在肩正下方，膝在髋正下方', '对侧手脚同时向前后伸直，与地面平行', '停 2 秒，身体保持不晃，再收回换边'],
    mistakes: ['塌腰或拱背', '骨盆旋转', '抬太高'],
    postureNote: '训练脊柱稳定，缓解久坐下背酸痛。',
  },
  {
    id: 'side-plank', name: '侧桥', en: 'Side Plank', kind: 'time',
    frames: f('Side_Bridge'), primary: ['obliques', 'core'], secondary: ['glutes', 'shoulders'],
    cues: ['侧卧，手肘在肩正下方', '抬起髋部，从头到脚一条直线', '保持自然呼吸'],
    mistakes: ['髋部下沉', '身体前倾或后仰'],
    homeTip: '难度太高可以屈膝做跪姿侧桥。',
  },
  {
    id: 'plank', name: '平板支撑', en: 'Plank', kind: 'time',
    frames: f('Plank'), primary: ['core'], secondary: ['shoulders', 'glutes'],
    cues: ['前臂撑地，手肘在肩正下方', '收腹夹臀，身体一条直线', '保持自然呼吸'],
    mistakes: ['塌腰', '撅屁股', '憋气'],
  },
  // ───────── 热身 / 放松 ─────────
  {
    id: 'cat-cow', name: '猫牛式', en: 'Cat-Cow', kind: 'mobility',
    frames: f('Cat_Stretch'), primary: ['lowerBack', 'upperBack'], secondary: ['core'],
    cues: ['四点跪姿', '吸气塌腰抬头（牛），呼气拱背低头（猫）', '跟随呼吸缓慢进行 8–10 次'],
    mistakes: ['动作太快', '只动腰不动胸椎'],
    postureNote: '唤醒久坐僵硬的脊柱。',
  },
  {
    id: 'wall-angel', name: '靠墙天使', en: 'Wall Angel', kind: 'mobility',
    svg: 'wallAngel', primary: ['upperBack', 'shoulders'], secondary: ['core'],
    cues: ['背靠墙站，脚离墙约一脚掌，后脑、上背、臀部贴墙', '双臂呈 "W" 贴墙，手背和手肘尽量贴墙', '缓慢向上滑成 "Y"，再滑回 "W"'],
    mistakes: ['腰部离墙过大（收腹贴紧）', '手肘离墙', '耸肩'],
    postureNote: '矫正圆肩和头前伸的经典动作，上班间隙也可以做。',
  },
  {
    id: 'hip-flexor-stretch', name: '跪姿髋屈肌拉伸', en: 'Kneeling Hip Flexor Stretch', kind: 'mobility',
    frames: f('Kneeling_Hip_Flexor'), primary: ['hipFlexors'], secondary: ['quads'],
    cues: ['单膝跪地呈弓步', '收紧后侧臀部，骨盆轻微后倾', '身体缓慢前移直到大腿前侧有拉伸感，每侧 30–45 秒'],
    mistakes: ['塌腰前顶', '没有夹臀'],
    postureNote: '久坐让髋屈肌长期缩短，导致骨盆前倾和小肚子凸出。',
  },
  {
    id: 'worlds-greatest', name: '世界最伟大拉伸', en: "World's Greatest Stretch", kind: 'mobility',
    frames: f('Worlds_Greatest_Stretch'), primary: ['hipFlexors', 'hamstrings'], secondary: ['upperBack', 'adductors'],
    cues: ['弓步撑地，同侧手肘向下靠近脚内侧', '再把手臂向上打开旋转胸椎', '每侧 5 次'],
    mistakes: ['后腿弯曲', '旋转时塌腰'],
  },
  {
    id: 'chest-stretch', name: '门框扩胸拉伸', en: 'Doorway Chest Stretch', kind: 'mobility',
    frames: f('Chest_And_Front_Of_Shoulder_Stretch'), primary: ['chest', 'shoulders'], secondary: [],
    cues: ['手臂屈肘 90° 抵在门框上', '身体缓慢向前转，感受胸前拉伸', '每侧 30 秒'],
    mistakes: ['耸肩', '拉伸过猛'],
    postureNote: '久坐打字让胸肌缩短，把肩膀往前拉，这个拉伸帮助打开胸廓。',
  },
  {
    id: 'neck-stretch', name: '颈侧拉伸', en: 'Side Neck Stretch', kind: 'mobility',
    frames: f('Side_Neck_Stretch'), primary: ['neck', 'traps'], secondary: [],
    cues: ['坐直或站直，肩膀下沉', '头向一侧倾斜，同侧手轻轻辅助', '每侧 20–30 秒'],
    mistakes: ['用力拉扯', '耸肩'],
  },
]

export const EXERCISE_MAP: Record<string, Exercise> = Object.fromEntries(EXERCISES.map((e) => [e.id, e]))
