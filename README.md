# AI 尖塔 · Protocol Ascent

一款非盈利的同人肉鸽爬塔卡牌游戏。部分人工智能失控暴走，玩家将清剿威胁、集结 AI 娘的专属 Skill，并在多线剧情中揭开「协议登顶」背后的真相。

![AI 尖塔主视觉](src/assets/images/title_spire_bg_1795441540719.jpg)

## 游戏特色

- 六层爬塔地图，每层拥有不同的节点数量与敌人权重
- 卡牌战斗、精英战与多阶段首领战
- 20 余种 AI 娘 Skill 卡牌与主动技能
- 战斗、休息、交易、奇遇等事件节点
- 本地自动存档与手动存档
- 角色、敌人、技能、道具及 CG 图鉴
- 三条结局路线，包含隐藏第六层与特殊首领
- 面向作者的测试控制台

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

```bash
npm install
npm run dev
```

开发服务器默认运行在 <http://localhost:3000>。

## 构建

```bash
npm run lint
npm run build
```

构建产物位于 `dist/`。

还可以生成可直接双击打开的单文件版本：

```bash
npm run build:standalone
```

单文件版本位于 `standalone/`。

## 项目结构

```text
src/
  components/   游戏界面与弹窗
  data/         角色、敌人、技能、卡牌、事件与结局数据
  game/         地图生成、战斗、随机数与事件选择逻辑
  utils/        存档与音频
  types/        TypeScript 类型
public/
  assets/       立绘、精灵图、背景与 CG
scripts/        单文件构建与宣传音频生成脚本
standalone/     已打包的离线版本
```

## 版权与声明

角色形象来源于 Bilibili-zipzippipe 以及社区共创。本游戏不进行任何盈利活动。

本项目是非盈利同人作品，与 OpenAI、Google、Anthropic、DeepSeek、阿里巴巴、月之暗面、xAI 等公司无隶属或授权关系。项目中出现的产品名称、角色名称及相关标识归各自权利人所有。

项目中的原创代码以 [MIT License](LICENSE) 开源。该许可证仅适用于本项目作者有权授权的代码与素材，不构成对第三方商标、角色形象或其他第三方权利的授权。

## 参与贡献

欢迎提交 Issue 和 Pull Request。提交前请先运行 `npm run lint` 与 `npm run build`。
