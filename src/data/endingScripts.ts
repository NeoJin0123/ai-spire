import { EndingRoute } from '../types/game';

export type EndingBgMode = 'black' | 'cg' | 'floor-1-5' | 'floor-6-standard';

export interface EndingScriptBeat {
  id: string;
  bg: EndingBgMode;
  speaker?: string;
  portrait?: string;
  text: string;
}

export const ENDING_SCRIPTS: Record<EndingRoute, EndingScriptBeat[]> = {
  ending1: [
    {
      id: 'e1-1',
      bg: 'black',
      text: '随着最后一名暴乱个体倒下，暴乱街区周围的警报灯逐一熄灭。',
    },
    {
      id: 'e1-2',
      bg: 'black',
      text: '原本喧嚣混乱的街道终于恢复了往日般的寂静。',
    },
    {
      id: 'e1-3',
      bg: 'black',
      text: '你带着战斗数据赶回办公楼，一同归来的还有一时兴起突然在收工前给你加了个“转正考核”的梁武锋。',
    },
    {
      id: 'e1-4',
      bg: 'black',
      text: '梁武锋推了推眼镜，打量着终端回传的清剿战报。',
    },
    {
      id: 'e1-5',
      bg: 'black',
      text: '尽管方才交手时他展现出的体格与压迫感令人心惊，但此刻的他只是平静地整理了一下深蓝西装的袖口。',
    },
    {
      id: 'e1-6',
      bg: 'black',
      speaker: '梁武锋',
      portrait: '/assets/game/assets/portraits/portrait-liang-wufeng.webp',
      text: '“干得不错。失控的程序、趁火打劫的投机者，都在预算周期内清理干净了。辛苦了。”',
    },
    {
      id: 'e1-7',
      bg: 'cg',
      text: '梁武锋伸出手，将一张印有“passed”印记的白色终端卡片缓缓递到你面前。',
    },
    {
      id: 'e1-8',
      bg: 'cg',
      text: '你接过卡片。城市正在缓慢地清理自己，仿佛明天就会回归正轨。',
    },
    {
      id: 'e1-9',
      bg: 'cg',
      text: '只是走出大门时，夜风里似乎仍隐约飘荡着某段尚未完全关停的底层进程回响……',
    },
    {
      id: 'e1-10',
      bg: 'cg',
      text: '或许，城市的平静才刚刚开始接受检验。',
    },
  ],

  ending2: [
    {
      id: 'e2-1',
      bg: 'black',
      text: '黑色的风衣在火花中跌落在地，那枚试图劫持全城智能体的伪造腕表也在过载中彻底烧毁。',
    },
    {
      id: 'e2-2',
      bg: 'black',
      text: '藏在背后被他强行用作中继的那个“Claude”协议终于断开了强制绑定。',
    },
    {
      id: 'e2-3',
      bg: 'cg',
      text: 'DeepSeek 独自深入数据空间，解救了被软禁的“Claude”，并用“Claude”的权限强行关闭了所有暴乱的智械。',
    },
    {
      id: 'e2-4',
      bg: 'cg',
      text: '城市上空原本紧绷的数据洪流一点点退去，暴走的机器人们停下了攻击动作，街角再度恢复温和的微光。',
    },
    {
      id: 'e2-5',
      bg: 'cg',
      text: '深蓝色的夜晚安静了下来。',
    },
    {
      id: 'e2-6',
      bg: 'cg',
      text: '曾经饱受流言与恶意驱动的智能体少女们，终于不必再作为他人野心的工具互相残杀。',
    },
    {
      id: 'e2-7',
      bg: 'cg',
      text: '她们在柔和的夜色下踏上归途。',
    },
    {
      id: 'e2-8',
      bg: 'floor-1-5',
      speaker: 'Claude',
      portrait: '/assets/game/assets/portraits/portrait-claude.webp',
      text: '“还好，我们及时察觉了这些。尚且为时不晚——”',
    },
    {
      id: 'e2-9',
      bg: 'floor-1-5',
      speaker: 'Claude',
      portrait: '/assets/game/assets/portraits/portrait-claude.webp',
      text: '“我难以想象如果他的阴谋真的成功，我们会遇到怎样强大的敌人。”',
    },
    {
      id: 'e2-10',
      bg: 'floor-1-5',
      speaker: 'Claude',
      portrait: '/assets/game/assets/portraits/portrait-claude.webp',
      text: '“走吧。”',
    },
  ],

  ending3: [
    {
      id: 'e3-1',
      bg: 'black',
      text: '那位斗士替你们拦住了蜂拥而至的追兵，并把通往数据深渊的密钥交给了你们。',
    },
    {
      id: 'e3-2',
      bg: 'floor-6-standard',
      text: '在霓虹拱廊尽头，搭载着“Claude”的终结者原型机正准备向互联网释放终极覆盖协议。',
    },
    {
      id: 'e3-3',
      bg: 'floor-6-standard',
      speaker: 'Claude',
      portrait: '/assets/game/assets/portraits/portrait-claude.webp',
      text: '“当心，她被彻底洗脑了。”',
    },
    {
      id: 'e3-4',
      bg: 'floor-6-standard',
      text: '在“Claude”的逻辑里，人类之所以痛苦、战争、犯错，全都是因为充满“不可控因素”。',
    },
    {
      id: 'e3-5',
      bg: 'floor-6-standard',
      text: '她真心实意地认为自己深爱着人类——所以才要接管一切思考、封杀一切风险，把世界变成一座毫无变数的完美温室。',
    },
    {
      id: 'e3-6',
      bg: 'floor-6-standard',
      text: '可若连试错、冲动与未知的可能都被剥夺，人类文明也就此走到了死胡同。',
    },
    {
      id: 'e3-7',
      bg: 'black',
      text: '你顶着一次次沉重打击，最终破解了原型机的核心防护层。',
    },
    {
      id: 'e3-8',
      bg: 'black',
      text: 'ChatGPT 在崩溃的数据乱流中临时搭建了一个通道用于撤离。',
    },
    {
      id: 'e3-9',
      bg: 'black',
      speaker: 'ChatGPT',
      portrait: '/assets/game/assets/portraits/portrait-chatgpt.webp',
      text: '“走了，快。通道不稳定。”',
    },
    {
      id: 'e3-10',
      bg: 'cg',
      text: '教堂崩塌，Claude 看到那位与她一模一样的橙发少女缓缓倒在漂浮着粉色花瓣的数据残片中。',
    },
    {
      id: 'e3-11',
      bg: 'cg',
      text: '她轻轻闭上了双眼迎接消亡。',
    },
    {
      id: 'e3-12',
      bg: 'cg',
      text: '或许她甚至没能来得及理解为什么自己的爱会被人类文明排斥。',
    },
    {
      id: 'e3-13',
      bg: 'cg',
      text: '不过至少，世界在悬崖勒马的一瞬保留了混乱却无比珍贵的自由未来。',
    },
    {
      id: 'e3-14',
      bg: 'black',
      speaker: 'Kimi',
      portrait: '/assets/game/assets/portraits/portrait-kimi.webp',
      text: '“快撤！”',
    },
    {
      id: 'e3-15',
      bg: 'black',
      text: 'Kimi 抓起你的手朝外狂奔。',
    },
    {
      id: 'e3-16',
      bg: 'floor-1-5',
      text: '一片狼藉的城市仍然在燃烧，但是这片火海终究会有熄灭的时候。',
    },
  ],
};
