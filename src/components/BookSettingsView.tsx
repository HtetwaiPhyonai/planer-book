import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cake,
  Check,
  Copy,
  Download,
  FileText,
  HeartPulse,
  Phone,
  Upload,
} from 'lucide-react';
import {
  ART_ASSETS,
  BLOOD_TYPE_OPTIONS,
  BloodType,
  COVER_THEMES,
  CURSOR_STYLE_OPTIONS,
  CoverTheme,
  CursorStyle,
  SCHEMA_LIMITS,
  UserProfile,
} from '../types/planner';
import { AmbientSoundPlayer } from './AmbientSoundPlayer';
import {
  formatPersonalSummaryCard,
  getAgeFromDob,
  getNextBirthdayInfo,
  getZodiacSign,
} from '../lib/profileHelpers';

type ProfilePatch = Partial<
  Pick<
    UserProfile,
    | 'displayName'
    | 'plannerTitle'
    | 'coverTheme'
    | 'cursorStyle'
    | 'dob'
    | 'bloodType'
    | 'pronouns'
    | 'location'
    | 'phone'
    | 'emergencyName'
    | 'emergencyPhone'
    | 'allergies'
    | 'favoriteDrink'
    | 'motto'
    | 'bio'
  >
>;

interface BookSettingsViewProps {
  profile: UserProfile;
  accentColor: string;
  softColor: string;
  isSignedIn: boolean;
  isOnline: boolean;
  userEmail?: string | null;
  accountProviderLabel?: string;
  needsEmailVerification?: boolean;
  onUpdatePrefs: (patch: ProfilePatch) => void;
  onOpenAccount: (tab: 'signin' | 'register') => void;
  onSignOut: () => void;
  onOpenDate: (dateKey: string) => void;
  onExportBackup: () => void;
  onImportBackup: (rawText: string) => Promise<{ ok: boolean; message: string }>;
  onBackToToday: () => void;
}

export function BookSettingsView({
  profile,
  accentColor,
  softColor,
  isSignedIn,
  isOnline,
  userEmail,
  accountProviderLabel,
  needsEmailVerification,
  onUpdatePrefs,
  onOpenAccount,
  onSignOut,
  onOpenDate,
  onExportBackup,
  onImportBackup,
  onBackToToday,
}: BookSettingsViewProps) {
  const [draftTitle, setDraftTitle] = useState(profile.plannerTitle);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [pronouns, setPronouns] = useState(profile.pronouns || '');
  const [dob, setDob] = useState(profile.dob || '');
  const [bloodType, setBloodType] = useState<BloodType>(profile.bloodType || 'unknown');
  const [location, setLocation] = useState(profile.location || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [emergencyName, setEmergencyName] = useState(profile.emergencyName || '');
  const [emergencyPhone, setEmergencyPhone] = useState(profile.emergencyPhone || '');
  const [allergies, setAllergies] = useState(profile.allergies || '');
  const [favoriteDrink, setFavoriteDrink] = useState(profile.favoriteDrink || '');
  const [motto, setMotto] = useState(profile.motto || '');
  const [bio, setBio] = useState(profile.bio || '');

  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftTitle(profile.plannerTitle);
    setDisplayName(profile.displayName);
    setPronouns(profile.pronouns || '');
    setDob(profile.dob || '');
    setBloodType(profile.bloodType || 'unknown');
    setLocation(profile.location || '');
    setPhone(profile.phone || '');
    setEmergencyName(profile.emergencyName || '');
    setEmergencyPhone(profile.emergencyPhone || '');
    setAllergies(profile.allergies || '');
    setFavoriteDrink(profile.favoriteDrink || '');
    setMotto(profile.motto || '');
    setBio(profile.bio || '');
  }, [profile]);

  const age = useMemo(() => getAgeFromDob(dob), [dob]);
  const zodiac = useMemo(() => getZodiacSign(dob), [dob]);
  const nextBday = useMemo(() => getNextBirthdayInfo(dob), [dob]);

  const saveAllDetails = () => {
    onUpdatePrefs({
      plannerTitle: draftTitle,
      displayName,
      pronouns,
      dob,
      bloodType,
      location,
      phone,
      emergencyName,
      emergencyPhone,
      allergies,
      favoriteDrink,
      motto,
      bio,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleCopyCard = async () => {
    const mergedPreview: UserProfile = {
      ...profile,
      plannerTitle: draftTitle,
      displayName,
      pronouns,
      dob,
      bloodType,
      location,
      phone,
      emergencyName,
      emergencyPhone,
      allergies,
      favoriteDrink,
      motto,
      bio,
    };
    const text = formatPersonalSummaryCard(mergedPreview, userEmail);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2200);
    } catch {
      setBackupNotice({ ok: false, message: 'Clipboard access was blocked by your browser.' });
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      const result = await onImportBackup(content);
      setBackupNotice(result);
    } catch {
      setBackupNotice({ ok: false, message: 'Could not read the selected file.' });
    }
  };

  const inputClass =
    'w-full h-10 px-3 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#98899C] hover:border-[#CFBCCD] focus:outline-none focus:border-[#C94C74] focus:bg-white focus:ring-2 focus:ring-[#FAEBF0] transition-all';

  return (
    <section aria-label="Book cover, personal profile and settings" className="w-full animate-page-in">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-medium text-[#2D2430] tracking-tight">
            Book cover &amp; personal profile
          </h1>
          <p className="text-sm text-[#5E564E] mt-1">
            Personalize your cover, save birthday, blood type, and emergency info, or back up your book.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToToday}
          className="px-4 py-2 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] whitespace-nowrap"
        >
          Back to Today
        </button>
      </div>

      <div className="bg-white rounded-[28px] p-6 sm:p-10 book-shadow space-y-10">
        {/* Top Row: Cover Hero + Book Preferences */}
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-8 items-start">
          <div className="space-y-3">
            <div className="aspect-[3/4] w-full rounded-2xl overflow-hidden bg-[#FAF5F7]">
              <img
                src={ART_ASSETS.coverHero}
                alt="Fluffy cream lop-eared bunny peeking over stacked linen planner books"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div className="text-center">
              <p className="font-display text-base font-medium text-[#2D2430]">
                {displayName || profile.displayName}
                {pronouns ? <span className="text-xs font-normal text-[#7A6B7F]"> · {pronouns}</span> : null}
              </p>
              {(location || (bloodType && bloodType !== 'unknown')) && (
                <p className="text-xs text-[#5E564E] mt-0.5 font-mono-num">
                  {[location, bloodType !== 'unknown' ? `Blood ${bloodType}` : '']
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label
                htmlFor="settings-title-input"
                className="block text-xs font-medium text-[#2D2430] mb-1.5"
              >
                Book cover title
              </label>
              <div className="flex gap-2 max-w-md">
                <input
                  id="settings-title-input"
                  type="text"
                  value={draftTitle}
                  maxLength={SCHEMA_LIMITS.PLANNER_TITLE_MAX}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  onBlur={() => onUpdatePrefs({ plannerTitle: draftTitle })}
                  className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] hover:border-[#CFBCCD] focus:outline-none focus:border-[#C94C74] focus:bg-white focus:ring-2 focus:ring-[#FAEBF0] transition-all"
                />
                <button
                  type="button"
                  onClick={() => onUpdatePrefs({ plannerTitle: draftTitle })}
                  className="px-4 h-11 rounded-xl text-sm font-medium text-white shrink-0 hover:opacity-92 hover:-translate-y-[0.5px] active:translate-y-0 active:scale-[0.98] transition-all"
                  style={{ backgroundColor: accentColor }}
                >
                  Save
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#2D2430] mb-2">Cloth cover theme</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-xl">
                {COVER_THEMES.map((theme) => {
                  const active = profile.coverTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ coverTheme: theme.id as CoverTheme })}
                      className="px-3 py-2.5 rounded-xl border text-xs font-medium text-left flex items-center gap-2 transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: theme.soft,
                              borderColor: theme.accent,
                              color: '#2D2430',
                            }
                          : {
                              backgroundColor: '#FFFFFF',
                              borderColor: '#E5DAE2',
                              color: '#5E564E',
                            }
                      }
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: theme.accent }}
                      />
                      <span className="truncate">{theme.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#2D2430] mb-2">Liquid cursor style</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-xl">
                {CURSOR_STYLE_OPTIONS.map((opt) => {
                  const active = profile.cursorStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdatePrefs({ cursorStyle: opt.id as CursorStyle })}
                      className="px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: softColor,
                              borderColor: accentColor,
                              color: '#2D2430',
                            }
                          : {
                              backgroundColor: '#FFFFFF',
                              borderColor: '#E5DAE2',
                              color: '#5E564E',
                            }
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Computed Birthday Insight Strip */}
            {dob && (age !== null || zodiac || nextBday) && (
              <div
                className="max-w-xl p-4 rounded-2xl border border-[#ECE2EA] flex flex-wrap items-center justify-between gap-3"
                style={{ backgroundColor: softColor }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white flex items-center justify-center shrink-0">
                    <Cake className="w-4 h-4" style={{ color: accentColor }} />
                  </div>
                  <div className="text-xs text-[#2D2430]">
                    <p className="font-medium">
                      {age !== null ? `Age ${age}` : 'Birthday set'}
                      {zodiac ? ` · ${zodiac}` : ''}
                    </p>
                    {nextBday && (
                      <p className="text-[#5A4B60] font-mono-num mt-0.5">
                        {nextBday.isToday
                          ? 'Happy birthday today!'
                          : `${nextBday.daysUntil} day${nextBday.daysUntil === 1 ? '' : 's'} until next birthday (${nextBday.nextDateKey})`}
                      </p>
                    )}
                  </div>
                </div>

                {nextBday && (
                  <button
                    type="button"
                    onClick={() => onOpenDate(nextBday.nextDateKey)}
                    className="px-3 py-1.5 rounded-full bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#FAF5F7] whitespace-nowrap"
                  >
                    Open birthday page
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Cozy Ambient Background Sound Player */}
        <div className="pt-8 border-t border-[#EFE7EE] space-y-4">
          <div>
            <h2 className="font-display text-2xl font-medium text-[#2D2430]">
              Cozy ambient background sounds
            </h2>
            <p className="text-xs text-[#5E564E] mt-1">
              Play gentle rain, warm fireplace crackle, cafe murmur, or soft lo-fi study chords while journaling or planning.
            </p>
          </div>
          <AmbientSoundPlayer accentColor={accentColor} softColor={softColor} />
        </div>

        {/* Personal Almanac, Health & Emergency Info */}
        <div className="pt-8 border-t border-[#EFE7EE] space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-medium text-[#2D2430]">
                Personal info &amp; health card
              </h2>
              <p className="text-xs text-[#5E564E] mt-1">
                Private to your planner book — like the opening &ldquo;If Found&rdquo; page of a paper diary.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyCard()}
                className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors whitespace-nowrap"
              >
                {copiedNotice ? <Check className="w-3.5 h-3.5 text-[#3E7B61]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedNotice ? 'Copied card' : 'Copy info card'}
              </button>
              <button
                type="button"
                onClick={saveAllDetails}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl text-xs font-medium text-white whitespace-nowrap transition-opacity hover:opacity-92"
                style={{ backgroundColor: accentColor }}
              >
                {savedNotice && <Check className="w-3.5 h-3.5" />}
                {savedNotice ? 'Saved!' : 'Save details'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="profile-display-name" className="block text-xs font-medium text-[#2D2430] mb-1">
                Display name
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={displayName}
                maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-pronouns" className="block text-xs font-medium text-[#2D2430] mb-1">
                Pronouns
              </label>
              <input
                id="profile-pronouns"
                type="text"
                value={pronouns}
                maxLength={SCHEMA_LIMITS.PRONOUNS_MAX}
                onChange={(e) => setPronouns(e.target.value)}
                placeholder="e.g. she/her, he/him, they/them"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-dob" className="block text-xs font-medium text-[#2D2430] mb-1">
                Date of birth (DOB)
              </label>
              <input
                id="profile-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className={`${inputClass} font-mono-num`}
              />
            </div>

            <div>
              <label htmlFor="profile-blood-type" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2D2430] mb-1">
                <HeartPulse className="w-3.5 h-3.5" style={{ color: accentColor }} />
                Blood type
              </label>
              <select
                id="profile-blood-type"
                value={bloodType}
                onChange={(e) => setBloodType(e.target.value as BloodType)}
                className={inputClass}
              >
                {BLOOD_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-location" className="block text-xs font-medium text-[#2D2430] mb-1">
                City / Location
              </label>
              <input
                id="profile-location"
                type="text"
                value={location}
                maxLength={SCHEMA_LIMITS.LOCATION_MAX}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Tokyo, London, Singapore"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-phone" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2D2430] mb-1">
                <Phone className="w-3.5 h-3.5 text-[#7A6B7F]" />
                Phone number
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                maxLength={SCHEMA_LIMITS.PHONE_MAX}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 010 2030"
                className={`${inputClass} font-mono-num`}
              />
            </div>

            <div>
              <label htmlFor="profile-emergency-name" className="block text-xs font-medium text-[#2D2430] mb-1">
                Emergency contact name
              </label>
              <input
                id="profile-emergency-name"
                type="text"
                value={emergencyName}
                maxLength={SCHEMA_LIMITS.EMERGENCY_NAME_MAX}
                onChange={(e) => setEmergencyName(e.target.value)}
                placeholder="Family member or close friend"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-emergency-phone" className="block text-xs font-medium text-[#2D2430] mb-1">
                Emergency contact phone
              </label>
              <input
                id="profile-emergency-phone"
                type="tel"
                value={emergencyPhone}
                maxLength={SCHEMA_LIMITS.EMERGENCY_PHONE_MAX}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                placeholder="+1 555 010 9988"
                className={`${inputClass} font-mono-num`}
              />
            </div>

            <div>
              <label htmlFor="profile-drink" className="block text-xs font-medium text-[#2D2430] mb-1">
                Favorite tea / drink
              </label>
              <input
                id="profile-drink"
                type="text"
                value={favoriteDrink}
                maxLength={SCHEMA_LIMITS.FAVORITE_DRINK_MAX}
                onChange={(e) => setFavoriteDrink(e.target.value)}
                placeholder="e.g. Chamomile honey tea"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-allergies" className="block text-xs font-medium text-[#2D2430] mb-1">
                Allergies / medical notes
              </label>
              <input
                id="profile-allergies"
                type="text"
                value={allergies}
                maxLength={SCHEMA_LIMITS.ALLERGIES_MAX}
                onChange={(e) => setAllergies(e.target.value)}
                placeholder="None listed, or notes like peanuts, penicillin..."
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="profile-motto" className="block text-xs font-medium text-[#2D2430] mb-1">
                Personal motto / yearly mantra
              </label>
              <input
                id="profile-motto"
                type="text"
                value={motto}
                maxLength={SCHEMA_LIMITS.MOTTO_MAX}
                onChange={(e) => setMotto(e.target.value)}
                placeholder="Slow steps still move forward."
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="profile-bio" className="block text-xs font-medium text-[#2D2430]">
                About me / notebook note
              </label>
              <span className="text-[11px] font-mono-num text-[#8A7B90]">
                {bio.length}/{SCHEMA_LIMITS.BIO_MAX}
              </span>
            </div>
            <textarea
              id="profile-bio"
              rows={3}
              value={bio}
              maxLength={SCHEMA_LIMITS.BIO_MAX}
              onChange={(e) => setBio(e.target.value)}
              placeholder="A few favorite things, intentions for this year, or a short return note..."
              className="w-full p-3 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-sm text-[#2D2430] placeholder:text-[#98899C] hover:border-[#CFBCCD] focus:outline-none focus:border-[#C94C74] focus:bg-white focus:ring-2 focus:ring-[#FAEBF0] transition-all resize-none"
            />
          </div>
        </div>

        {/* Backup Tools & Account Sync */}
        <div className="pt-8 border-t border-[#EFE7EE] grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* JSON Backup Export / Import */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-[#2D2430]">Planner backup &amp; restore</p>
              <p className="text-xs text-[#5E564E] mt-1 leading-relaxed">
                Download a complete JSON copy of your profile, daily pages, tasks, habits, weekly plans, and goals—or restore from a previous backup.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export backup (JSON)
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Import backup
              </button>
              <a
                href="/mochi-bunny-planner-design-guide.pdf"
                download="Mochi-Bunny-Planner-Design-Guide.pdf"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FAF5F7] border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
              >
                <FileText className="w-3.5 h-3.5" style={{ color: accentColor }} />
                Design guide (PDF)
              </a>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </div>
            {backupNotice && (
              <p
                className={`text-xs rounded-xl px-3.5 py-2 border ${
                  backupNotice.ok
                    ? 'bg-[#EBF3EF] border-[#CBE0D5] text-[#2B5B47]'
                    : 'bg-[#FAEBF0] border-[#E9BDCC] text-[#8E2E4E]'
                }`}
              >
                {backupNotice.message}
              </p>
            )}
          </div>

          {/* Account & cloud sync */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-[#2D2430]">Account &amp; cloud sync</p>
              <p className="text-xs text-[#5E564E] mt-1 leading-relaxed">
                {isSignedIn
                  ? needsEmailVerification
                    ? `Signed in as ${userEmail || profile.displayName} — verify your email to unlock private cloud sync.`
                    : isOnline
                    ? `Synced to Private Cloud Firestore for ${userEmail || profile.displayName}${accountProviderLabel ? ` (${accountProviderLabel})` : ''}. Offline cache is enabled.`
                    : `Offline mode active for ${userEmail || profile.displayName}. Changes are cached locally and sync when reconnected.`
                  : 'You are using local browser preview. Sign in or register a free account to keep your own private planner book across devices.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSignedIn ? (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAccount('signin')}
                    className="px-4 py-2 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
                  >
                    Account details
                  </button>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="px-4 py-2 rounded-xl bg-[#FAEBF0] border border-[#E9BDCC] text-xs font-medium text-[#8E2E4E] hover:bg-[#F6DCE5] transition-colors"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAccount('signin')}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-white transition-opacity hover:opacity-92"
                    style={{ backgroundColor: accentColor }}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAccount('register')}
                    className="px-4 py-2 rounded-xl bg-white border border-[#E5DAE2] text-xs font-medium text-[#2D2430] hover:bg-[#F5EEF3] transition-colors"
                  >
                    Register account
                  </button>
                </>
              )}
            </div>

            <p className="text-[11px] text-[#8A7B90]">
              Calendar week start: Monday (ISO 8601 weekly planner)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
