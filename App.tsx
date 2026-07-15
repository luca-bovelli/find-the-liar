import { useEffect, useMemo, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Alert, AppState, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import {
  categories as builtInCategories,
  questionPairs as builtInQuestionPairs,
} from './src/content';
import { parseQuestionSetJson } from './src/content/importQuestionSet';
import {
  appendRecentQuestion,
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
import { AnswerScreen } from './src/screens/AnswerScreen';
import { AnswersRevealScreen } from './src/screens/AnswersRevealScreen';
import { HandoffScreen } from './src/screens/HandoffScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import {
  loadAppState,
  makeDefaultPlayer,
  saveAppState,
} from './src/storage';
import { colors } from './src/theme';
import type { PersistedAppState, Player, Round, Settings } from './src/types';

type AppScreen = 'home' | 'settings';

function GameApp() {
  const [appData, setAppData] = useState<PersistedAppState | null>(null);
  const [screen, setScreen] = useState<AppScreen>('home');
  const [round, setRound] = useState<Round | null>(null);
  const [appIsActive, setAppIsActive] = useState(AppState.currentState === 'active');
  const [isImporting, setIsImporting] = useState(false);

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

  const allCategories = useMemo(
    () => [...builtInCategories, ...(appData?.customCategories ?? [])],
    [appData?.customCategories],
  );
  const allQuestionPairs = useMemo(
    () => [...builtInQuestionPairs, ...(appData?.customQuestionPairs ?? [])],
    [appData?.customQuestionPairs],
  );

  if (!appData) {
    return (
      <View style={styles.loadingScreen}>
        <View style={styles.loadingMark}>
          <Text style={styles.loadingMarkText}>?</Text>
        </View>
        <ActivityIndicator color={colors.accent} size="small" />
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
    setAppData((current) => (current ? { ...current, settings } : current));
  };

  const startNewRound = () => {
    try {
      const nextRound = createRound({
        players: appData.players,
        settings: appData.settings,
        recentlyUsedQuestionIds: appData.recentlyUsedQuestionIds,
        questionPairs: allQuestionPairs,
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
              ),
            }
          : current,
      );
      haptic('success');
    } catch (error) {
      Alert.alert(
        'Can’t start this round',
        error instanceof Error ? error.message : 'Check the players and settings.',
      );
    }
  };

  const importQuestionSet = async () => {
    setIsImporting(true);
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
        throw new Error('Question-set files must be smaller than 2 MB.');
      }
      const text = await new File(asset.uri).text();
      const imported = parseQuestionSetJson(text, allCategories, allQuestionPairs);

      setAppData((current) => {
        if (!current) return current;
        return {
          ...current,
          customCategories: [...current.customCategories, ...imported.categoriesToAdd],
          customQuestionPairs: [
            ...current.customQuestionPairs,
            ...imported.questionsToAdd,
          ],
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

      const categoryMessage = imported.categoriesToAdd.length
        ? ` Created ${imported.categoriesToAdd.length} new ${
            imported.categoriesToAdd.length === 1 ? 'category' : 'categories'
          }.`
        : '';
      const duplicateMessage = imported.skippedDuplicates
        ? ` Skipped ${imported.skippedDuplicates} duplicate ${
            imported.skippedDuplicates === 1 ? 'pair' : 'pairs'
          }.`
        : '';
      Alert.alert(
        'Question set imported',
        `Added ${imported.questionsToAdd.length} question ${
          imported.questionsToAdd.length === 1 ? 'pair' : 'pairs'
        }.${categoryMessage}${duplicateMessage}`,
      );
    } catch (error) {
      Alert.alert(
        'Couldn’t import this file',
        error instanceof Error ? error.message : 'Choose a valid JSON question set.',
      );
    } finally {
      setIsImporting(false);
    }
  };

  const removeImportedContent = () => {
    Alert.alert(
      'Remove imported questions?',
      'This deletes every question set imported on this device. Built-in packs are unaffected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove all',
          style: 'destructive',
          onPress: () => {
            const customCategoryIds = new Set(
              appData.customCategories.map((category) => category.id),
            );
            setAppData((current) => {
              if (!current) return current;
              const remainingEnabled = current.settings.enabledCategoryIds.filter(
                (id) => !customCategoryIds.has(id),
              );
              return {
                ...current,
                customCategories: [],
                customQuestionPairs: [],
                recentlyUsedQuestionIds: current.recentlyUsedQuestionIds.filter((id) =>
                  builtInQuestionPairs.some((pair) => pair.id === id),
                ),
                settings: {
                  ...current.settings,
                  enabledCategoryIds: remainingEnabled.length
                    ? remainingEnabled
                    : builtInCategories
                        .filter((category) => category.defaultEnabled)
                        .map((category) => category.id),
                },
              };
            });
            haptic('warning');
          },
        },
      ],
    );
  };

  const isPrivatePhase = round?.phase === 'handoff' || round?.phase === 'answering';
  let content;

  if (!round && screen === 'settings') {
    content = (
      <SettingsScreen
        settings={appData.settings}
        categories={allCategories}
        playerCount={appData.players.length}
        maxImpostors={getMaxImpostors(appData.players.length)}
        customCategoryCount={appData.customCategories.length}
        customQuestionCount={appData.customQuestionPairs.length}
        isImporting={isImporting}
        onChange={updateSettings}
        onImportQuestionSet={() => void importQuestionSet()}
        onRemoveImported={removeImportedContent}
        onClearHistory={() => {
          haptic('success');
          setAppData((current) =>
            current ? { ...current, recentlyUsedQuestionIds: [] } : current,
          );
          Alert.alert('History reset', 'All question pairs are eligible again.');
        }}
        onClose={() => setScreen('home')}
      />
    );
  } else if (!round) {
    content = (
      <HomeScreen
        players={appData.players}
        validationError={playerError}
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
    } else if (round.phase === 'handoff') {
      content = (
        <HandoffScreen
          player={currentPlayer}
          currentIndex={round.currentPlayerIndex}
          totalPlayers={round.playerOrder.length}
          onReady={() => {
            haptic();
            setRound(beginAnswer(round));
          }}
        />
      );
    } else if (round.phase === 'answering') {
      content = (
        <AnswerScreen
          key={currentPlayer.id}
          player={currentPlayer}
          question={getQuestionForPlayer(round, currentPlayer.id)}
          answerType={round.answerType}
          placeholder={round.placeholder}
          onSubmit={(answer) => {
            haptic('success');
            setRound(submitAnswer(round, currentPlayer.id, answer));
          }}
        />
      );
    } else if (round.phase === 'answersReveal') {
      content = (
        <AnswersRevealScreen
          players={appData.players}
          round={round}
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
      {content}
      {!appIsActive && isPrivatePhase ? (
        <View style={styles.privacyCover}>
          <View style={styles.privacyMark}>
            <Text style={styles.privacyMarkText}>?</Text>
          </View>
          <Text style={styles.privacyTitle}>Private round in progress</Text>
          <Text style={styles.privacySubtitle}>Open the app to continue.</Text>
        </View>
      ) : null}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar style="dark" />
      <GameApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appRoot: { flex: 1, backgroundColor: colors.background },
  loadingScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    gap: 18,
  },
  loadingMark: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMarkText: { color: colors.white, fontSize: 38, fontWeight: '900' },
  errorText: { color: colors.danger, fontSize: 16, fontWeight: '700' },
  privacyCover: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyMark: {
    width: 70,
    height: 70,
    borderRadius: 24,
    backgroundColor: colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyMarkText: { color: colors.white, fontSize: 38, fontWeight: '900' },
  privacyTitle: { color: colors.ink, fontSize: 22, fontWeight: '900', marginTop: 20 },
  privacySubtitle: { color: colors.inkMuted, fontSize: 15, marginTop: 5 },
});
