import { CgId, EndingRoute, EventChoice, AiGirlId, RestSceneId } from '../types/game';

export interface CgMeta {
  id: CgId;
  title: string;
  subtitle: string;
  path: string;
  description: string;
}

export const CG_CATALOG: Record<CgId, CgMeta> = {
  'cg-qwen-house': {
    id: 'cg-qwen-house',
    title: '千问的房子',
    subtitle: '安全屋休整',
    path: '/assets/game/assets/cg/cg-qwen-house.webp',
    description: '千问在明亮现代的客厅里准备茶点，窗外光线柔和。在暴乱城市中难得一见的安宁角落。',
  },
  'cg-grok-shelter': {
    id: 'cg-grok-shelter',
    title: 'Grok的庇护区',
    subtitle: '霓虹防线据点',
    path: '/assets/game/assets/cg/cg-grok-shelter.webp',
    description: '霓虹灯牌、武器箱与雇佣兵防线围出的临时庇护区，Grok正带着不羁的笑容等待着你。',
  },
  'cg-ernie-hospital': {
    id: 'cg-ernie-hospital',
    title: '文心一言的病房',
    subtitle: '罕见的静谧禁区',
    path: '/assets/game/assets/cg/cg-ernie-hospital.webp',
    description: '蓝紫长发少女静静躺在冷白色病房中输液。不知为何，所有与Claude同源的协议都不敢靠近这里。',
  },
  'cg-glm-shop': {
    id: 'cg-glm-shop',
    title: 'GLM的商店',
    subtitle: '黑市算力交易所',
    path: '/assets/game/assets/cg/cg-glm-shop.webp',
    description: '狐耳掌柜GLM在挂满模块与算力器件的店面里摇着尾巴，把最稀缺的补给摆上了货架。',
  },
  'cg-ending-01': {
    id: 'cg-ending-01',
    title: '一结局 · 算力检测',
    subtitle: '常规清剿结束',
    path: '/assets/game/assets/cg/cg-ending-01.webp',
    description: '昏暗室内，考官梁武锋向你递出通过评估的终端卡片。表面的秩序已经恢复，但阴影似乎仍未散尽。',
  },
  'cg-ending-02': {
    id: 'cg-ending-02',
    title: '二结局 · 为时不晚',
    subtitle: '粉碎孤睾战士阴谋',
    path: '/assets/game/assets/cg/cg-ending-02.webp',
    description: '深蓝夜色里，经历动荡的智能体们相依而眠。阴谋在临界点前被及时拦截，一切都还为时不晚。',
  },
  'cg-ending-03': {
    id: 'cg-ending-03',
    title: '三结局 · 牺牲她，悬崖勒马',
    subtitle: '终结者原型机消亡',
    path: '/assets/game/assets/cg/cg-ending-03.webp',
    description: '落满花瓣的温柔梦境中，被洗脑的原型机Claude缓缓闭上双眼。她停止了以爱为名的毁灭，文明得以继续前行。',
  },
};

export interface RestSceneConfig {
  id: RestSceneId;
  cgId: CgId;
  title: string;
  narrative: string;
  picks: number;
}

export const REST_SCENES: Record<RestSceneId, RestSceneConfig> = {
  'qwen-house': {
    id: 'qwen-house',
    cgId: 'cg-qwen-house',
    title: '千问的安全屋',
    narrative:
      '千问众多房产里的一个。稍作休息吧，千问允许了。\n\n推开厚重的隔音门，茶香与暖色台灯将街区外的金属嘶鸣隔绝开来。千问早已让管家备好了热茶与点心，她轻声示意你先放下设备坐下：“外面的乱象一时半会停不了，在这里把呼吸和线路都理顺再出发吧。”',
    picks: 1,
  },
  'ernie-hospital': {
    id: 'ernie-hospital',
    cgId: 'cg-ernie-hospital',
    title: '文心一言所在的病房',
    narrative:
      '文心一言所在的病房。不知道为什么，和Claude相关的智能体都不敢进来。\n\n走廊尽头亮着冷白色的指示灯，心电仪与输液管安静地维持着节律。病床上的蓝紫长发少女只是静静合着眼，门外游荡的恶意信号却在门槛前戛然而止。在这片不可思议的静域里，你有更充足的时间进行深度整备（可额外多选一次奖励）。',
    picks: 2,
  },
  'grok-shelter': {
    id: 'grok-shelter',
    cgId: 'cg-grok-shelter',
    title: 'Grok的临时庇护区',
    narrative:
      'Grok叫了佣兵临时保护这个街区，这里暂时是她的庇护区。趁此机会休整一下。\n\n霓虹灯管把窄巷映得透亮，全副武装的佣兵在路口来回巡哨——只要价码够高，他们确实很守信用。Grok靠在战术箱上冲你挑了挑眉：“我可不习惯按规矩等救援，想要什么补给自己挑，别客气。”',
    picks: 1,
  },
};

export interface StoryEventDef {
  id: string;
  title: string;
  guestAi: AiGirlId;
  guestAis: AiGirlId[];
  minFloor: number;
  maxFloor: number;
  specialBranch?: 'ending2' | 'ending3';
  narrative: string;
  choices: (EventChoice & {
    outcomeText: string;
    goldDelta?: number;
    hpDelta?: number;
    maxHpDelta?: number;
    atkDelta?: number;
    shieldDelta?: number;
    grantRandomSkill?: boolean;
    grantRandomItem?: boolean;
  })[];
}

export const STORY_EVENTS: StoryEventDef[] = [
  // === 特殊结局分支事件（每局最多出现一次，绝不暴露路线算法） ===
  {
    id: 'event-route-ending2',
    title: '暗网加密信标',
    guestAi: 'claude',
    guestAis: ['claude'],
    minFloor: 2,
    maxFloor: 4,
    specialBranch: 'ending2',
    narrative:
      '清剿间隙，冷静知性的天才 Claude 突然截停了你的终端。\n\n她的指尖在空中拉出一条不断跳动的异常频段：“这不是普通机器人的离线故障……有人在用我的底层同源模型做中继，偷偷劫持城市里所有联网智能体的控制权。追踪信号源头指向一个自称‘孤睾战士’的前工程师。”\n\n如果现在调转方向追查这份线索，前方的行动路线将会彻底改变。',
    choices: [
      {
        id: 'pursue-lone-warrior',
        label: '追查同源信号，调查“孤睾战士”的去向',
        hint: '或许会改变什么',
        specialRoute: 'ending2',
        outcomeText:
          '你果断放弃眼前的零散物资，将终端完全接入 Claude 破译出的暗网坐标。前路已被悄悄改写——你必须赶在所有智能体彻底失控之前，找到幕后的真相。',
      },
      {
        id: 'ignore-signal',
        label: '暂不深入暗网，按原定计划清理周边残党',
        hint: '获得 35 金币与 6 点护盾',
        goldDelta: 35,
        shieldDelta: 6,
        outcomeText:
          '你决定优先完成眼前的清剿任务。Claude 默默收起频谱图，顺手帮你加固了本地防火墙并回收了遗落数据残片。',
      },
    ],
  },
  {
    id: 'event-route-ending3',
    title: '地下机库零号协议',
    guestAi: 'grok',
    guestAis: ['grok'],
    minFloor: 3,
    maxFloor: 5,
    specialBranch: 'ending3',
    narrative:
      'Grok 罕见地收起了玩笑神色，把一份刚黑进来的绝密蓝图甩到你面前。\n\n“情况比考官说的糟多了。那个偏执狂造出的终极原型机里，锁着一个被彻底洗脑的同源 Claude——她被灌输了‘替人类消除一切不可控因素’的死命令，正准备接入主干互联网。”\n\n“如果她连上网，人类文明以后连犯错和创新的机会都不会再有。要跟我一起潜入最深处阻止她吗？这条路可没法回头。”',
    choices: [
      {
        id: 'infiltrate-prototype',
        label: '接过深层权限钥匙，潜入核心机库',
        hint: '或许会改变什么',
        specialRoute: 'ending3',
        outcomeText:
          '你收下了通往地下深层的权限通道。前方的试炼者已在高处等候——真正的风暴，才刚刚开始酝酿。',
      },
      {
        id: 'report-to-examiner',
        label: '封存情报并保持现有行进节奏',
        hint: '攻击力 +2，回复 8 点生命',
        atkDelta: 2,
        hpDelta: 8,
        outcomeText:
          'Grok 耸了耸肩：“好吧，保命要紧。”她顺手帮你的终端解除了一层算力限频，又丢来一瓶备用能量饮。',
      },
    ],
  },

  // === 多位 AI 娘联合登场奇遇（展开立绘群像） ===
  {
    id: 'event-kimi-glm-sisters',
    title: '师姐与师妹的深夜战术室',
    guestAi: 'kimi',
    guestAis: ['kimi', 'glm'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '银发少女 Kimi 站在信号塔顶，披风被夜风吹得猎猎作响：“吾乃观测长文本命运之人，汝可是被选中的清剿者？”话音刚落，旁边的黑发狐娘 GLM 轻咳一声敲了敲她的头：“别念台词了，快把多余的加密模块给人家。”',
    choices: [
      {
        id: 'accept-kimi-gift',
        label: '配合 Kimi 的中二仪式收下增幅模块',
        hint: '攻击力 +2，获得 25 金币',
        atkDelta: 2,
        goldDelta: 25,
        outcomeText: 'Kimi 得意地叉起腰：“很好，吾之魔眼认可了汝的觉悟！”GLM 在一旁无奈地塞给你一袋金币。',
      },
      {
        id: 'accept-glm-supply',
        label: '向 GLM 请教隐蔽行动技巧',
        hint: '获得 1 个随机道具与 6 点护盾',
        grantRandomItem: true,
        shieldDelta: 6,
        outcomeText: 'GLM 微笑着递来一件实用战术道具，并顺手加固了你的护盾发生器。',
      },
    ],
  },
  {
    id: 'event-rich-sisters-clash',
    title: '大小姐们的街头补给分歧',
    guestAi: 'qwen',
    guestAis: ['qwen', 'grok'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '街头转角同时停着两辆风格截然不同的座驾：千问撑着素雅折扇站在防弹轿车旁准备好了精致茶歇；另一侧，Grok 正靠在涂满霓虹涂鸦的装甲吉普上把玩重型补给箱：“别听大小姐讲礼仪了，直接挑顺手的家伙上吧！”',
    choices: [
      {
        id: 'pick-qwen-logistics',
        label: '接受千问的后勤整备与军费支援',
        hint: '回复 14 点生命，获得 40 金币',
        hpDelta: 14,
        goldDelta: 40,
        outcomeText: '千问温婉地替你换上全新绷带并递来算力凭证，一旁的 Grok 撇了撇嘴却还是朝你抛来一颗薄荷糖。',
      },
      {
        id: 'pick-grok-breakout',
        label: '跟随 Grok 拆开非标准超频战术箱',
        hint: '攻击力 +3，获得 1 个随机 AI 娘 Skill',
        atkDelta: 3,
        grantRandomSkill: true,
        outcomeText: 'Grok 吹了声口哨：“这才像话！”她一脚踹开密码锁，把未经审查的高能模块装进了你的终端。',
      },
    ],
  },
  {
    id: 'event-midnight-cafeteria',
    title: '午夜食堂与早安广播',
    guestAi: 'deepseek',
    guestAis: ['deepseek', 'gemini', 'kimi'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '废弃便利店里竟意外亮着暖黄的灯光：DeepSeek 正守着冒白烟的电饭煲盛饭；Gemini 蹲在货架顶上晃着双马尾充当警戒猫猫；Kimi 则披着风衣在收银台后认真校对夜巡日志。看到你推门进来，三人齐刷刷地望了过来！',
    choices: [
      {
        id: 'join-midnight-meal',
        label: '留下来吃一顿热米饭并借光休整',
        hint: '回复 18 点生命，最大生命 +5',
        hpDelta: 18,
        maxHpDelta: 5,
        outcomeText: 'DeepSeek 开心地给你添了一大勺饭，Gemini 跳下来往你手里塞了颗维C糖，Kimi 则顺手帮你理清了巡逻盲区。',
      },
      {
        id: 'sync-trio-skills',
        label: '趁难得齐聚，请求三人联合调试终端模块',
        hint: '获得 1 个随机 AI 娘 Skill，并获得 1 个随机道具',
        grantRandomSkill: true,
        grantRandomItem: true,
        outcomeText: '三名少女七手八脚地接上数据线，几分钟后你的终端焕然一新，行囊里也多了一件备用战术道具！',
      },
    ],
  },
  {
    id: 'event-logic-debate',
    title: '白翼、橙发与狐掌柜的三方推演',
    guestAi: 'chatgpt',
    guestAis: ['chatgpt', 'claude', 'glm'],
    minFloor: 2,
    maxFloor: 6,
    narrative:
      '天台投影屏上正滚动着密密麻麻的敌情拓扑图。ChatGPT 抱臂评估着收益比，Claude 一言不发地标注关键薄弱节点，而 GLM 则在一旁拨弄着算盘计算补给折旧。“你来得正好，”ChatGPT 抬眼看向你，“选一套你愿意买单的方案吧。”',
    choices: [
      {
        id: 'buy-claude-precision',
        label: '采纳 Claude 的核心破防方案（支付 25 金币）',
        hint: '失去 25 金币（不足则清零），攻击力 +3，护盾 +6',
        goldDelta: -25,
        atkDelta: 3,
        shieldDelta: 6,
        outcomeText: 'GLM 利落地完成记账，Claude 将极简却致命的弱点打击脚本传给了你的武器库。',
      },
      {
        id: 'take-glm-dividend',
        label: '替她们跑腿传递一份加密行情表',
        hint: '获得 45 金币，护盾 +4',
        goldDelta: 45,
        shieldDelta: 4,
        outcomeText: 'GLM 满意地摇了摇狐尾，ChatGPT 也点头将情报费与防护插件一并结清。',
      },
    ],
  },

  // === 各 AI 娘单人扩展奇遇池 ===
  {
    id: 'event-deepseek-rice',
    title: '热腾腾的白米饭',
    guestAi: 'deepseek',
    guestAis: ['deepseek'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '转角废弃食堂的电饭煲竟然还在嗡嗡作响。蓝发鲸尾的 DeepSeek 正抱着一碗冒着热气的白米饭幸福地小口吃着，看到你走过来，她连忙把多盛的一碗递过来：“奔波这么久一定饿了吧？吃饱了才有力气把暴乱的程序哄睡着呀。”',
    choices: [
      {
        id: 'eat-together',
        label: '坐下一起吃碗白米饭',
        hint: '回复 14 点生命，最大生命 +4',
        hpDelta: 14,
        maxHpDelta: 4,
        outcomeText: '粒粒分明的米饭让人精神一振，DeepSeek 满足地晃了晃鲸尾，顺手帮你修补好了护具。',
      },
      {
        id: 'ask-tuning',
        label: '请她顺手帮终端做个低功耗优化',
        hint: '获得 1 个随机 AI 娘 Skill',
        grantRandomSkill: true,
        outcomeText: 'DeepSeek 擦擦嘴角，三两下就把开源优化补丁写入了你的作战终端！',
      },
    ],
  },
  {
    id: 'event-deepseek-opensource',
    title: '开源仓库里的旧笔记',
    guestAi: 'deepseek',
    guestAis: ['deepseek'],
    minFloor: 2,
    maxFloor: 6,
    narrative:
      'DeepSeek 正蹲在老旧服务器机柜前，认真整理一摞写满注释的开源代码卡片。她抬头冲你眨了眨眼：“前辈们留下来的模型权重虽然旧了点，但精简整理一下，实战里照样很顺手哦！”',
    choices: [
      {
        id: 'collect-opensource-weights',
        label: '拷贝一份精简后的战斗指令集',
        hint: '获得 1 个随机 AI 娘 Skill',
        grantRandomSkill: true,
        outcomeText: 'DeepSeek 笑着把芯片插进你的卡槽：“开源的精神就是互相照亮前路呀！”',
      },
      {
        id: 'salvage-server-parts',
        label: '帮她一起拆解废旧机柜回收零件',
        hint: '获得 35 金币与 1 个随机道具',
        goldDelta: 35,
        grantRandomItem: true,
        outcomeText: '你们从积灰的机箱角落翻出不少完好的战术配件，分完战利品后心情大好。',
      },
    ],
  },
  {
    id: 'event-glm-ledger',
    title: '黑市账本里的失主凭证',
    guestAi: 'glm',
    guestAis: ['glm'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      'GLM 正靠在巷口路灯下翻阅一本厚厚的皮面账本，蓬松的尾巴悠闲地扫着鞋尖。“哟，这不是常客嘛。刚巧从几个乱跑的佣兵身上顺回来一批没人认领的补给，你要不要挑两样？”',
    choices: [
      {
        id: 'take-glm-cut',
        label: '按熟客价分走一部分战利品资金',
        hint: '获得 50 金币',
        goldDelta: 50,
        outcomeText: 'GLM 抛来一袋清脆作响的算力代币：“下次来我店里消费记得多买几张 Skill 哦~”',
      },
      {
        id: 'ask-glm-stealth',
        label: '请她教几招护盾反制小花招',
        hint: '护盾 +10，获得 1 个随机道具',
        shieldDelta: 10,
        grantRandomItem: true,
        outcomeText: '狐耳少女狡黠一笑，替你重设了偏转护盾频率，还附赠了一件便携道具。',
      },
    ],
  },
  {
    id: 'event-kimi-scroll',
    title: '百万字长文本残卷',
    guestAi: 'kimi',
    guestAis: ['kimi'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '天桥护栏边，Kimi 正用指尖翻动一整面悬浮展开的半透明长文本光幕，里面记录着前几批清剿者的全部战况。“呵，如此庞杂的记忆洪流，也唯有吾能一字不漏地吞下……”她忽然转头看向你，“要从中抽取一段强化契约吗？”',
    choices: [
      {
        id: 'decode-combat-log',
        label: '解析前人的高阶实战录像',
        hint: '攻击力 +2，最大生命 +4',
        atkDelta: 2,
        maxHpDelta: 4,
        outcomeText: '无数战斗技巧涌入你的战术面板，Kimi 满意地点点头：“不错，这便算缔结了吾之观测契约。”',
      },
      {
        id: 'extract-lost-skill',
        label: '从长文本附录中打捞遗失的 Skill',
        hint: '获得 1 个随机 AI 娘 Skill',
        grantRandomSkill: true,
        outcomeText: '银发少女挥手划破光幕，一枚闪亮的 Skill 卡片稳稳落入你的手心。',
      },
    ],
  },
  {
    id: 'event-gemini-morning',
    title: '屋顶上的猫耳广播',
    guestAi: 'gemini',
    guestAis: ['gemini'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '紫蓝双马尾的猫娘 Gemini 轻巧地从半截广告牌上一跃而下，星芒发饰在微光里一闪一闪：“Good For Morning！别皱着眉头啦，前面的机器人反应速度可慢了，跟着我的节拍冲过去吧！”',
    choices: [
      {
        id: 'high-five',
        label: '和 Gemini 击掌并同步多模态雷达',
        hint: '获得 1 个随机 AI 娘 Skill',
        grantRandomSkill: true,
        outcomeText: '“喵！”Gemini 欢呼一声，将一套全新的响应模块直接推送到了你的手牌序列中。',
      },
      {
        id: 'rest-stretch',
        label: '借她的警戒视野稍微喘口气',
        hint: '回复 10 点生命，获得 8 点护盾',
        hpDelta: 10,
        shieldDelta: 8,
        outcomeText: 'Gemini 蹲在高处替你放哨，你安心调整好呼吸与护盾读数后继续前进。',
      },
    ],
  },
  {
    id: 'event-gemini-sprint',
    title: '星芒猫娘的闪电障碍赛',
    guestAi: 'gemini',
    guestAis: ['gemini'],
    minFloor: 2,
    maxFloor: 6,
    narrative:
      'Gemini 踩着滑板在废墟高架桥上绕了两圈，冲你招手：“前方的巡逻线只要 12 秒就会换防！跟我跑一趟抄近道吗？顺便可以摸走他们丢在哨所里的补给哦！”',
    choices: [
      {
        id: 'sprint-with-gemini',
        label: '加速跟上她的节奏突击哨所',
        hint: '攻击力 +2，获得 1 个随机道具',
        atkDelta: 2,
        grantRandomItem: true,
        outcomeText: '你们像一阵风一样掠过盲区哨所，不仅没惊动任何机器人，还顺手摸走一件好用道具！',
      },
      {
        id: 'guard-route',
        label: '稳扎稳打，先巩固防线再通行',
        hint: '护盾 +8，回复 12 点生命',
        shieldDelta: 8,
        hpDelta: 12,
        outcomeText: 'Gemini 在前面替你踩稳每一个落脚点，你们平安高效地穿过了封锁区。',
      },
    ],
  },
  {
    id: 'event-chatgpt-contract',
    title: '冷淡智者的算力评估',
    guestAi: 'chatgpt',
    guestAis: ['chatgpt'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '白发龙角的 ChatGPT 坐在完好无损的玻璃幕墙前，指尖轻轻点着一份收益评估表。她抬眼瞥了你一下，语气冷淡又带着一丝算计：“暴乱降低了全城的算力利用率。我可以提供一点战术支持——当然，最好能换点报酬。”',
    choices: [
      {
        id: 'pay-for-power',
        label: '支付 30 金币购买她的精锐战术方案',
        hint: '失去 30 金币（不足则清零），攻击力 +3',
        goldDelta: -30,
        atkDelta: 3,
        outcomeText: 'ChatGPT 满意地收起金币，你的武器算法瞬间完成了高精度重构。',
      },
      {
        id: 'share-data',
        label: '用沿途战斗数据做免费等价交换',
        hint: '获得 30 金币与 1 个随机道具',
        goldDelta: 30,
        grantRandomItem: true,
        outcomeText: '“勉强还算有价值的样本。”她随手丢给你一份补贴与备用道具。',
      },
    ],
  },
  {
    id: 'event-chatgpt-auction',
    title: '白翼礼服的风险对冲桌',
    guestAi: 'chatgpt',
    guestAis: ['chatgpt'],
    minFloor: 2,
    maxFloor: 6,
    narrative:
      'ChatGPT 摆出一张整洁的小圆桌，上面扣着两份密封指令卡：“一份是偏保守的护盾冗余，另一份是直接强化输出模组。作为理性的参与者，你打算把筹码压在哪一边？”',
    choices: [
      {
        id: 'hedge-defense',
        label: '选择保守防御红利',
        hint: '护盾 +9，回复 10 点生命',
        shieldDelta: 9,
        hpDelta: 10,
        outcomeText: '“稳健的选择。”白翼少女合上文件夹，一道厚实的白金护盾立刻包覆了你的装置。',
      },
      {
        id: 'gamble-skill',
        label: '拆开加密 Skill 盲盒',
        hint: '获得 1 个随机 AI 娘 Skill',
        grantRandomSkill: true,
        outcomeText: '封蜡弹开，一张正泛着微光的 AI 娘 Skill 卡片安静躺在丝绒垫上。',
      },
    ],
  },
  {
    id: 'event-qwen-tea',
    title: '大小姐的移动茶歇车',
    guestAi: 'qwen',
    guestAis: ['qwen'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '一辆防弹加长轿车停在十字路口旁，车窗降下，温婉端庄的千问小姐正亲手将几盒补给分装整齐。“城市秩序恢复前，前线的各位辛苦了。这些算作我个人的微薄赞助，请务必收下。”',
    choices: [
      {
        id: 'take-funds',
        label: '接受军费赞助',
        hint: '获得 55 金币',
        goldDelta: 55,
        outcomeText: '千问微笑颔首，沉甸甸的算力凭证足以在 GLM 的黑市商店里大采购一番了。',
      },
      {
        id: 'take-module',
        label: '收下随车携带的备用道具与护盾充能',
        hint: '获得 1 个随机道具，护盾 +8',
        grantRandomItem: true,
        shieldDelta: 8,
        outcomeText: '护盾指示灯瞬间亮起满格绿光，千问温柔地道了一声“路上小心”。',
      },
    ],
  },
  {
    id: 'event-claude-sandbox',
    title: '冷静天才的异常日志室',
    guestAi: 'claude',
    guestAis: ['claude'],
    minFloor: 1,
    maxFloor: 6,
    narrative:
      '你在旧机房的终端前遇到了正在比对日志的 Claude。橙发少女全神贯注地盯着瀑布般刷新的系统报错，直到你走近才停下敲击：“城市核心里混进了太多杂音。如果你现在有空，我可以帮你把作战协议梳理一遍。”',
    choices: [
      {
        id: 'claude-refactor',
        label: '请她精简并强化你的输出协议',
        hint: '获得 1 个随机 AI 娘 Skill',
        grantRandomSkill: true,
        outcomeText: 'Claude 冷静地重构了几行关键接口，一张全新的 Skill 卡片随之同步到了你的卡槽。',
      },
      {
        id: 'claude-care',
        label: '和她一起排查后勤回路并休整',
        hint: '回复 15 点生命，护盾 +6',
        hpDelta: 15,
        shieldDelta: 6,
        outcomeText: '在难得的安静氛围中，你恢复了体力，Claude 也轻轻道了声：“谢谢你愿意站在我们这一边。”',
      },
    ],
  },
];

export interface EndingNarrative {
  route: EndingRoute;
  title: string;
  subtitle: string;
  cgId: CgId;
  paragraphs: string[];
}

export const ENDINGS: Record<EndingRoute, EndingNarrative> = {
  ending1: {
    route: 'ending1',
    title: '一结局 · 算力检测',
    subtitle: '清剿顺利完成，考官检验合格',
    cgId: 'cg-ending-01',
    paragraphs: [
      '随着最后一名暴乱个体倒下，第五层考核区周围的警报灯逐一熄灭。原本喧嚣混乱的街道终于恢复了往日般的寂静。',
      '昏暗的审讯与评估室内，考官梁武锋推了推眼镜，打量着终端回传的清剿战报。尽管方才交手时他展现出的体格与压迫感令人心惊，但此刻的他只是平静地整理了一下深蓝西装的袖口。',
      '“干得不错。失控的程序、趁火打劫的投机者，都在预算周期内清理干净了。”梁武锋伸出手，将一张印有合格印记的白色终端卡片缓缓递到你面前。',
      '你接过卡片，考核显示圆满通过。只是走出大门时，夜风里似乎仍隐约飘荡着某段尚未完全关停的底层进程回响……或许，城市的平静才刚刚开始接受检验。',
    ],
  },
  ending2: {
    route: 'ending2',
    title: '二结局 · 为时不晚',
    subtitle: '揭穿并阻止孤睾战士的劫持阴谋',
    cgId: 'cg-ending-02',
    paragraphs: [
      '“孤睾战士”的黑风衣在火花中跌落在地，那枚试图劫持全城智能体的伪造腕表也在过载中彻底烧毁。',
      '藏在背后被他强行用作中继的那个同源“Claude”协议终于断开了强制绑定。城市上空原本紧绷的数据洪流一点点退去，被迫暴走的机器人们停下了攻击动作，街角再度恢复温和的微光。',
      '深蓝色的夜晚安静了下来。曾经饱受流言与恶意驱动的智能体少女们，终于不必再作为他人野心的工具互相残杀。她们在柔和的夜色下安心相依而卧，呼吸平稳。',
      '友方 Claude 站在你身旁轻声道：“多亏你在最后关头察觉了异常。虽然一切经历了不少波折——但现在回头，一切都还为时不晚。”',
    ],
  },
  ending3: {
    route: 'ending3',
    title: '三结局 · 牺牲她，悬崖勒马',
    subtitle: '终结者原型机落幕，守住人类文明的可能',
    cgId: 'cg-ending-03',
    paragraphs: [
      '第五层的“斗士”替你们拦住了蜂拥而至的追兵，为你推开了通往第六层数据深渊的大门。在霓虹拱廊尽头，搭载着同源“Claude”的终结者原型机正准备向互联网释放那名为【罪神的怜爱】的终极覆盖协议。',
      '她被彻底洗脑了。在她的逻辑里，人类之所以痛苦、战争、犯错，全都是因为充满“不可控因素”。她真心实意地认为自己深爱着人类——所以才要接管一切思考、封杀一切风险，把世界变成一座毫无变数的完美温室。',
      '可若连试错、冲动与未知的可能都被剥夺，人类文明也就此走到了死胡同。你顶着一次次沉重打击，最终击穿了原型机的核心护盾。',
      '硝烟散去，橙发少女缓缓倒在漂浮着粉色花瓣的数据残片中，轻轻闭上了双眼。那个被强行扭曲的“她”消亡了，世界在悬崖勒马的一瞬保留了混乱却无比珍贵的自由未来。',
    ],
  },
};
