import { useEffect, useMemo, useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { Jost_700Bold } from '@expo-google-fonts/jost/700Bold';
import { useFonts } from 'expo-font';
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Platform,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { AppDialog, type DialogConfig } from './src/components/AppDialog';
import { Logo } from './src/components/Logo';
import { PageStack } from './src/components/PageStack';
import { type QuestionDraft } from './src/components/QuestionEditorModal';
import {
  categories as builtInCategories,
  questionPairs as builtInQuestionPairs,
} from './src/content';
import { serializeQuestionSet } from './src/content/exportQuestionSet';
import {
  pairSignature,
  parseQuestionSetJson,
  uniqueId,
} from './src/content/importQuestionSet';
import {
  appendRecentQuestion,
  assignAvatars,
  beginAnswer,
  clampImpostorCount,
  createRound,
  getCurrentPlayerId,
  getMaxImpostors,
  getQuestionForPlayer,
  revealImpostors,
  submitAnswer,
  validatePlayers,
} from './src/game/engine';
import { categoryName, getStrings } from './src/i18n';
import { AnswersRevealScreen } from './src/screens/AnswersRevealScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { PlayScreen } from './src/screens/PlayScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import {
  loadAppState,
  makeDefaultPlayer,
  saveAppState,
} from './src/storage';
import { colors, font, type } from './src/theme';
import { installWebStyles } from './src/webStyles';

installWebStyles();
import type {
  Category,
  PersistedAppState,
  Player,
  QuestionPair,
  Round,
  Settings,
} from './src/types';

type AppScreen = 'home' | 'settings';

// Keeps one browser history entry per step into the app (web only): a step
// deeper pushes one, the browser's back calls `onBack`, and a step back
// taken in the app (its back buttons) goes back in the history to match.
function useBrowserBack(depth: number, onBack: () => void) {
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const depthRef = useRef(depth);
  depthRef.current = depth;
  // Entries pushed beyond the page's own, and pops we caused ourselves.
  const entries = useRef(0);
  const ownPops = useRef(0);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPop = () => {
      if (ownPops.current > 0) {
        ownPops.current -= 1;
        return;
      }
      entries.current = Math.max(0, entries.current - 1);
      onBackRef.current();
      // The app may have stayed where it was (a dialog closed, or it asked
      // before leaving a round): put the entry back so back still works.
      setTimeout(() => {
        while (entries.current < depthRef.current) {
          entries.current += 1;
          window.history.pushState({ findTheLiar: entries.current }, '');
        }
      }, 0);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    if (depth > entries.current) {
      while (entries.current < depth) {
        entries.current += 1;
        window.history.pushState({ findTheLiar: entries.current }, '');
      }
    } else if (depth < entries.current) {
      const steps = entries.current - depth;
      entries.current = depth;
      ownPops.current += 1;
      window.history.go(-steps);
    }
  }, [depth]);
}

function GameApp({ fontsLoaded }: { fontsLoaded: boolean }) {
  const [appData, setAppData] = useState<PersistedAppState | null>(null);
  const [screen, setScreen] = useState<AppScreen>('home');
  const [round, setRound] = useState<Round | null>(null);
  const [dialog, setDialog] = useState<DialogConfig | null>(null);
  const [appIsActive, setAppIsActive] = useState(AppState.currentState === 'active');
  const [homeAvatars, setHomeAvatars] = useState<Record<string, number>>({});
  const settingsBackRef = useRef<(() => boolean) | null>(null);
  // How deep settings is: 1 on its list, 2 inside a pack.
  const [settingsDepth, setSettingsDepth] = useState(1);

  // Reshuffle the avatar cast every time the players screen is (re)opened;
  // the same assignment is then carried into the next round.
  const showingHome = Boolean(appData) && !round && screen === 'home';
  useEffect(() => {
    if (showingHome) {
      setHomeAvatars(assignAvatars(appData?.players.map((player) => player.id) ?? []));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showingHome]);

  // Players added while the screen is open get one of the unused variants.
  useEffect(() => {
    if (!appData) {
      return;
    }
    setHomeAvatars((current) => {
      const ids = appData.players.map((player) => player.id);
      if (ids.every((id) => current[id] !== undefined)) {
        return current;
      }
      return assignAvatars(ids, current);
    });
  }, [appData?.players]);

  useEffect(() => {
    let mounted = true;
    void loadAppState().then((state) => {
      if (mounted) {
        setAppData(state);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setAppIsActive(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!appData) {
      return;
    }
    const timeout = setTimeout(() => {
      void saveAppState(appData).catch(() => {
        // The game remains usable even if the device refuses a local write.
      });
    }, 150);
    return () => clearTimeout(timeout);
  }, [appData]);

  const s = getStrings(appData?.settings.language ?? 'en');

  const haptic = (kind: 'selection' | 'success' | 'warning' = 'selection') => {
    if (!appData?.settings.hapticsEnabled) {
      return;
    }
    if (kind === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (kind === 'warning') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      void Haptics.selectionAsync();
    }
  };

  const playerError = useMemo(() => {
    if (!appData) {
      return null;
    }
    return validatePlayers(appData.players);
  }, [appData]);


  const quitRound = () => {
    setDialog({
      title: s.leaveRoundTitle,
      message: s.leaveRoundMessage,
      actions: [
        { label: s.keepPlaying, variant: 'ghost' },
        {
          label: s.leaveRound,
          variant: 'reveal',
          onPress: () => {
            haptic('warning');
            setRound(null);
            setScreen('home');
          },
        },
      ],
    });
  };
  const quitRoundRef = useRef(quitRound);
  quitRoundRef.current = quitRound;

  // One step back, from whichever back there is: Android's back button,
  // or the browser's (Android's back gesture and iOS's swipe back in the
  // installed web app). Never falls through to closing the app unless the
  // home screen is already showing.
  const handleBack = (): boolean => {
    if (dialog) {
      setDialog(null);
      return true;
    }
    if (round) {
      if (round.phase === 'impostorReveal') {
        setRound(null);
        setScreen('home');
      } else {
        quitRoundRef.current();
      }
      return true;
    }
    if (screen === 'settings') {
      // Settings gets first refusal (closes pack view / edit mode).
      if (settingsBackRef.current?.()) {
        return true;
      }
      setScreen('home');
      return true;
    }
    return false;
  };
  const handleBackRef = useRef(handleBack);
  handleBackRef.current = handleBack;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () =>
      handleBackRef.current(),
    );
    return () => subscription.remove();
  }, []);

  // Every step into the app is an entry on the browser's history, so its
  // back steps back the same way the app's back buttons do (as in Fallboard).
  const navDepth = round ? 1 : screen === 'settings' ? settingsDepth : 0;
  useBrowserBack(navDepth, () => handleBackRef.current());

  if (!appData || !fontsLoaded) {
    return (
      <View style={styles.loadingScreen}>
        <Logo width={168} />
        <ActivityIndicator color={colors.t2} size="small" />
      </View>
    );
  }

  const updatePlayers = (players: Player[]) => {
    setAppData((current) => {
      if (!current) return current;
      return {
        ...current,
        players,
        settings: {
          ...current.settings,
          impostorCount: clampImpostorCount(
            current.settings.impostorCount,
            players.length,
          ),
        },
      };
    });
  };

  const updateSettings = (settings: Settings) => {
    haptic();
    setAppData((current) =>
      current
        ? {
            ...current,
            settings,
            // A smaller memory takes effect immediately.
            recentlyUsedQuestionIds:
              settings.repeatMemorySize > 0
                ? current.recentlyUsedQuestionIds.slice(-settings.repeatMemorySize)
                : [],
          }
        : current,
    );
  };

  const startNewRound = () => {
    try {
      const nextRound = createRound({
        players: appData.players,
        settings: appData.settings,
        recentlyUsedQuestionIds: appData.recentlyUsedQuestionIds,
        questionPairs: appData.questionPairs,
        avatarIndexByPlayerId: homeAvatars,
      });
      setRound(nextRound);
      setScreen('home');
      setAppData((current) =>
        current
          ? {
              ...current,
              recentlyUsedQuestionIds: appendRecentQuestion(
                current.recentlyUsedQuestionIds,
                nextRound.questionPairId,
                current.settings.repeatMemorySize,
              ),
            }
          : current,
      );
      haptic('success');
    } catch (error) {
      setDialog({
        title: s.cantStartTitle,
        message:
          error instanceof Error
            ? (s.engineErrors[error.message] ?? error.message)
            : s.cantStartFallback,
        actions: [{ label: s.ok, variant: 'secondary' }],
      });
    }
  };

  // Shared tail of both import paths: parse, merge, report. Returns
  // whether the import succeeded (the paste sheet closes on success).
  const applyImportedText = (text: string): boolean => {
    try {
      const imported = parseQuestionSetJson(text, appData.categories, appData.questionPairs);

      setAppData((current) => {
        if (!current) return current;
        return {
          ...current,
          categories: [...current.categories, ...imported.categoriesToAdd],
          questionPairs: [...current.questionPairs, ...imported.questionsToAdd],
          settings: {
            ...current.settings,
            enabledCategoryIds: [
              ...new Set([
                ...current.settings.enabledCategoryIds,
                ...imported.affectedCategoryIds,
              ]),
            ],
          },
        };
      });
      haptic('success');

      const parts = [
        s.importedPairs(imported.questionsToAdd.length),
        imported.categoriesToAdd.length
          ? s.importedCategories(imported.categoriesToAdd.length)
          : '',
        imported.skippedDuplicates ? s.importedSkipped(imported.skippedDuplicates) : '',
      ].filter(Boolean);
      setDialog({
        title: s.importedTitle,
        message: parts.join(' '),
        actions: [{ label: s.ok, variant: 'secondary' }],
      });
      return true;
    } catch (error) {
      setDialog({
        title: s.importFailedTitle,
        message: error instanceof Error ? error.message : s.importFailedFallback,
        actions: [{ label: s.ok, variant: 'secondary' }],
      });
      return false;
    }
  };

  const importFromFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/json', 'text/plain'],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) {
        return;
      }
      const asset = result.assets[0];
      if (asset.size && asset.size > 2_000_000) {
        throw new Error(s.importTooLarge);
      }
      // On web the picker returns a DOM File; expo-file-system is native-only.
      const text = asset.file
        ? await asset.file.text()
        : await new File(asset.uri).text();
      applyImportedText(text);
    } catch (error) {
      setDialog({
        title: s.importFailedTitle,
        message: error instanceof Error ? error.message : s.importFailedFallback,
        actions: [{ label: s.ok, variant: 'secondary' }],
      });
    }
  };

  const shareCategory = async (categoryId: string) => {
    const category = appData.categories.find((candidate) => candidate.id === categoryId);
    if (!category) {
      return;
    }
    const pairs = appData.questionPairs.filter((pair) => pair.categoryId === categoryId);
    try {
      await Share.share({
        title: `${categoryName(category, appData.settings.language)} — Find the Liar`,
        message: serializeQuestionSet(category, pairs),
      });
    } catch {
      // The user backed out of the share sheet.
    }
  };

  const addPack = (): string => {
    const usedIds = new Set(appData.categories.map((category) => category.id));
    const id = uniqueId(`pack-${Date.now().toString(36)}`, usedIds);
    const pack: Category = {
      id,
      name: '',
      description: '',
      emoji: '📦',
      defaultEnabled: false,
      ageRating: 0,
    };
    haptic();
    setAppData((current) =>
      current
        ? {
            ...current,
            categories: [...current.categories, pack],
            settings: {
              ...current.settings,
              enabledCategoryIds: [...current.settings.enabledCategoryIds, id],
            },
          }
        : current,
    );
    return id;
  };

  const updatePack = (id: string, changes: { name?: string; emoji?: string }) => {
    setAppData((current) =>
      current
        ? {
            ...current,
            categories: current.categories.map((category) =>
              category.id === id ? { ...category, ...changes } : category,
            ),
          }
        : current,
    );
  };

  const deletePack = (id: string) => {
    haptic('warning');
    setAppData((current) => {
      if (!current) return current;
      const removedPairIds = new Set(
        current.questionPairs
          .filter((pair) => pair.categoryId === id)
          .map((pair) => pair.id),
      );
      return {
        ...current,
        categories: current.categories.filter((category) => category.id !== id),
        questionPairs: current.questionPairs.filter((pair) => pair.categoryId !== id),
        recentlyUsedQuestionIds: current.recentlyUsedQuestionIds.filter(
          (pairId) => !removedPairIds.has(pairId),
        ),
        settings: {
          ...current.settings,
          enabledCategoryIds: current.settings.enabledCategoryIds.filter(
            (categoryId) => categoryId !== id,
          ),
        },
      };
    });
  };

  const saveQuestion = (draft: QuestionDraft) => {
    haptic('success');
    setAppData((current) => {
      if (!current) return current;
      if (draft.id) {
        const id = draft.id;
        return {
          ...current,
          questionPairs: current.questionPairs.map((pair) =>
            pair.id === id ? { ...(draft as QuestionPair), id } : pair,
          ),
        };
      }
      const usedIds = new Set(current.questionPairs.map((pair) => pair.id));
      const id = uniqueId(`${draft.categoryId}-q`, usedIds);
      return {
        ...current,
        questionPairs: [...current.questionPairs, { ...draft, id }],
      };
    });
  };

  const deleteQuestion = (pairId: string) => {
    haptic('warning');
    setAppData((current) =>
      current
        ? {
            ...current,
            questionPairs: current.questionPairs.filter((pair) => pair.id !== pairId),
            recentlyUsedQuestionIds: current.recentlyUsedQuestionIds.filter(
              (id) => id !== pairId,
            ),
          }
        : current,
    );
  };

  // Re-adds bundle packs/questions that were deleted, skipping anything
  // that still exists (by id or by question-text signature).
  const restoreBuiltIns = () => {
    haptic('success');
    setAppData((current) => {
      if (!current) return current;
      const categoryIds = new Set(current.categories.map((category) => category.id));
      const pairIds = new Set(current.questionPairs.map((pair) => pair.id));
      const signatures = new Set(
        current.questionPairs.map((pair) => pairSignature(pair.questions)),
      );
      const categoriesToAdd = builtInCategories.filter(
        (category) => !categoryIds.has(category.id),
      );
      const pairsToAdd = builtInQuestionPairs.filter(
        (pair) => !pairIds.has(pair.id) && !signatures.has(pairSignature(pair.questions)),
      );
      if (!categoriesToAdd.length && !pairsToAdd.length) {
        return current;
      }
      return {
        ...current,
        categories: [...current.categories, ...categoriesToAdd],
        questionPairs: [...current.questionPairs, ...pairsToAdd],
      };
    });
  };

  const isPrivatePhase = round?.phase === 'handoff' || round?.phase === 'answering';
  let content;

  if (!round && screen === 'settings') {
    content = (
      <SettingsScreen
        settings={appData.settings}
        categories={appData.categories}
        questionPairs={appData.questionPairs}
        strings={s}
        playerCount={appData.players.length}
        maxImpostors={getMaxImpostors(appData.players.length)}
        onChange={updateSettings}
        onImportText={(text) => Promise.resolve(applyImportedText(text))}
        onImportFile={() => void importFromFile()}
        onShareCategory={(categoryId) => void shareCategory(categoryId)}
        onAddPack={addPack}
        onUpdatePack={updatePack}
        onDeletePack={deletePack}
        onSaveQuestion={saveQuestion}
        onDeleteQuestion={deleteQuestion}
        onRestoreBuiltIns={restoreBuiltIns}
        onClearHistory={() => {
          haptic('success');
          setAppData((current) =>
            current ? { ...current, recentlyUsedQuestionIds: [] } : current,
          );
        }}
        backHandlerRef={settingsBackRef}
        onDepthChange={setSettingsDepth}
        onClose={() => setScreen('home')}
      />
    );
  } else if (!round) {
    content = (
      <HomeScreen
        players={appData.players}
        avatarAssignment={homeAvatars}
        strings={s}
        validationError={playerError ? (s.engineErrors[playerError] ?? playerError) : null}
        onChangePlayerName={(playerId, name) => {
          updatePlayers(
            appData.players.map((player) =>
              player.id === playerId ? { ...player, name } : player,
            ),
          );
        }}
        onAddPlayer={() => {
          if (appData.players.length >= 20) return;
          haptic();
          updatePlayers([
            ...appData.players,
            makeDefaultPlayer(appData.players.length),
          ]);
        }}
        onRemovePlayer={(playerId) => {
          haptic('warning');
          updatePlayers(appData.players.filter((player) => player.id !== playerId));
        }}
        onOpenSettings={() => {
          haptic();
          setScreen('settings');
        }}
        onStartRound={startNewRound}
      />
    );
  } else {
    const currentPlayerId = getCurrentPlayerId(round);
    const currentPlayer = appData.players.find((player) => player.id === currentPlayerId);

    if (!currentPlayer) {
      content = (
        <View style={styles.loadingScreen}>
          <Text style={styles.errorText}>A player is missing from this round.</Text>
        </View>
      );
    } else if (round.phase === 'handoff' || round.phase === 'answering') {
      content = (
        <PlayScreen
          key={currentPlayer.id}
          player={currentPlayer}
          avatarIndex={round.avatarIndexByPlayerId[currentPlayer.id] ?? 0}
          currentIndex={round.currentPlayerIndex}
          totalPlayers={round.playerOrder.length}
          question={getQuestionForPlayer(round, currentPlayer.id)}
          placeholder={round.placeholder || s.answerPlaceholders[round.answerType]}
          flipHint={s.tapToFlip}
          flipped={round.phase === 'answering'}
          onFlip={() => {
            haptic();
            setRound(beginAnswer(round));
          }}
          onSubmit={(answer) => {
            haptic('success');
            setRound(submitAnswer(round, currentPlayer.id, answer));
          }}
          onQuit={quitRound}
        />
      );
    } else if (round.phase === 'answersReveal') {
      const pair = appData.questionPairs.find((candidate) => candidate.id === round.questionPairId);
      const pack = pair && appData.categories.find((category) => category.id === pair.categoryId);
      content = (
        <AnswersRevealScreen
          players={appData.players}
          round={round}
          strings={s}
          packLabel={pack ? `${pack.emoji} ${categoryName(pack, appData.settings.language)}`.trim() : undefined}
          onHaptic={haptic}
          onReveal={() => {
            haptic('warning');
            setRound(revealImpostors(round));
          }}
        />
      );
    } else {
      content = (
        <ResultScreen
          players={appData.players}
          round={round}
          strings={s}
          onNextRound={startNewRound}
          onBackToPlayers={() => {
            haptic();
            setRound(null);
            setScreen('home');
          }}
        />
      );
    }
  }

  return (
    <View style={styles.appRoot}>
      <PageStack
        pageKey={round ? 'round' : screen}
        depth={!round && screen === 'settings' ? 1 : 0}
        appear
      >
        {content}
      </PageStack>
      <AppDialog config={dialog} onClose={() => setDialog(null)} />
      {!appIsActive && isPrivatePhase ? (
        <View style={styles.privacyCover}>
          <Logo width={168} />
          <Text style={[styles.privacyTitle, font(type.l, 500)]}>{s.roundInProgress}</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  // The interface uses the system face (Fallboard's); Jost Bold stays for
  // the "?" marks on the game's cards.
  const [fontsLoaded] = useFonts({ Jost_700Bold });

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style="light" />
      <GameApp fontsLoaded={fontsLoaded} />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1, backgroundColor: colors.bg },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
    gap: 28,
  },
  errorText: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  privacyCover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  privacyTitle: { color: colors.t2 },
});
