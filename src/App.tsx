import { Component, ErrorInfo, ReactNode } from 'react';
import { useGameStore } from './store/gameStore';
import { LoadingScreen } from './screens/LoadingScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { GarageScreen } from './screens/GarageScreen';
import { ExploreWorldScreen } from './screens/ExploreWorldScreen';
import { EventsScreen } from './screens/EventsScreen';
import { MultiplayerScreen } from './screens/MultiplayerScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { GameCanvas } from './world/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { PauseMenu } from './components/PauseMenu';
import { TouchControls } from './components/TouchControls';
import { LandscapeGuard } from './components/LandscapeGuard';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMsg: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMsg: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ASTRIXOR 3D Runtime Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: '#080B12',
            color: '#F2F6FF',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 32,
            textAlign: 'center',
            gap: 14,
          }}
        >
          <h2 className="font-display">ASTRIXOR RENDERER ERROR</h2>
          <p style={{ color: '#93A4BE', maxWidth: 520 }}>{this.state.errorMsg}</p>
          <button
            className="btn-primary font-display"
            style={{ padding: '12px 24px', borderRadius: 8 }}
            onClick={() => window.location.reload()}
          >
            RELOAD ASTRIXOR
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  const screen = useGameStore((s) => s.screen);

  return (
    <SceneErrorBoundary>
      {screen === 'loading' && <LoadingScreen />}
      {screen === 'menu' && <MainMenuScreen />}
      {screen === 'garage' && <GarageScreen />}
      {screen === 'world' && <ExploreWorldScreen />}
      {screen === 'events' && <EventsScreen />}
      {screen === 'multiplayer' && <MultiplayerScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'playing' && (
        <>
          <GameCanvas />
          <GameHUD />
          <TouchControls />
          <PauseMenu />
          <LandscapeGuard />
        </>
      )}
    </SceneErrorBoundary>
  );
}

export default App;
