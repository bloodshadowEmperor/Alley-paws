export interface CrazyGamesSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

export interface CrazyGamesGameModule {
  loadingStart?: () => void;
  loadingStop?: () => void;
  gameplayStart?: () => void;
  gameplayStop?: () => void;
  happytime?: () => void;
  settings?: CrazyGamesSettings;
  addSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
  removeSettingsChangeListener?: (listener: (settings: CrazyGamesSettings) => void) => void;
}

export interface CrazyGamesSDK {
  init?: () => Promise<void> | void;
  environment?: string;
  game?: CrazyGamesGameModule;
}

declare global {
  interface Window {
    __crazyGamesSdkPromise?: Promise<boolean>;
    CrazyGames?: {
      SDK?: CrazyGamesSDK;
    };
  }
}

export interface CrazyGamesSnapshot {
  available: boolean;
  initialized: boolean;
  environment: string;
  loadingActive: boolean;
  gameplayActive: boolean;
  muteAudio: boolean;
  lastEvents: string[];
}

type SettingsListener = (settings: CrazyGamesSettings) => void;

class CrazyGamesBridge {
  private initialized = false;
  private available = false;
  private loadingActive = false;
  private gameplayActive = false;
  private sdkMuteAudio = false;
  private eventLog: string[] = [];
  private listeners = new Set<SettingsListener>();
  private boundSdkListener: ((settings: CrazyGamesSettings) => void) | null = null;

  private getSdk(): CrazyGamesSDK | null {
    try {
      return window.CrazyGames?.SDK ?? null;
    } catch {
      return null;
    }
  }

  private recordEvent(name: string): void {
    this.eventLog.push(name);
    if (this.eventLog.length > 24) {
      this.eventLog.shift();
    }
  }

  public async init(): Promise<boolean> {
    if (this.initialized) return this.available;
    if (window.__crazyGamesSdkPromise) {
      try {
        await Promise.race([
          window.__crazyGamesSdkPromise,
          new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), 3000)),
        ]);
      } catch {
        // ignore script load failure
      }
    }
    const sdk = this.getSdk();
    if (!sdk) {
      this.initialized = true;
      this.available = false;
      this.recordEvent('fallback:standalone');
      return false;
    }

    try {
      if (typeof sdk.init === 'function') {
        await Promise.race([
          Promise.resolve(sdk.init()),
          new Promise<void>((resolve) => window.setTimeout(resolve, 3500)),
        ]);
      }
      this.available = true;
      this.initialized = true;
      this.recordEvent('init');

      const initialMute = Boolean(sdk.game?.settings?.muteAudio);
      this.sdkMuteAudio = initialMute;
      if (initialMute) {
        this.notifyListeners({ muteAudio: true });
      }

      if (typeof sdk.game?.addSettingsChangeListener === 'function') {
        this.boundSdkListener = (settings: CrazyGamesSettings) => {
          if (settings && typeof settings.muteAudio === 'boolean') {
            this.sdkMuteAudio = settings.muteAudio;
            this.recordEvent(settings.muteAudio ? 'settings:mute' : 'settings:unmute');
            this.notifyListeners(settings);
          }
        };
        sdk.game.addSettingsChangeListener(this.boundSdkListener);
      }

      // If loadingStart was called before SDK finished init, forward it now if still loading
      if (this.loadingActive) {
        try {
          sdk.game?.loadingStart?.();
        } catch {
          // ignore
        }
      }

      return true;
    } catch {
      this.initialized = true;
      this.available = false;
      this.recordEvent('init:fallback');
      return false;
    }
  }

  private notifyListeners(settings: CrazyGamesSettings): void {
    for (const cb of this.listeners) {
      try {
        cb(settings);
      } catch {
        // ignore listener errors
      }
    }
  }

  public isAudioMuted(): boolean {
    const sdk = this.getSdk();
    if (sdk?.game?.settings && typeof sdk.game.settings.muteAudio === 'boolean') {
      this.sdkMuteAudio = sdk.game.settings.muteAudio;
    }
    return this.sdkMuteAudio;
  }

  public onSettingsChange(cb: SettingsListener): () => void {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  }

  public loadingStart(): void {
    if (this.loadingActive) return;
    this.loadingActive = true;
    this.recordEvent('loadingStart');
    try {
      this.getSdk()?.game?.loadingStart?.();
    } catch {
      // ignore in standalone/local mode
    }
  }

  public loadingStop(): void {
    if (!this.loadingActive) return;
    this.loadingActive = false;
    this.recordEvent('loadingStop');
    try {
      this.getSdk()?.game?.loadingStop?.();
    } catch {
      // ignore in standalone/local mode
    }
  }

  public gameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    this.recordEvent('gameplayStart');
    try {
      this.getSdk()?.game?.gameplayStart?.();
    } catch {
      // ignore in standalone/local mode
    }
  }

  public gameplayStop(): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    this.recordEvent('gameplayStop');
    try {
      this.getSdk()?.game?.gameplayStop?.();
    } catch {
      // ignore in standalone/local mode
    }
  }

  public happytime(): void {
    this.recordEvent('happytime');
    try {
      this.getSdk()?.game?.happytime?.();
    } catch {
      // ignore in standalone/local mode
    }
  }

  public getSnapshot(): CrazyGamesSnapshot {
    const sdk = this.getSdk();
    return {
      available: this.available,
      initialized: this.initialized,
      environment: sdk?.environment ?? 'standalone',
      loadingActive: this.loadingActive,
      gameplayActive: this.gameplayActive,
      muteAudio: this.sdkMuteAudio,
      lastEvents: [...this.eventLog],
    };
  }

  public dispose(): void {
    const sdk = this.getSdk();
    if (this.boundSdkListener && typeof sdk?.game?.removeSettingsChangeListener === 'function') {
      try {
        sdk.game.removeSettingsChangeListener(this.boundSdkListener);
      } catch {
        // ignore
      }
    }
    this.boundSdkListener = null;
    this.listeners.clear();
  }
}

export const crazyGames = new CrazyGamesBridge();
