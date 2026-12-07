import React from 'react';
import { Play } from 'lucide-react';
import { INNOVATION_BLUEPRINTS, REALM_CONFIGS } from '../data/realms';
import { LabModifiers, RealmId } from '../types/maze';

interface LabViewProps {
  modifiers: LabModifiers;
  onToggleModifier: (key: keyof LabModifiers) => void;
  onLaunchRealm: (realmId: RealmId) => void;
}

export const LabView: React.FC<LabViewProps> = ({
  modifiers,
  onToggleModifier,
  onLaunchRealm,
}) => {
  return (
    <section className="mx-auto max-w-6xl px-6 py-8">
      <div className="max-w-3xl">
        <p className="text-xs font-medium text-teal-300">2030 Offline Game Architecture</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
          Six spatial puzzle innovations built for zero-latency offline play
        </h1>
        <p className="mt-3 text-base text-slate-300 leading-relaxed">
          Each motif from the five tactile pattern realms drives a dedicated JavaScript mechanic—running
          entirely client-side with deterministic seeds, BFS solvability verification, and synthesized Web Audio.
        </p>
      </div>

      {/* Live Modifiers Bar */}
      <div className="mt-8 rounded-xl border border-slate-700/70 bg-[#131A38] p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Active Experimental Modifiers</h2>
            <p className="mt-1 text-sm text-slate-300">
              Toggle these 2030 rules to layer extra mechanics onto any of the five pattern realms.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onToggleModifier('sonarFog')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                modifiers.sonarFog
                  ? 'bg-teal-400 text-slate-950 border-teal-400'
                  : 'bg-[#1A234A] text-slate-200 border-slate-700 hover:border-slate-500'
              }`}
            >
              {modifiers.sonarFog ? 'Echo Sonar Fog: On' : 'Echo Sonar Fog: Off'}
            </button>
            <button
              type="button"
              onClick={() => onToggleModifier('braidedLoops')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                modifiers.braidedLoops
                  ? 'bg-teal-400 text-slate-950 border-teal-400'
                  : 'bg-[#1A234A] text-slate-200 border-slate-700 hover:border-slate-500'
              }`}
            >
              {modifiers.braidedLoops ? 'Multi-Route Loops: On' : 'Multi-Route Loops: Off'}
            </button>
            <button
              type="button"
              onClick={() => onToggleModifier('chronoRhythm')}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                modifiers.chronoRhythm
                  ? 'bg-teal-400 text-slate-950 border-teal-400'
                  : 'bg-[#1A234A] text-slate-200 border-slate-700 hover:border-slate-500'
              }`}
            >
              {modifiers.chronoRhythm ? 'Rhythmic Shutters: On' : 'Rhythmic Shutters: Off'}
            </button>
          </div>
        </div>
      </div>

      {/* 6 Innovation Blueprints Grid */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {INNOVATION_BLUEPRINTS.map((item) => {
          const realm = REALM_CONFIGS[item.demoRealm];
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-700/70 bg-[#131A38] p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-slate-400">
                  <span>{item.patternOrigin}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-teal-300">{realm.name}</span>
                </div>
                <h3 className="mt-3 text-xl font-semibold text-white">
                  {item.index} {item.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">{item.summary}</p>
                <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-400 font-mono leading-relaxed">
                  {item.jsTechnique}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-4">
                {item.modifierKey ? (
                  <button
                    type="button"
                    onClick={() => onToggleModifier(item.modifierKey!)}
                    className="text-xs font-medium text-slate-300 underline decoration-slate-600 underline-offset-4 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    {modifiers[item.modifierKey] ? 'Disable Modifier' : 'Enable Modifier'}
                  </button>
                ) : (
                  <span className="text-xs text-slate-400">Always active in realm</span>
                )}
                <button
                  type="button"
                  onClick={() => onLaunchRealm(item.demoRealm)}
                  className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors whitespace-nowrap shrink-0"
                >
                  <Play className="w-3.5 h-3.5" />
                  Test in Maze
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
