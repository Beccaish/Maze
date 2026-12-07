import React, { useEffect, useRef, useState } from 'react';
import { REALM_CONFIGS } from '../data/realms';
import { findShortestPath } from '../engine/mazeGenerator';
import { Coord, LabModifiers, MazeLevel, Sentinel, TokenSkinId, TrailStyleId } from '../types/maze';

export interface CanvasPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  createdAt: number;
}

interface MazeCanvasProps {
  level: MazeLevel;
  player: Coord;
  twin: Coord | null;
  sentinels: Sentinel[];
  phase: 0 | 1;
  moves: number;
  collectedCount: number;
  pastryIndex: number;
  modifiers: LabModifiers;
  echoOrigin: Coord | null;
  echoTimestamp: number;
  echoPath: Coord[];
  equippedSkin: TokenSkinId;
  equippedTrail: TrailStyleId;
  popups: CanvasPopup[];
  onStepDirection: (dx: number, dy: number) => void;
  onWalkTo: (target: Coord) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

export const MazeCanvas: React.FC<MazeCanvasProps> = ({
  level,
  player,
  twin,
  sentinels,
  phase,
  moves,
  collectedCount,
  pastryIndex,
  modifiers,
  echoOrigin,
  echoTimestamp,
  echoPath,
  equippedSkin,
  equippedTrail,
  popups,
  onStepDirection,
  onWalkTo,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothPlayerRef = useRef<{ x: number; y: number }>({ x: player.x, y: player.y });
  const smoothTwinRef = useRef<{ x: number; y: number } | null>(twin ? { ...twin } : null);
  const particlesRef = useRef<Particle[]>([]);
  const prevCollectedRef = useRef<number>(collectedCount);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [hoverPath, setHoverPath] = useState<Coord[]>([]);
  const [hoverTarget, setHoverTarget] = useState<Coord | null>(null);

  useEffect(() => {
    smoothPlayerRef.current = { x: player.x, y: player.y };
    smoothTwinRef.current = twin ? { ...twin } : null;
    particlesRef.current = [];
    prevCollectedRef.current = 0;
    setHoverPath([]);
    setHoverTarget(null);
  }, [level]);

  useEffect(() => {
    if (collectedCount > prevCollectedRef.current) {
      const palette = REALM_CONFIGS[level.realmId].palette;
      const colors = [palette.primaryAccent, palette.secondaryAccent, palette.pipingAccent, '#FFFFFF'];
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.3;
        const speed = 1.3 + Math.random() * 2.5;
        particlesRef.current.push({
          x: player.x + 0.5,
          y: player.y + 0.5,
          vx: Math.cos(angle) * speed * 0.05,
          vy: Math.sin(angle) * speed * 0.05,
          life: 1,
          color: colors[i % colors.length],
          size: 2.5 + Math.random() * 3,
        });
      }
    }
    prevCollectedRef.current = collectedCount;
  }, [collectedCount, level.realmId, player.x, player.y]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const realm = REALM_CONFIGS[level.realmId];
    const pal = realm.palette;

    const render = (now: number) => {
      const parent = canvas.parentElement;
      const maxDim = parent ? Math.min(parent.clientWidth, 620) : 560;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const boardSize = Math.max(300, Math.floor(maxDim));

      if (canvas.width !== boardSize * dpr || canvas.height !== boardSize * dpr) {
        canvas.width = boardSize * dpr;
        canvas.height = boardSize * dpr;
        canvas.style.width = `${boardSize}px`;
        canvas.style.height = `${boardSize}px`;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const pad = 14;
      const innerSize = boardSize - pad * 2;
      const cellSize = innerSize / level.cols;

      smoothPlayerRef.current.x += (player.x - smoothPlayerRef.current.x) * 0.35;
      smoothPlayerRef.current.y += (player.y - smoothPlayerRef.current.y) * 0.35;
      if (twin && smoothTwinRef.current) {
        smoothTwinRef.current.x += (twin.x - smoothTwinRef.current.x) * 0.35;
        smoothTwinRef.current.y += (twin.y - smoothTwinRef.current.y) * 0.35;
      }

      ctx.fillStyle = pal.canvasBg;
      ctx.fillRect(0, 0, boardSize, boardSize);

      if (level.realmId === 'frosted-capsule') {
        ctx.fillStyle = '#1E3A6E';
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 2;
        const earR = 16;
        [
          { x: pad + 32, y: pad + 2 },
          { x: boardSize - pad - 32, y: pad + 2 },
        ].forEach((ear) => {
          ctx.beginPath();
          ctx.arc(ear.x, ear.y, earR, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
        });
      }

      ctx.fillStyle = pal.floorBg;
      roundRect(ctx, pad - 2, pad - 2, innerSize + 4, innerSize + 4, 14);
      ctx.fill();
      ctx.strokeStyle = pal.pipingAccent;
      ctx.lineWidth = 2.5;
      roundRect(ctx, pad - 2, pad - 2, innerSize + 4, innerSize + 4, 14);
      ctx.stroke();

      if (level.realmId === 'patisserie-vault') {
        const stripeCount = 12;
        const sw = innerSize / stripeCount;
        for (let i = 0; i < stripeCount; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#D8B4FE' : '#F472B6';
          ctx.beginPath();
          ctx.arc(pad + i * sw + sw / 2, pad + 3, sw * 0.5, 0, Math.PI);
          ctx.fill();
        }
      }

      if (level.realmId === 'kaleidoscope-wing') {
        ctx.save();
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(boardSize / 2, pad);
        ctx.lineTo(boardSize / 2, boardSize - pad);
        ctx.stroke();
        ctx.restore();
      }

      const echoAge = now - echoTimestamp;
      const echoActive = echoOrigin !== null && echoAge >= 0 && echoAge < 3600;
      const echoRadius = echoActive ? (echoAge / 3600) * level.cols * 1.4 : 0;
      const echoPathSet = new Set(echoPath.slice(0, 7).map((c) => `${c.x},${c.y}`));
      const hoverPathSet = new Set(hoverPath.slice(1).map((c) => `${c.x},${c.y}`));

      for (let y = 0; y < level.rows; y++) {
        for (let x = 0; x < level.cols; x++) {
          const cell = level.grid[y][x];
          const cx = pad + x * cellSize;
          const cy = pad + y * cellSize;

          if (cell.isWall) {
            drawPatternWall(ctx, cx, cy, cellSize, x, y, level.realmId, pal);
          } else {
            ctx.fillStyle = (x + y) % 2 === 0 ? pal.floorBg : pal.floorAlt;
            ctx.fillRect(cx, cy, cellSize + 0.5, cellSize + 0.5);

            if (cell.visited && equippedTrail !== 'none') {
              drawTrailMark(ctx, cx, cy, cellSize, equippedTrail, x, y);
            }

            if (level.realmId === 'starlight-orbit' && (x * 7 + y * 13) % 5 === 0) {
              ctx.fillStyle = 'rgba(186, 230, 253, 0.32)';
              ctx.beginPath();
              ctx.arc(cx + cellSize * 0.5, cy + cellSize * 0.5, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }

            if (hoverPathSet.has(`${x},${y}`)) {
              ctx.fillStyle = 'rgba(94, 234, 212, 0.42)';
              ctx.beginPath();
              ctx.arc(cx + cellSize * 0.5, cy + cellSize * 0.5, Math.max(2.5, cellSize * 0.1), 0, Math.PI * 2);
              ctx.fill();
            }

            if (echoActive && echoPathSet.has(`${x},${y}`)) {
              const pulseAlpha = 0.28 + 0.25 * Math.sin(now * 0.01);
              ctx.fillStyle = `rgba(45, 212, 191, ${pulseAlpha})`;
              roundRect(ctx, cx + 2, cy + 2, cellSize - 4, cellSize - 4, 4);
              ctx.fill();
            }

            drawTileFeature(
              ctx,
              cx,
              cy,
              cellSize,
              cell.feature,
              phase,
              moves,
              collectedCount,
              level.requiredCount,
              pastryIndex,
              now,
              pal
            );
          }

          if (modifiers.sonarFog) {
            const distPlayer = Math.hypot(x - smoothPlayerRef.current.x, y - smoothPlayerRef.current.y);
            const distEcho = echoOrigin ? Math.hypot(x - echoOrigin.x, y - echoOrigin.y) : 999;
            const inEchoBand = echoActive && Math.abs(distEcho - echoRadius) < 3.2;
            const isExit = x === level.exit.x && y === level.exit.y;

            if (distPlayer > 2.6 && !cell.visited && !inEchoBand && !isExit) {
              ctx.fillStyle = 'rgba(7, 10, 24, 0.88)';
              ctx.fillRect(cx, cy, cellSize + 0.6, cellSize + 0.6);
            } else if (distPlayer > 2.6 && cell.visited && !inEchoBand) {
              ctx.fillStyle = 'rgba(7, 10, 24, 0.4)';
              ctx.fillRect(cx, cy, cellSize + 0.6, cellSize + 0.6);
            }
          }
        }
      }

      if (hoverTarget && hoverPath.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(94, 234, 212, 0.8)';
        ctx.lineWidth = 2;
        roundRect(
          ctx,
          pad + hoverTarget.x * cellSize + 3,
          pad + hoverTarget.y * cellSize + 3,
          cellSize - 6,
          cellSize - 6,
          6
        );
        ctx.stroke();
        ctx.restore();
      }

      drawExitPortal(
        ctx,
        pad + level.exit.x * cellSize,
        pad + level.exit.y * cellSize,
        cellSize,
        level.realmId,
        collectedCount >= level.requiredCount,
        now,
        pal
      );

      // Draw Patrol Sentinels + Next-Step Intent Line
      sentinels.forEach((s) => {
        const cur = s.path[s.index];
        if (!cur) return;

        let nextIdx = s.index + s.dir;
        if (nextIdx >= s.path.length) nextIdx = s.path.length - 2;
        if (nextIdx < 0) nextIdx = 1;
        const nextCoord = s.path[nextIdx] ?? cur;

        const sx = pad + (cur.x + 0.5) * cellSize;
        const sy = pad + (cur.y + 0.5) * cellSize;
        const nx = pad + (nextCoord.x + 0.5) * cellSize;
        const ny = pad + (nextCoord.y + 0.5) * cellSize;

        // Intent arrow toward next patrol cell
        ctx.save();
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(2.5, cellSize * 0.1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Sentinel Guardian Body
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(now * 0.0028);
        ctx.fillStyle = '#F43F5E';
        ctx.shadowColor = '#FB7185';
        ctx.shadowBlur = 10;
        const r = cellSize * 0.3;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 0;

        // Sentinel Eye
        ctx.fillStyle = '#FFE4E6';
        ctx.beginPath();
        ctx.arc(0, 0, cellSize * 0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      if (echoActive && echoOrigin) {
        const ringAlpha = Math.max(0, 1 - echoAge / 3600);
        ctx.save();
        ctx.strokeStyle = `rgba(45, 212, 191, ${ringAlpha * 0.85})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(
          pad + (echoOrigin.x + 0.5) * cellSize,
          pad + (echoOrigin.y + 0.5) * cellSize,
          echoRadius * cellSize,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }

      if (twin && smoothTwinRef.current) {
        drawToken(
          ctx,
          pad + smoothTwinRef.current.x * cellSize,
          pad + smoothTwinRef.current.y * cellSize,
          cellSize,
          level.realmId,
          equippedSkin,
          true,
          now,
          pal
        );
      }

      drawToken(
        ctx,
        pad + smoothPlayerRef.current.x * cellSize,
        pad + smoothPlayerRef.current.y * cellSize,
        cellSize,
        level.realmId,
        equippedSkin,
        false,
        now,
        pal
      );

      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.032;
        if (p.life <= 0) return false;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pad + p.x * cellSize, pad + p.y * cellSize, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return true;
      });

      const nowEpoch = Date.now();
      popups.forEach((pop) => {
        const age = nowEpoch - pop.createdAt;
        if (age < 0 || age > 1200) return;
        const progress = age / 1200;
        const px = pad + (pop.x + 0.5) * cellSize;
        const py = pad + (pop.y + 0.25) * cellSize - progress * 24;
        ctx.save();
        ctx.globalAlpha = 1 - progress;
        ctx.font = '600 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090E24';
        ctx.fillText(pop.text, px + 1, py + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, px, py);
        ctx.restore();
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [
    level,
    player,
    twin,
    sentinels,
    phase,
    moves,
    collectedCount,
    pastryIndex,
    modifiers,
    echoOrigin,
    echoTimestamp,
    echoPath,
    equippedSkin,
    equippedTrail,
    hoverPath,
    hoverTarget,
    popups,
  ]);

  const getCellFromClient = (clientX: number, clientY: number): Coord | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const pad = 14;
    const innerSize = rect.width - pad * 2;
    const cellSize = innerSize / level.cols;
    const x = Math.floor((clientX - rect.left - pad) / cellSize);
    const y = Math.floor((clientY - rect.top - pad) / cellSize);
    if (x < 0 || x >= level.cols || y < 0 || y >= level.rows) return null;
    return { x, y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromClient(e.clientX, e.clientY);
    if (!cell || (cell.x === player.x && cell.y === player.y) || level.grid[cell.y][cell.x].isWall) {
      if (hoverPath.length > 0) {
        setHoverPath([]);
        setHoverTarget(null);
      }
      return;
    }
    const path = findShortestPath(level.grid, player, cell, {
      phase,
      canPassGate: collectedCount >= level.requiredCount,
      twinCols: twin ? level.cols : null,
    });
    setHoverTarget(cell);
    setHoverPath(path);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromClient(e.clientX, e.clientY);
    if (!cell) return;
    if (cell.x === player.x && cell.y === player.y) return;

    const manhattan = Math.abs(cell.x - player.x) + Math.abs(cell.y - player.y);
    if (manhattan === 1) {
      onStepDirection(cell.x - player.x, cell.y - player.y);
      return;
    }

    onWalkTo(cell);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.hypot(dx, dy) < 18) return;
    if (Math.abs(dx) >= Math.abs(dy)) {
      onStepDirection(dx > 0 ? 1 : -1, 0);
    } else {
      onStepDirection(0, dy > 0 ? 1 : -1);
    }
  };

  return (
    <div className="relative flex items-center justify-center w-full">
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          setHoverPath([]);
          setHoverTarget(null);
        }}
        onClick={handleCanvasClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="rounded-2xl cursor-pointer touch-none select-none shadow-[0_20px_50px_rgba(3,7,18,0.6)]"
        aria-label="Interactive patterned maze board"
      />
    </div>
  );
};

function drawTrailMark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  trail: TrailStyleId,
  gx: number,
  gy: number
) {
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  if (trail === 'teal-glow') {
    ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
    roundRect(ctx, x + 4, y + 4, s - 8, s - 8, 5);
    ctx.fill();
  } else if (trail === 'starlight-dots') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    drawFourStar(ctx, cx, cy, Math.max(3, s * 0.14));
  } else if (trail === 'bubble-pearls') {
    ctx.fillStyle = (gx + gy) % 2 === 0 ? 'rgba(129, 140, 248, 0.45)' : 'rgba(56, 189, 248, 0.45)';
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(2.5, s * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPatternWall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  gx: number,
  gy: number,
  realmId: MazeLevel['realmId'],
  pal: typeof REALM_CONFIGS['doodle-dreamscape']['palette']
) {
  ctx.fillStyle = pal.wallFill;
  ctx.fillRect(x, y, s + 0.6, s + 0.6);

  const hash = (gx * 31 + gy * 17) % 7;
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;

  if (realmId === 'doodle-dreamscape') {
    if (hash === 0 || hash === 3) {
      ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - s * 0.14, cy + s * 0.05, s * 0.16, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.12, cy + s * 0.05, s * 0.15, 0, Math.PI * 2);
      ctx.arc(cx, cy - s * 0.08, s * 0.18, 0, Math.PI * 2);
      ctx.fill();
    } else if (hash === 1 || hash === 4) {
      ctx.fillStyle = 'rgba(96, 165, 250, 0.38)';
      drawMiniHeart(ctx, cx, cy, s * 0.24);
    } else if (hash === 2) {
      ctx.fillStyle = 'rgba(94, 234, 212, 0.45)';
      drawFourStar(ctx, cx, cy, s * 0.24);
    } else {
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.18, 0, Math.PI * 1.4);
      ctx.stroke();
    }
  } else if (realmId === 'starlight-orbit') {
    if (hash === 0 || hash === 4) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.2, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.1, Math.PI, Math.PI * 2.5);
      ctx.stroke();
    } else if (hash === 2) {
      ctx.fillStyle = 'rgba(249, 168, 212, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 0.3, s * 0.09, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.48)';
      ctx.beginPath();
      ctx.arc(cx - s * 0.14, cy - s * 0.1, 1.3, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.15, cy + s * 0.12, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (realmId === 'kaleidoscope-wing') {
    const wingColors = ['rgba(232, 121, 249, 0.35)', 'rgba(45, 212, 191, 0.35)', 'rgba(251, 113, 133, 0.35)'];
    ctx.fillStyle = wingColors[hash % wingColors.length];
    ctx.beginPath();
    ctx.moveTo(cx, y + s * 0.12);
    ctx.lineTo(x + s * 0.88, cy);
    ctx.lineTo(cx, y + s * 0.88);
    ctx.lineTo(x + s * 0.12, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (realmId === 'frosted-capsule') {
    const beadColors = ['#93C5FD', '#E0F2FE', '#60A5FA', '#3B82F6'];
    const offsets = [
      { ox: -0.22, oy: -0.2 },
      { ox: 0.2, oy: -0.22 },
      { ox: -0.18, oy: 0.2 },
      { ox: 0.22, oy: 0.18 },
      { ox: 0, oy: 0 },
    ];
    offsets.forEach((o, idx) => {
      ctx.fillStyle = beadColors[(hash + idx) % beadColors.length];
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(cx + o.ox * s, cy + o.oy * s, s * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  } else if (realmId === 'patisserie-vault') {
    ctx.fillStyle = hash % 2 === 0 ? 'rgba(244, 114, 182, 0.24)' : 'rgba(192, 132, 252, 0.24)';
    ctx.fillRect(x + 2, y + 2, s * 0.42, s - 4);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 1, y + 1, s - 2, s - 2);
  }
}

function drawTileFeature(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  feature: MazeLevel['grid'][0][0]['feature'],
  phase: 0 | 1,
  moves: number,
  collectedCount: number,
  requiredCount: number,
  pastryIndex: number,
  now: number,
  pal: typeof REALM_CONFIGS['doodle-dreamscape']['palette']
) {
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  const pulse = 1 + 0.08 * Math.sin(now * 0.005);

  if (feature.kind === 'void-thorn') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#FB7185';
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 1.3;
    const r = s * 0.3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rad = i % 2 === 0 ? r : r * 0.42;
      const angle = (i * Math.PI) / 4;
      const px = Math.cos(angle) * rad;
      const py = Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (feature.kind === 'bonus-gem' && !feature.collected) {
    ctx.save();
    ctx.translate(cx, cy + Math.sin(now * 0.005) * 1.5);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.24);
    ctx.lineTo(s * 0.2, 0);
    ctx.lineTo(0, s * 0.24);
    ctx.lineTo(-s * 0.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.12);
    ctx.lineTo(s * 0.09, 0);
    ctx.lineTo(0, s * 0.12);
    ctx.lineTo(-s * 0.09, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (feature.kind === 'heart-switch') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = phase === 0 ? '#F472B6' : '#2DD4BF';
    drawMiniHeart(ctx, 0, 0, s * 0.3);
    ctx.restore();
  } else if (feature.kind === 'cloud-gate') {
    const isSolid = feature.phase === phase;
    ctx.save();
    if (isSolid) {
      ctx.fillStyle = feature.phase === 0 ? 'rgba(192, 132, 252, 0.85)' : 'rgba(45, 212, 191, 0.85)';
      roundRect(ctx, x + 3, y + 3, s - 6, s - 6, 6);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.strokeStyle = feature.phase === 0 ? 'rgba(192, 132, 252, 0.45)' : 'rgba(45, 212, 191, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.5;
      roundRect(ctx, x + 4, y + 4, s - 8, s - 8, 6);
      ctx.stroke();
    }
    ctx.restore();
  } else if (feature.kind === 'star-shard' && !feature.collected) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.0018);
    ctx.fillStyle = '#FDE047';
    drawFourStar(ctx, 0, 0, s * 0.32);
    ctx.restore();
  } else if (feature.kind === 'planet-warp') {
    ctx.save();
    ctx.fillStyle = feature.label === 'A' ? '#F9A8D4' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 0.38, s * 0.12, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (feature.kind === 'prism-pad') {
    ctx.save();
    ctx.fillStyle = feature.activated ? '#2DD4BF' : 'rgba(232, 121, 249, 0.82)';
    ctx.beginPath();
    ctx.moveTo(cx, y + s * 0.16);
    ctx.lineTo(x + s * 0.84, cy);
    ctx.lineTo(cx, y + s * 0.84);
    ctx.lineTo(x + s * 0.16, cy);
    ctx.closePath();
    ctx.fill();
    if (feature.activated) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  } else if (feature.kind === 'pearl-bead' && !feature.collected) {
    const colorMap = {
      sky: '#38BDF8',
      periwinkle: '#818CF8',
      cobalt: '#60A5FA',
    };
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = colorMap[feature.color];
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(-s * 0.08, -s * 0.08, s * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (feature.kind === 'bead-gate' && !feature.shattered) {
    const unlocked = collectedCount >= requiredCount;
    ctx.save();
    ctx.fillStyle = unlocked ? 'rgba(56, 189, 248, 0.35)' : 'rgba(147, 197, 253, 0.88)';
    roundRect(ctx, x + 3, y + 3, s - 6, s - 6, 8);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(cx - s * 0.14, cy, s * 0.08, 0, Math.PI * 2);
    ctx.arc(cx + s * 0.14, cy, s * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (feature.kind === 'pastry' && !feature.collected) {
    const isNext = feature.order === pastryIndex;
    ctx.save();
    ctx.translate(cx, cy);
    if (isNext) {
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.38 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (feature.item === 'macaron') {
      ctx.fillStyle = '#5EEAD4';
      roundRect(ctx, -s * 0.22, -s * 0.2, s * 0.44, s * 0.16, 4);
      ctx.fill();
      ctx.fillStyle = '#FFF1F2';
      ctx.fillRect(-s * 0.2, -s * 0.03, s * 0.4, s * 0.07);
      ctx.fillStyle = '#F472B6';
      roundRect(ctx, -s * 0.22, s * 0.05, s * 0.44, s * 0.16, 4);
      ctx.fill();
    } else if (feature.item === 'donut') {
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -1, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.floorBg;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else if (feature.item === 'cake') {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.moveTo(-s * 0.22, s * 0.2);
      ctx.lineTo(s * 0.22, s * 0.2);
      ctx.lineTo(0, -s * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(0, -s * 0.18, s * 0.08, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Berry Tart (4th pastry)
      ctx.fillStyle = '#FDBA74';
      roundRect(ctx, -s * 0.22, 0, s * 0.44, s * 0.2, 4);
      ctx.fill();
      ctx.fillStyle = '#FB7185';
      ctx.beginPath();
      ctx.arc(0, -s * 0.05, s * 0.16, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FFF1F2';
      ctx.beginPath();
      ctx.arc(0, -s * 0.14, s * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isNext ? '#FDE047' : '#CBD5E1';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(feature.order + 1), s * 0.28, -s * 0.2);
    ctx.restore();
  } else if (feature.kind === 'padlock-gate') {
    const unlocked = collectedCount >= requiredCount;
    ctx.save();
    ctx.fillStyle = unlocked ? 'rgba(45, 212, 191, 0.25)' : 'rgba(251, 191, 36, 0.88)';
    roundRect(ctx, x + 4, y + 5, s - 8, s - 8, 5);
    ctx.fill();
    ctx.strokeStyle = unlocked ? '#5EEAD4' : '#FEF3C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.15, s * 0.16, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  } else if (feature.kind === 'awning-shutter') {
    const closed = (moves + feature.phaseOffset) % 4 >= 2;
    ctx.save();
    if (closed) {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.78)';
      roundRect(ctx, x + 3, y + 3, s - 6, s - 6, 5);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 6, cy);
      ctx.lineTo(x + s - 6, cy);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
      ctx.setLineDash([2, 3]);
      roundRect(ctx, x + 4, y + 4, s - 8, s - 8, 5);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawExitPortal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  realmId: MazeLevel['realmId'],
  isOpen: boolean,
  now: number,
  pal: typeof REALM_CONFIGS['doodle-dreamscape']['palette']
) {
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  const spin = now * 0.0024;

  ctx.save();
  ctx.translate(cx, cy);
  if (isOpen) {
    ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(spin);

  ctx.strokeStyle = isOpen ? pal.exitColor : 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.34, 0, Math.PI * 1.5);
  ctx.stroke();

  ctx.fillStyle = isOpen ? pal.exitColor : 'rgba(148, 163, 184, 0.32)';
  if (realmId === 'kaleidoscope-wing') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.24);
    ctx.lineTo(s * 0.2, 0);
    ctx.lineTo(0, s * 0.24);
    ctx.lineTo(-s * 0.2, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    drawFourStar(ctx, 0, 0, s * 0.22);
  }
  ctx.restore();
}

function drawToken(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  realmId: MazeLevel['realmId'],
  skin: TokenSkinId,
  isTwin: boolean,
  now: number,
  pal: typeof REALM_CONFIGS['doodle-dreamscape']['palette']
) {
  const cx = x + s * 0.5;
  const cy = y + s * 0.5;
  const bob = Math.sin(now * 0.006) * 1.4;

  ctx.save();
  ctx.translate(cx, cy + bob);

  const effectiveSkin: TokenSkinId =
    skin !== 'realm-auto'
      ? skin
      : realmId === 'starlight-orbit'
        ? 'plush-bunny'
        : realmId === 'frosted-capsule'
          ? 'pearl-bear'
          : realmId === 'kaleidoscope-wing'
            ? 'monarch-crest'
            : realmId === 'patisserie-vault'
              ? 'macaron-crown'
              : 'realm-auto';

  if (effectiveSkin === 'plush-bunny' && !isTwin) {
    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.ellipse(-s * 0.11, -s * 0.22, s * 0.075, s * 0.16, -0.15, 0, Math.PI * 2);
    ctx.ellipse(s * 0.11, -s * 0.22, s * 0.075, s * 0.16, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.ellipse(-s * 0.11, -s * 0.22, s * 0.038, s * 0.1, -0.15, 0, Math.PI * 2);
    ctx.ellipse(s * 0.11, -s * 0.22, s * 0.038, s * 0.1, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, s * 0.03, s * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-s * 0.08, s * 0.02, 1.8, 0, Math.PI * 2);
    ctx.arc(s * 0.08, s * 0.02, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectiveSkin === 'pearl-bear' && !isTwin) {
    ctx.fillStyle = '#93C5FD';
    ctx.beginPath();
    ctx.arc(-s * 0.16, -s * 0.16, s * 0.1, 0, Math.PI * 2);
    ctx.arc(s * 0.16, -s * 0.16, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, s * 0.02, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E3A8A';
    ctx.beginPath();
    ctx.arc(-s * 0.08, 0, 1.8, 0, Math.PI * 2);
    ctx.arc(s * 0.08, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectiveSkin === 'monarch-crest') {
    ctx.fillStyle = isTwin ? '#E879F9' : '#2DD4BF';
    ctx.beginPath();
    ctx.ellipse(-s * 0.15, -s * 0.04, s * 0.18, s * 0.13, -0.4, 0, Math.PI * 2);
    ctx.ellipse(s * 0.15, -s * 0.04, s * 0.18, s * 0.13, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090E24';
    ctx.fillRect(-1.5, -s * 0.16, 3, s * 0.32);
  } else if (effectiveSkin === 'macaron-crown' && !isTwin) {
    ctx.fillStyle = '#5EEAD4';
    roundRect(ctx, -s * 0.24, -s * 0.22, s * 0.48, s * 0.16, 5);
    ctx.fill();
    ctx.fillStyle = '#FFF1F2';
    ctx.fillRect(-s * 0.22, -s * 0.05, s * 0.44, s * 0.08);
    ctx.fillStyle = '#F472B6';
    roundRect(ctx, -s * 0.24, s * 0.05, s * 0.48, s * 0.16, 5);
    ctx.fill();
  } else {
    ctx.fillStyle = isTwin ? '#E879F9' : pal.playerColor;
    ctx.shadowColor = isTwin ? '#E879F9' : pal.playerColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#090E24';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawMiniHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.75);
  ctx.bezierCurveTo(cx - r * 1.2, cy - r * 0.1, cx - r * 0.6, cy - r * 0.9, cx, cy - r * 0.28);
  ctx.bezierCurveTo(cx + r * 0.6, cy - r * 0.9, cx + r * 1.2, cy - r * 0.1, cx, cy + r * 0.75);
  ctx.fill();
}

function drawFourStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.34;
    const angle = (i * Math.PI) / 4;
    const px = cx + Math.cos(angle) * rad;
    const py = cy + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
