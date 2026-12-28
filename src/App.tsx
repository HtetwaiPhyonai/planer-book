import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ART_ASSETS,
  COVER_THEMES,
  PlannerView,
  STICKER_OPTIONS,
} from './types/planner';
import { formatMediumDate, relativeDayLabel, todayKey } from './lib/dates';
import { formatNotePreview } from './lib/noteFormat';
import { usePlannerData } from './hooks/usePlannerData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiquidCursor } from './components/LiquidCursor';
import { LiquidSurfaceController } from './components/LiquidSurfaceController';
import { TopBar } from './components/TopBar';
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

const SIDEBAR_PREF_KEY = 'mochi_info_sidebar_open';

function PlannerAppContent() {
  const [activeView, setActiveView] = useState<PlannerView>('today');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey());
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountModalTab, setAccountModalTab] = useState<AccountModalTab>('signin');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    try {
      const saved = window.localStorage.getItem(SIDEBAR_PREF_KEY);
      if (saved === 'true' || saved === 'false') {
        return saved === 'true';
      }
    } catch {
      // Ignore storage access issues
    }
    return window.matchMedia('(min-width: 1024px)').matches;
  });

  const handleToggleSidebar = () => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_PREF_KEY, String(next));
      } catch {
        // Ignore storage access issues
      }
      return next;
    });
  };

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <LiquidSurfaceController enabled={profile.cursorStyle !== 'off'}>
      <div className="relative min-h-screen flex flex-col bg-[#FAF5F7] overflow-x-clip">
        {/* Subtle sunlit cotton-linen desk backdrop with dappled shadows & dried chamomile */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 opacity-45"
          style={{
            backgroundImage: `url(${ART_ASSETS.deskBackdrop})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#FAF5F7]/75 via-[#FAF5F7]/84 to-[#FAF5F7]/92"
        />

        {/* Physics-driven Liquid Cursor & click ripple overlay */}
        <LiquidCursor styleMode={profile.cursorStyle} accentColor={activeTheme.accent} />

        <div className="relative z-10 flex flex-col min-h-screen">
          <TopBar
            activeView={activeView}
            onSelectView={setActiveView}
            plannerTitle={profile.plannerTitle}
            accentColor={activeTheme.accent}
            isSignedIn={isSignedIn}
            authBusy={authBusy}
            userDisplayName={user?.displayName || profile.displayName}
            userPhotoUrl={user?.photoURL}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={handleToggleSidebar}
            onOpenAccount={openAccountModal}
          />

          <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 pt-3 pb-24 md:pb-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
              {/* Primary Book & Workspace Column (9 cols when sidebar ON, 12 cols when OFF) */}
              <div className={sidebarOpen ? 'lg:col-span-9 min-w-0' : 'lg:col-span-12 min-w-0'}>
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
                  <p className="text-xs text-[#6C5E70] mt-0.5">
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
                    className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#6C5E70] hover:bg-[#F5EEF3] whitespace-nowrap"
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

                {recentPreviewEntries.length > 0 && (
                  <section aria-label="Other recent pages" className="mt-12">
                    <div className="flex items-end justify-between gap-4 mb-4">
                      <div>
                        <h2 className="font-display text-xl sm:text-2xl font-medium text-[#2D2430] tracking-tight">
                          Recent bunny pages
                        </h2>
                        <p className="text-xs text-[#6C5E70] mt-0.5">
                          Flip directly back to an earlier day in your year.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveView('memories')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2D2430] hover:underline whitespace-nowrap shrink-0"
                      >
                        View all
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {recentPreviewEntries.map((item) => {
                        const sticker = STICKER_OPTIONS.find((s) => s.id === item.sticker);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleOpenDate(item.dateKey)}
                            className="text-left bg-white/95 rounded-2xl p-5 border border-[#E5DAE2] hover:border-[#D4BECB] transition-all hover:-translate-y-0.5 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs text-[#6C5E70] font-mono-num">
                                {relativeDayLabel(item.dateKey)} · {formatMediumDate(item.dateKey)}
                              </p>
                              <h3 className="font-display text-base font-medium text-[#2D2430] mt-1 line-clamp-1">
                                {item.title || 'Untitled page'}
                              </h3>
                              <p className="text-xs text-[#6C5E70] mt-1.5 line-clamp-2 leading-relaxed">
                                {formatNotePreview(item.note) || 'Open this day to add notes.'}
                              </p>
                            </div>
                            {sticker?.src && (
                              <img
                                src={sticker.src}
                                alt={`${sticker.label} bunny`}
                                referrerPolicy="no-referrer"
                                className="w-14 h-14 object-contain mix-blend-multiply shrink-0 pointer-events-none"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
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

              {/* Floating 3D Info & Settings Sidebar (3 cols on desktop, collapsible card on mobile) */}
              {sidebarOpen && (
                <div className="order-first lg:order-none lg:col-span-3 min-w-0">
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
                    onClose={handleToggleSidebar}
                    onOpenAccount={openAccountModal}
                    onSelectView={setActiveView}
                    onUpdatePrefs={(patch) => void updateProfilePrefs(patch)}
                  />
                </div>
              )}
            </div>
          </main>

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

          {/* Quiet minimal footer */}
          <footer className="hidden md:block border-t border-[#E8DDE5] py-5 bg-[#FAF5F7]/70">
            <div className="max-w-[1440px] mx-auto px-6 lg:px-6 flex items-center justify-between text-xs text-[#6C5E70]">
              <span>{profile.plannerTitle || 'Mochi Bunny'} Planner</span>
              <div className="flex items-center gap-2">
                {COVER_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void updateProfilePrefs({ coverTheme: t.id })}
                    aria-label={`Switch cover theme to ${t.label}`}
                    className="w-4 h-4 rounded-full border transition-transform hover:scale-110"
                    style={{
                      backgroundColor: t.accent,
                      borderColor: profile.coverTheme === t.id ? '#2D2430' : 'transparent',
                    }}
                  />
                ))}
              </div>
            </div>
          </footer>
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
