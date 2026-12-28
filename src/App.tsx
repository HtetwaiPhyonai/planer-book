import { useEffect, useMemo, useRef, useState } from 'react';
import { ART_ASSETS, COVER_THEMES, PlannerView } from './types/planner';
import { todayKey } from './lib/dates';
import { usePlannerData } from './hooks/usePlannerData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiquidCursor } from './components/LiquidCursor';
import { LiquidSurfaceController } from './components/LiquidSurfaceController';
import { DailySpread } from './components/DailySpread';
import { WeeklyView } from './components/WeeklyView';
import { YearView } from './components/YearView';
import { GoalsView } from './components/GoalsView';
import { HabitsView } from './components/HabitsView';
import { RecentPagesView } from './components/RecentPagesView';
import { BookSettingsView } from './components/BookSettingsView';
import { UndoToast } from './components/UndoToast';
import { AccountModal, AccountModalTab } from './components/AccountModal';
import { FloatingInfoSidebar } from './components/FloatingInfoSidebar';
import { WorkspaceSidebar } from './components/WorkspaceSidebar';

function PlannerAppContent() {
  const [activeView, setActiveView] = useState<PlannerView>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey());
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountModalTab, setAccountModalTab] = useState<AccountModalTab>('signin');
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [bookMode, setBookMode] = useState<'edit' | 'read'>('edit');
  const workspaceScrollRef = useRef<HTMLElement | null>(null);

  const {
    user,
    authBusy,
    authError,
    clearAuthError,
    needsEmailVerification,
    loadingCloud,
    syncError,
    savingLabel,
    isOnline,
    isSignedIn,
    showImportBanner,
    profile,
    entries,
    tasks,
    habits,
    weeklyPlans,
    goals,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    sendPasswordReset,
    resendVerificationEmail,
    refreshVerificationStatus,
    signOutUser,
    dismissLocalImport,
    updateProfilePrefs,
    recordVisitedDate,
    fetchEntryIfNeeded,
    upsertEntry,
    deleteEntry,
    addTask,
    toggleTask,
    deleteTask,
    moveOrCopyTask,
    moveOrCopyEntry,
    undoToast,
    runUndo,
    dismissUndo,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    upsertWeeklyPlan,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    importLocalPreviewToCloud,
    importSampleBook,
    exportBackupJson,
    importBackupJson,
  } = usePlannerData();

  const openAccountModal = (tab: AccountModalTab = 'signin') => {
    setAccountModalTab(tab);
    setAccountModalOpen(true);
  };

  const accountProviderLabel = user?.providerData?.some((p) => p.providerId === 'google.com')
    ? 'Google'
    : user
    ? 'Email & password'
    : undefined;

  const activeTheme = useMemo(
    () => COVER_THEMES.find((t) => t.id === profile.coverTheme) || COVER_THEMES[0],
    [profile.coverTheme]
  );

  const selectedEntry = useMemo(
    () => entries.find((e) => e.dateKey === selectedDateKey),
    [entries, selectedDateKey]
  );

  const allEntryDateKeys = useMemo(
    () => new Set(entries.map((e) => e.dateKey)),
    [entries]
  );

  const recentPreviewEntries = useMemo(
    () => entries.filter((e) => e.dateKey !== selectedDateKey).slice(0, 3),
    [entries, selectedDateKey]
  );

  const sidebarStats = useMemo(() => {
    const memoriesCount = entries.filter((e) => e.isMemory).length;
    const onlyTasks = tasks.filter((t) => t.kind !== 'schedule');
    const tasksDone = onlyTasks.filter((t) => t.completed).length;
    return {
      pagesWritten: entries.length,
      memoriesCount,
      tasksDone,
      tasksTotal: onlyTasks.length,
    };
  }, [entries, tasks]);

  useEffect(() => {
    if (isSignedIn && selectedDateKey) {
      void fetchEntryIfNeeded(selectedDateKey);
    }
  }, [isSignedIn, selectedDateKey, fetchEntryIfNeeded]);

  const handleOpenDate = (dateKey: string) => {
    setSelectedDateKey(dateKey);
    setActiveView('today');
    void recordVisitedDate(dateKey);
    workspaceScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <LiquidSurfaceController enabled={profile.cursorStyle !== 'off'}>
      <div className="relative isolate h-dvh w-screen overflow-hidden bg-[#FAF5F7]">
        {/* Subtle sunlit cotton-linen desk backdrop with dappled shadows & dried chamomile */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 opacity-45"
          style={{
            backgroundImage: `url(${ART_ASSETS.deskBackdrop})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-b from-[#FAF5F7]/75 via-[#FAF5F7]/84 to-[#FAF5F7]/92"
        />

        {/* Physics-driven Liquid Cursor & click ripple overlay */}
        <LiquidCursor styleMode={profile.cursorStyle} accentColor={activeTheme.accent} />

        <div className="relative z-10 h-full min-h-0">
          <main
            ref={workspaceScrollRef}
            className="absolute inset-0 overflow-y-auto overscroll-contain"
          >
            <div className="workspace-content mx-auto w-full max-w-[1440px] min-w-0 px-3 pb-24 pt-4 sm:px-5 md:pb-12 lg:px-6">
            {needsEmailVerification && (
              <div className="mb-5 px-5 py-3.5 rounded-2xl bg-[#FBF1E6] border border-[#E7C6A1] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#6B4214]">
                    Verify your email to unlock private cloud sync
                  </p>
                  <p className="text-xs text-[#845724] mt-0.5">
                    We sent a link to {user?.email}. Open it, then refresh below.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void refreshVerificationStatus()}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-white whitespace-nowrap disabled:opacity-60"
                    style={{ backgroundColor: activeTheme.accent }}
                  >
                    I verified my email
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void resendVerificationEmail()}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white border border-[#E2C29E] text-[#6B4214] hover:bg-[#FFF9F2] whitespace-nowrap disabled:opacity-60"
                  >
                    Resend link
                  </button>
                </div>
              </div>
            )}

            {showImportBanner && (
              <div className="mb-5 px-5 py-3.5 rounded-2xl bg-white border border-[#E5DAE2] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#2D2430]">
                    Bring your local preview pages into your account?
                  </p>
                  <p className="text-xs text-[#5E564E] mt-0.5">
                    Existing cloud pages will not be overwritten.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void importLocalPreviewToCloud()}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-white whitespace-nowrap"
                    style={{ backgroundColor: activeTheme.accent }}
                  >
                    Import preview pages
                  </button>
                  <button
                    type="button"
                    onClick={dismissLocalImport}
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#5E564E] hover:bg-[#F5EEF3] whitespace-nowrap"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {syncError && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-2xl bg-[#FAEBF0] border border-[#E9BDCC] text-sm text-[#8E2E4E]"
              >
                {syncError}
              </div>
            )}

            {activeView === 'today' && (
              <>
                <DailySpread
                  selectedDateKey={selectedDateKey}
                  onSelectDateKey={handleOpenDate}
                  bookMode={bookMode}
                  onBookModeChange={setBookMode}
                  entry={selectedEntry}
                  allEntryDateKeys={allEntryDateKeys}
                  tasks={tasks}
                  coverTheme={profile.coverTheme}
                  accentColor={activeTheme.accent}
                  softColor={activeTheme.soft}
                  ribbonColor={activeTheme.ribbon}
                  plannerTitle={profile.plannerTitle}
                  ownerName={user?.displayName || profile.displayName}
                  motto={profile.motto}
                  savingLabel={savingLabel}
                  onUpsertEntry={(dk, patch, debounce) =>
                    void upsertEntry(dk, patch, debounce)
                  }
                  onAddTask={(dk, text, timeSlot, priority, kind, endTime) =>
                    void addTask(dk, text, timeSlot, priority, kind, endTime)
                  }
                  onToggleTask={(task) => void toggleTask(task)}
                  onDeleteTask={(id) => void deleteTask(id)}
                  onMoveOrCopyTask={(task, targetDate, mode) =>
                    void moveOrCopyTask(task, targetDate, mode)
                  }
                  onMoveOrCopyEntry={(entry, targetDate, mode) =>
                    void moveOrCopyEntry(entry, targetDate, mode)
                  }
                />

              </>
            )}

            {activeView === 'week' && (
              <WeeklyView
                selectedDateKey={selectedDateKey}
                entries={entries}
                tasks={tasks}
                weeklyPlans={weeklyPlans}
                accentColor={activeTheme.accent}
                softColor={activeTheme.soft}
                savingLabel={savingLabel}
                onOpenDate={handleOpenDate}
                onUpsertWeeklyPlan={(wk, patch, debounce) =>
                  void upsertWeeklyPlan(wk, patch, debounce)
                }
                onAddTask={(dk, text, timeSlot, priority, kind, endTime) =>
                  void addTask(dk, text, timeSlot, priority, kind, endTime)
                }
                onToggleTask={(task) => void toggleTask(task)}
                onDeleteTask={(id) => void deleteTask(id)}
                onMoveOrCopyTask={(task, targetDate, mode) =>
                  void moveOrCopyTask(task, targetDate, mode)
                }
              />
            )}

            {activeView === 'year' && (
              <YearView
                entries={entries}
                tasks={tasks}
                coverTheme={profile.coverTheme}
                accentColor={activeTheme.accent}
                softColor={activeTheme.soft}
                ribbonColor={activeTheme.ribbon}
                plannerTitle={profile.plannerTitle}
                ownerName={user?.displayName || profile.displayName}
                motto={profile.motto}
                bookMode={bookMode}
                selectedDateKey={selectedDateKey}
                dob={profile.dob}
                onOpenDate={handleOpenDate}
                onMoveOrCopyTask={(task, targetDate, mode) =>
                  void moveOrCopyTask(task, targetDate, mode)
                }
                onMoveOrCopyEntry={(entry, targetDate, mode) =>
                  void moveOrCopyEntry(entry, targetDate, mode)
                }
              />
            )}

            {activeView === 'goals' && (
              <GoalsView
                goals={goals}
                accentColor={activeTheme.accent}
                softColor={activeTheme.soft}
                onAddGoal={(scope, periodKey, title, cat, notes) =>
                  void addGoal(scope, periodKey, title, cat, notes)
                }
                onUpdateGoalProgress={(goal, progress, completed) =>
                  void updateGoalProgress(goal, progress, completed)
                }
                onDeleteGoal={(id) => void deleteGoal(id)}
              />
            )}

            {activeView === 'habits' && (
              <HabitsView
                habits={habits}
                accentColor={activeTheme.accent}
                softColor={activeTheme.soft}
                onAddHabit={(name, cat, target) => void addHabit(name, cat, target)}
                onToggleHabitDate={(habit, dk) => void toggleHabitDate(habit, dk)}
                onDeleteHabit={(id) => void deleteHabit(id)}
              />
            )}

            {activeView === 'memories' && (
              <RecentPagesView
                entries={entries}
                tasks={tasks}
                recentDateKeys={profile.recentDateKeys}
                accentColor={activeTheme.accent}
                softColor={activeTheme.soft}
                onOpenDate={handleOpenDate}
                onDeleteEntry={(id) => void deleteEntry(id)}
                onMoveOrCopyEntry={(entry, targetDate, mode) =>
                  void moveOrCopyEntry(entry, targetDate, mode)
                }
                onAddStarterPages={() => void importSampleBook()}
              />
            )}

            {activeView === 'settings' && (
              <BookSettingsView
                profile={profile}
                accentColor={activeTheme.accent}
                softColor={activeTheme.soft}
                isSignedIn={isSignedIn}
                isOnline={isOnline}
                userEmail={user?.email}
                accountProviderLabel={accountProviderLabel}
                needsEmailVerification={needsEmailVerification}
                onUpdatePrefs={(patch) => void updateProfilePrefs(patch)}
                onOpenAccount={openAccountModal}
                onSignOut={() => void signOutUser()}
                onOpenDate={handleOpenDate}
                onExportBackup={exportBackupJson}
                onImportBackup={importBackupJson}
                onBackToToday={() => setActiveView('today')}
              />
            )}
            </div>
          </main>

          <WorkspaceSidebar
            expanded={sidebarExpanded}
            onToggleExpanded={() => setSidebarExpanded((expanded) => !expanded)}
            activeView={activeView}
            onSelectView={setActiveView}
            selectedDateKey={selectedDateKey}
            onOpenDate={handleOpenDate}
            bookMode={bookMode}
            onBookModeChange={setBookMode}
            recentEntries={recentPreviewEntries}
            plannerTitle={profile.plannerTitle}
            accentColor={activeTheme.accent}
            softColor={activeTheme.soft}
          >
            <FloatingInfoSidebar
              profile={profile}
              userDisplayName={user?.displayName || profile.displayName}
              userEmail={user?.email}
              userPhotoUrl={user?.photoURL}
              isSignedIn={isSignedIn}
              isOnline={isOnline}
              loadingCloud={loadingCloud}
              authBusy={authBusy}
              accentColor={activeTheme.accent}
              softColor={activeTheme.soft}
              activeView={activeView}
              pagesWritten={sidebarStats.pagesWritten}
              memoriesCount={sidebarStats.memoriesCount}
              tasksDone={sidebarStats.tasksDone}
              tasksTotal={sidebarStats.tasksTotal}
              onOpenAccount={openAccountModal}
              onSelectView={setActiveView}
              onUpdatePrefs={(patch) => void updateProfilePrefs(patch)}
            />
          </WorkspaceSidebar>

          <AccountModal
            open={accountModalOpen}
            initialTab={accountModalTab}
            user={user}
            profile={profile}
            isOnline={isOnline}
            authBusy={authBusy}
            authError={authError}
            needsEmailVerification={needsEmailVerification}
            accentColor={activeTheme.accent}
            softColor={activeTheme.soft}
            onClose={() => setAccountModalOpen(false)}
            onClearError={clearAuthError}
            onSignInGoogle={signInWithGoogle}
            onSignInEmail={signInWithEmail}
            onRegisterEmail={registerWithEmail}
            onSendPasswordReset={sendPasswordReset}
            onResendVerification={resendVerificationEmail}
            onRefreshVerification={refreshVerificationStatus}
            onSignOut={signOutUser}
            onOpenSettings={() => setActiveView('settings')}
          />

          {/* Undo toast for move/copy actions */}
          {undoToast && (
            <UndoToast
              message={undoToast.message}
              accentColor={activeTheme.accent}
              onUndo={() => void runUndo()}
              onDismiss={dismissUndo}
            />
          )}

        </div>
      </div>
    </LiquidSurfaceController>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PlannerAppContent />
    </ErrorBoundary>
  );
}
