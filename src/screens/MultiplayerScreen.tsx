import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Flag,
  Globe,
  Navigation,
  Play,
  Radio,
  Trophy,
  Users,
  Wifi,
} from 'lucide-react';
import { AstrixorLogo } from '../components/AstrixorLogo';
import { useGameStore } from '../store/gameStore';
import { multiplayerClient } from '../multiplayer/multiplayerClient';
import { RACING_EVENTS } from '../data/events';
import { BIOMES } from '../data/biomes';
import { CARS } from '../data/cars';
import { BiomeId, MultiplayerMode } from '../types/game';

const QUICK_ROOMS = [
  { code: 'PUBLIC-CITY', label: 'DOWNTOWN FREE RIDE', mode: 'free_roam' as MultiplayerMode, biome: 'city' as BiomeId },
  { code: 'PUBLIC-COAST', label: 'COASTWAY CRUISE', mode: 'free_roam' as MultiplayerMode, biome: 'coast' as BiomeId },
  { code: 'PUBLIC-RACE', label: 'GRAND METRO RACE', mode: 'race' as MultiplayerMode, biome: 'city' as BiomeId },
];

export const MultiplayerScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const mp = useGameStore((s) => s.multiplayer);
  const selectedCarId = useGameStore((s) => s.selectedCarId);
  const customizations = useGameStore((s) => s.customizations);
  const setMultiplayerName = useGameStore((s) => s.setMultiplayerName);
  const setMultiplayerPatch = useGameStore((s) => s.setMultiplayerPatch);
  const startMultiplayerFreeRoam = useGameStore((s) => s.startMultiplayerFreeRoam);
  const startMultiplayerRace = useGameStore((s) => s.startMultiplayerRace);

  const [roomInput, setRoomInput] = useState(mp.roomCode || 'PUBLIC-CITY');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const selectedCar = useMemo(
    () => CARS.find((c) => c.id === selectedCarId) ?? CARS[0],
    [selectedCarId]
  );
  const selectedCustom = customizations[selectedCar.id];

  // Auto-join selected room on lobby open
  useEffect(() => {
    const clean = (roomInput || 'PUBLIC-CITY').trim().toUpperCase();
    multiplayerClient.join(clean, mp.mode, mp.eventId, mp.biomeId);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleJoinRoom = (code: string, nextMode?: MultiplayerMode, nextBiome?: BiomeId) => {
    const clean =
      code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24) || 'PUBLIC-CITY';
    setRoomInput(clean);
    const mode = nextMode ?? mp.mode;
    const biome = nextBiome ?? mp.biomeId;
    multiplayerClient.join(clean, mode, mp.eventId, biome);
  };

  const handleCreatePrivateRoom = () => {
    const randomCode = `AX-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    setMultiplayerPatch({ isHost: true });
    handleJoinRoom(randomCode);
  };

  const handleQuickConnectPublic = (qr: (typeof QUICK_ROOMS)[number]) => {
    setRoomInput(qr.code);
    multiplayerClient.join(qr.code, qr.mode, mp.eventId, qr.biome);
    if (qr.mode === 'race') {
      startMultiplayerRace(mp.eventId);
    } else {
      startMultiplayerFreeRoam(qr.biome);
    }
  };

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}?room=${encodeURIComponent(mp.roomCode)}&mode=${encodeURIComponent(
      mp.mode
    )}&event=${encodeURIComponent(mp.eventId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2200);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleLaunchSession = (broadcastAll: boolean) => {
    multiplayerClient.join(mp.roomCode, mp.mode, mp.eventId, mp.biomeId);
    if (mp.mode === 'race') {
      if (broadcastAll) {
        multiplayerClient.broadcastRaceCommand({
          type: 'start_race',
          senderId: mp.playerId,
          eventId: mp.eventId,
          startAtEpoch: Date.now(),
        });
      }
      startMultiplayerRace(mp.eventId);
    } else {
      if (broadcastAll) {
        multiplayerClient.broadcastRaceCommand({
          type: 'start_free_roam',
          senderId: mp.playerId,
          biomeId: mp.biomeId,
          startAtEpoch: Date.now(),
        });
      }
      startMultiplayerFreeRoam(mp.biomeId);
    }
  };

  const peerList = Object.values(mp.remotePlayers);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 75% 15%, rgba(22,139,255,0.16), #080B12 65%)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 36px',
        overflowY: 'auto',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <button
            data-testid="multiplayer-back"
            className="btn-secondary"
            onClick={() => {
              multiplayerClient.leave();
              setScreen('menu');
            }}
            style={{
              padding: '10px 14px',
              borderRadius: 8,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.84rem',
            }}
          >
            <ArrowLeft size={16} /> BACK
          </button>
          <AstrixorLogo size="sm" />
          <div style={{ width: 1, height: 24, background: 'rgba(242,246,255,0.15)' }} />
          <div
            className="font-display"
            style={{ fontSize: '1.05rem', fontWeight: 800, letterSpacing: '0.16em' }}
          >
            ONLINE MULTIPLAYER
          </div>
        </div>

        <div
          className="glass-subtle"
          style={{
            padding: '8px 14px',
            borderRadius: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderColor: 'rgba(34, 197, 94, 0.45)',
          }}
        >
          <Wifi size={15} color="#22C55E" />
          <span
            className="font-display"
            style={{ fontSize: '0.75rem', letterSpacing: '0.12em', color: '#22C55E' }}
          >
            ROOM {mp.roomCode} · {peerList.length + 1} ONLINE
          </span>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Left: Profile & Mode Setup */}
        <div className="glass-panel" style={{ padding: 24, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div>
            <div className="font-display" style={{ fontSize: '0.74rem', color: '#168BFF', letterSpacing: '0.2em' }}>
              STEP 01 · DRIVER PROFILE
            </div>
            <label
              style={{ display: 'block', fontSize: '0.8rem', color: '#93A4BE', marginTop: 10, marginBottom: 6 }}
            >
              CALLSIGN
            </label>
            <input
              data-testid="mp-name-input"
              type="text"
              value={mp.playerName}
              maxLength={16}
              onChange={(e) => setMultiplayerName(e.target.value)}
              placeholder="ENTER CALLSIGN"
              style={{
                width: '100%',
                padding: '11px 14px',
                borderRadius: 8,
                background: 'rgba(8,11,18,0.85)',
                border: '1px solid rgba(22,139,255,0.38)',
                color: '#F2F6FF',
                fontFamily: 'Orbitron, sans-serif',
                fontSize: '0.92rem',
                fontWeight: 700,
                letterSpacing: '0.1em',
                outline: 'none',
              }}
            />

            <div
              className="glass-subtle"
              style={{
                marginTop: 12,
                padding: '10px 14px',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: '0.68rem', color: '#93A4BE', letterSpacing: '0.12em' }}>
                  ACTIVE VEHICLE
                </div>
                <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 700 }}>
                  {selectedCar.name}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    background: selectedCustom?.bodyColor ?? selectedCar.defaultColor,
                    border: '1px solid rgba(255,255,255,0.3)',
                  }}
                />
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 4,
                    background: selectedCustom?.accentColor ?? selectedCar.defaultAccent,
                    border: '1px solid rgba(255,255,255,0.3)',
                  }}
                />
              </div>
            </div>
          </div>

          <div>
            <div className="font-display" style={{ fontSize: '0.74rem', color: '#168BFF', letterSpacing: '0.2em' }}>
              STEP 02 · MULTIPLAYER MODE
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
              <button
                data-testid="mp-mode-freeroam"
                className={mp.mode === 'free_roam' ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setMultiplayerPatch({ mode: 'free_roam' })}
                style={{
                  padding: '13px 12px',
                  borderRadius: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 6,
                  textAlign: 'left',
                }}
              >
                <Globe size={18} />
                <div className="font-display" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                  FREE RIDE
                </div>
                <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>
                  Cruise the Big City & highways together
                </div>
              </button>

              <button
                data-testid="mp-mode-race"
                className={mp.mode === 'race' ? 'btn-primary' : 'btn-secondary'}
                onClick={() => setMultiplayerPatch({ mode: 'race' })}
                style={{
                  padding: '13px 12px',
                  borderRadius: 10,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 6,
                  textAlign: 'left',
                }}
              >
                <Trophy size={18} />
                <div className="font-display" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                  ONLINE RACE
                </div>
                <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>
                  Synced countdown & live standings
                </div>
              </button>
            </div>
          </div>

          {/* Sector or Event Selector */}
          {mp.mode === 'free_roam' ? (
            <div>
              <div style={{ fontSize: '0.76rem', color: '#93A4BE', letterSpacing: '0.12em', marginBottom: 8 }}>
                STARTING CITY / WORLD SECTOR
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 8 }}>
                {BIOMES.map((b) => {
                  const active = mp.biomeId === b.id;
                  return (
                    <button
                      key={b.id}
                      onClick={() => setMultiplayerPatch({ biomeId: b.id })}
                      className="btn-secondary"
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        textAlign: 'left',
                        borderColor: active ? b.accentHex : undefined,
                        background: active ? 'rgba(22,139,255,0.16)' : undefined,
                      }}
                    >
                      <div className="font-display" style={{ fontSize: '0.72rem', color: b.accentHex, fontWeight: 800 }}>
                        {b.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontSize: '0.76rem', color: '#93A4BE', letterSpacing: '0.12em', marginBottom: 8 }}>
                SELECT MULTIPLAYER EVENT
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {RACING_EVENTS.map((ev) => {
                  const active = mp.eventId === ev.id;
                  return (
                    <button
                      key={ev.id}
                      onClick={() => setMultiplayerPatch({ eventId: ev.id })}
                      className="btn-secondary"
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderColor: active ? '#168BFF' : undefined,
                        background: active ? 'rgba(22,139,255,0.16)' : undefined,
                      }}
                    >
                      <div style={{ textAlign: 'left' }}>
                        <div className="font-display" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                          {ev.name}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#93A4BE' }}>{ev.subtitle}</div>
                      </div>
                      <span className="font-display" style={{ fontSize: '0.7rem', color: '#168BFF' }}>
                        {ev.laps}L · {ev.biome.toUpperCase()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right: Room Connection, Invite Link, Live Roster & Launch */}
        <div className="glass-panel" style={{ padding: 24, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <div className="font-display" style={{ fontSize: '0.74rem', color: '#168BFF', letterSpacing: '0.2em' }}>
              STEP 03 · ROOM & PEERS (WEBRTC P2P + LOCAL SYNC)
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginTop: 10 }}>
              {QUICK_ROOMS.map((qr) => (
                <button
                  key={qr.code}
                  data-testid={`mp-quick-${qr.code}`}
                  className={mp.roomCode === qr.code ? 'btn-primary' : 'btn-secondary'}
                  onClick={() => handleQuickConnectPublic(qr)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  <span>{qr.label}</span>
                  <span style={{ fontSize: '0.68rem', opacity: 0.85, fontWeight: 500 }}>
                    1-Click Join &amp; Drive →
                  </span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <input
                data-testid="mp-room-input"
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                placeholder="ROOM CODE"
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'rgba(8,11,18,0.85)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  color: '#F2F6FF',
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: 700,
                }}
              />
              <button
                data-testid="mp-join-btn"
                className="btn-secondary font-display"
                onClick={() => handleJoinRoom(roomInput)}
                style={{ padding: '10px 14px', borderRadius: 8, fontSize: '0.76rem', fontWeight: 700 }}
              >
                JOIN
              </button>
              <button
                data-testid="mp-create-btn"
                className="btn-secondary font-display"
                onClick={handleCreatePrivateRoom}
                style={{ padding: '10px 14px', borderRadius: 8, fontSize: '0.76rem', fontWeight: 700 }}
              >
                NEW CODE
              </button>
            </div>

            <button
              data-testid="mp-copy-invite"
              className="btn-secondary"
              onClick={handleCopyInvite}
              style={{
                width: '100%',
                marginTop: 10,
                padding: '9px 12px',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                fontSize: '0.78rem',
              }}
            >
              {copiedInvite ? <Check size={15} color="#22C55E" /> : <Copy size={15} color="#168BFF" />}
              {copiedInvite ? 'INVITE LINK COPIED!' : `COPY INVITE LINK (?room=${mp.roomCode})`}
            </button>
          </div>

          {/* Connected Players Roster */}
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span
                className="font-display"
                style={{ fontSize: '0.78rem', color: '#93A4BE', letterSpacing: '0.14em', display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <Users size={15} color="#168BFF" /> DRIVERS IN ROOM ({peerList.length + 1})
              </span>
              <span style={{ fontSize: '0.72rem', color: '#64748B' }}>Open 2 tabs or share link</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 220, overflowY: 'auto' }}>
              {/* Local Player */}
              <div
                className="glass-subtle"
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderColor: 'rgba(22,139,255,0.55)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#168BFF',
                      boxShadow: '0 0 8px #168BFF',
                    }}
                  />
                  <div>
                    <div className="font-display" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                      {mp.playerName || 'DRIVER'} (YOU)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#93A4BE' }}>{selectedCar.name}</div>
                  </div>
                </div>
                <span className="font-display" style={{ fontSize: '0.7rem', color: '#168BFF' }}>
                  READY
                </span>
              </div>

              {/* Remote Peers */}
              {peerList.length === 0 ? (
                <div
                  className="glass-subtle"
                  style={{
                    padding: '14px',
                    borderRadius: 8,
                    fontSize: '0.8rem',
                    color: '#93A4BE',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Radio size={15} color="#168BFF" />
                  Waiting for friends in room <strong>{mp.roomCode}</strong>. You can launch now — others join seamlessly!
                </div>
              ) : (
                <>
                  {peerList.some((p) => p.inWorld) && (
                    <button
                      data-testid="mp-dropin-live"
                      className="hero-cta-online"
                      onClick={() => handleLaunchSession(false)}
                      style={{ padding: '10px 14px', borderRadius: 10, fontSize: '0.8rem', justifyContent: 'space-between' }}
                    >
                      <span>⚡ LIVE DRIVERS IN WORLD RIGHT NOW</span>
                      <span style={{ fontWeight: 800 }}>DROP IN →</span>
                    </button>
                  )}
                  {peerList.map((peer) => {
                  const pCar = CARS.find((c) => c.id === peer.carId)?.name ?? 'ASTRIXOR CAR';
                  return (
                    <div
                      key={peer.id}
                      data-testid={`mp-peer-${peer.id}`}
                      className="glass-subtle"
                      style={{
                        padding: '10px 14px',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderColor: 'rgba(34,197,94,0.45)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: '#22C55E',
                          }}
                        />
                        <div>
                          <div className="font-display" style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                            {peer.name}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#93A4BE' }}>{pCar}</div>
                        </div>
                      </div>
                      <span className="font-display" style={{ fontSize: '0.7rem', color: '#22C55E' }}>
                        {peer.inWorld ? `${Math.round(peer.speedKmh)} KM/H` : 'IN LOBBY'}
                      </span>
                    </div>
                  );
                })}
                </>
              )}
            </div>
          </div>

          {/* P2P Privacy Disclosure */}
          <div
            data-testid="mp-privacy-notice"
            className="glass-subtle"
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              fontSize: '0.74rem',
              lineHeight: 1.45,
              color: '#93A4BE',
              borderColor: 'rgba(22,139,255,0.28)',
            }}
          >
            <strong style={{ color: '#F2F6FF' }}>ONLINE P2P NOTICE:</strong> Joining a room connects your browser to public Nostr WebSocket relays and peer-to-peer WebRTC connections, which share your network IP/ICE candidates, callsign, car choice, and driving pose with peers in the same room.
          </div>

          {/* Launch Buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              data-testid="mp-launch"
              className="btn-primary font-display"
              onClick={() => handleLaunchSession(true)}
              style={{
                padding: '15px 18px',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                fontSize: '0.96rem',
                fontWeight: 900,
                letterSpacing: '0.16em',
              }}
            >
              {mp.mode === 'race' ? <Flag size={18} /> : <Navigation size={18} />}
              {mp.mode === 'race'
                ? 'START MULTIPLAYER RACE'
                : 'ENTER MULTIPLAYER FREE RIDE'}
            </button>

            {peerList.length > 0 && (
              <button
                data-testid="mp-join-active"
                className="btn-secondary font-display"
                onClick={() => handleLaunchSession(false)}
                style={{
                  padding: '10px 14px',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontSize: '0.78rem',
                }}
              >
                <Play size={14} /> JOIN WITHOUT PULLING PEERS
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
