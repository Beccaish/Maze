import React from 'react';
import { Check, Play, RotateCcw } from 'lucide-react';
import { REALM_LIST, WORKSHOP_ITEMS } from '../data/realms';
import { PlayerProfile, RealmId } from '../types/maze';

interface WorkshopViewProps {
  profile: PlayerProfile;
  onUnlockOrEquip: (kind: 'skin' | 'trail', id: string, cost: number) => void;
  onPlayRealm: (realmId: RealmId) => void;
  onResetProfile: () => void;
}

export const WorkshopView: React.FC<WorkshopViewProps> = ({
  profile,
  onUnlockOrEquip,
  onPlayRealm,
  onResetProfile,
}) => {
  const skins = WORKSHOP_ITEMS.filter((i) => i.kind === 'skin');
  const trails = WORKSHOP_ITEMS.filter((i) => i.kind === 'trail');

  return (
    <section className="mx-auto max-w-6xl px-6 py-8 space-y-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-teal-300">Offline Workshop & Records</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            Pattern Charms & Realm Vault
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-300 tabular-nums">
            <span className="font-mono text-sky-300 font-semibold">{profile.gems} Lumina Gems</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Score: {profile.score.toLocaleString()}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Streak: {profile.streak}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetProfile}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#131A38] px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Progress
        </button>
      </div>

      {/* Explorer Token Skins */}
      <div>
        <h2 className="text-lg font-semibold text-white">Explorer Tokens</h2>
        <p className="mt-1 text-sm text-slate-400">
          Spend Lumina Gems earned from clearing stages and exploring side branches to customize your token.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {skins.map((item) => {
            const unlocked = profile.unlockedSkins.includes(item.id as never);
            const equipped = profile.equippedSkin === item.id;
            const canAfford = profile.gems >= item.cost;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#131A38] p-4"
              >
                <div>
                  <div
                    className="h-2 w-10 rounded-full mb-3"
                    style={{ backgroundColor: item.previewColor }}
                  />
                  <h3 className="text-sm font-semibold text-white">{item.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{item.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800">
                  {equipped ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300">
                      <Check className="w-3.5 h-3.5" />
                      Equipped
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onUnlockOrEquip('skin', item.id, item.cost)}
                      className="w-full rounded-lg border border-slate-700 bg-[#1A234A] py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockOrEquip('skin', item.id, item.cost)}
                      className="w-full rounded-lg bg-teal-400 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
                    >
                      Unlock · {item.cost} Gems
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Floor Trails */}
      <div>
        <h2 className="text-lg font-semibold text-white">Footstep Trails</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {trails.map((item) => {
            const unlocked = profile.unlockedTrails.includes(item.id as never);
            const equipped = profile.equippedTrail === item.id;
            const canAfford = profile.gems >= item.cost;

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#131A38] p-4"
              >
                <div>
                  <div
                    className="h-2 w-10 rounded-full mb-3"
                    style={{ backgroundColor: item.previewColor }}
                  />
                  <h3 className="text-sm font-semibold text-white">{item.name}</h3>
                  <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">{item.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-800">
                  {equipped ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-300">
                      <Check className="w-3.5 h-3.5" />
                      Equipped
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onUnlockOrEquip('trail', item.id, item.cost)}
                      className="w-full rounded-lg border border-slate-700 bg-[#1A234A] py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockOrEquip('trail', item.id, item.cost)}
                      className="w-full rounded-lg bg-teal-400 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 disabled:bg-slate-800 disabled:text-slate-500 transition-colors"
                    >
                      Unlock · {item.cost} Gems
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Tabular Realm Records */}
      <div>
        <h2 className="text-lg font-semibold text-white mb-4">Realm Records</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#131A38]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-medium text-slate-400">
                <th className="py-4 px-5">Realm</th>
                <th className="py-4 px-5">Mechanic</th>
                <th className="py-4 px-5 text-right">Clears</th>
                <th className="py-4 px-5 text-right">Best Moves</th>
                <th className="py-4 px-5 text-right">Best Time</th>
                <th className="py-4 px-5 text-right">Stars</th>
                <th className="py-4 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {REALM_LIST.map((realm) => {
                const rec = profile.realms[realm.id];
                const timeStr =
                  rec.bestTimeMs !== null ? `${(rec.bestTimeMs / 1000).toFixed(1)}s` : '—';
                return (
                  <tr key={realm.id} className="hover:bg-[#1A234A]/60 transition-colors">
                    <td className="py-4 px-5 font-medium text-white whitespace-nowrap">{realm.name}</td>
                    <td className="py-4 px-5 text-slate-300">{realm.mechanicTitle}</td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-slate-200">
                      {rec.clears}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-slate-200">
                      {rec.bestMoves ?? '—'}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-slate-200">
                      {timeStr}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-teal-300">
                      {rec.bestStars} / 3
                    </td>
                    <td className="py-4 px-5 text-right">
                      <button
                        type="button"
                        onClick={() => onPlayRealm(realm.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        Play
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
