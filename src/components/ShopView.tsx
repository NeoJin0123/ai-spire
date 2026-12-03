import React from 'react';
import { ArrowRight, Coins, ShoppingBag } from 'lucide-react';
import { AI_GIRLS } from '../data/characters';
import { CG_CATALOG } from '../data/events';
import { RunSaveState, ShopSession } from '../types/game';
import { SkillCard } from './SkillCard';

interface ShopViewProps {
  run: RunSaveState;
  shop: ShopSession;
  onBuyOffer: (offerId: string) => void;
  onLeave: () => void;
}

export const ShopView: React.FC<ShopViewProps> = ({
  run,
  shop,
  onBuyOffer,
  onLeave,
}) => {
  const glm = AI_GIRLS.glm;
  const shopCg = CG_CATALOG['cg-glm-shop'];
  const hasDiscount = run.skills.some((s) => s.id === 'ds-affordable');

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 lg:px-8">
      {/* GLM Shop Header */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-6">
            <img
              src={shopCg.path}
              alt={shopCg.title}
              className="h-full max-h-[300px] w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-between p-6 md:col-span-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <ShoppingBag className="h-4 w-4" />
                <span>交易节点 · 店主：GLM</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                GLM 的黑市算力商店
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                聪慧的狐娘 GLM 把柜台擦得一尘不染，身后摆满了各种紧俏的 AI 娘 Skill 模块与战术强化：“只要金币到位，攻击力、护盾、回血还是我师妹她们的技能，我这儿全都有。”
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              <div className="flex items-center gap-2 text-base font-bold font-mono-num text-amber-300">
                <Coins className="h-5 w-5" />
                持有金币：{run.gold}
              </div>
              {hasDiscount && (
                <span className="text-xs font-medium text-emerald-400">
                  DeepSeek【惠民】生效：全场八折！
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Shop Goods */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shop.offers.map((offer) => {
          const canBuy = !offer.sold && run.gold >= offer.price;
          return (
            <div
              key={offer.id}
              className={`flex flex-col justify-between rounded-xl border p-4 ${
                offer.sold
                  ? 'border-slate-800 bg-slate-950/60 opacity-50'
                  : 'border-slate-700 bg-slate-900'
              }`}
            >
              <div>
                <div className="text-xs text-amber-400">
                  {offer.kind === 'skill'
                    ? 'AI 娘 Skill'
                    : offer.kind === 'item'
                      ? '战术道具'
                      : '即时强化'}
                </div>
                <h3 className="mt-1 font-bold text-white">{offer.label}</h3>
                {offer.skill ? (
                  <div className="mt-3 flex justify-center">
                    <SkillCard skill={offer.skill} compact />
                  </div>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {offer.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={!canBuy}
                onClick={() => onBuyOffer(offer.id)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 cursor-pointer disabled:cursor-not-allowed"
              >
                <Coins className="h-3.5 w-3.5" />
                {offer.sold ? '已售罄' : `购买（${offer.price} 金币）`}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-slate-800 pt-4">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <img
            src={glm.portrait}
            alt="GLM"
            className="h-10 w-10 rounded-full border border-slate-700 object-cover object-top"
          />
          <span>GLM：“买定离手，祝你在下一层别太快趴下哦~”</span>
        </div>

        <button
          type="button"
          onClick={onLeave}
          className="flex items-center gap-2 rounded-xl bg-slate-100 px-6 py-2.5 text-sm font-bold text-slate-950 hover:bg-white"
        >
          离开商店
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
