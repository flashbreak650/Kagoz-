import { AppLanguage, FilterValue } from './types';

export interface KagozStrings {
  tagline: string;
  newNote: string;
  yourSpace: string;
  homePage: string;
  allNotes: string;
  pinned: string;
  archive: string;
  trash: string;
  collections: string;
  lockNotebook: string;
  settingsPrefs: string;
  savingLocally: string;
  myNotebook: string;
  privateNotebook: string;
  openMenu: string;
  closeMenu: string;

  // NoteList
  notebookLabel: string;
  madeForIdeas: string;
  eyebrow: string;
  searchPlaceholder: string;
  searchAria: string;
  clearSearch: string;
  notesCount: (count: number) => string;
  recentlyTouched: string;
  emptyListTitle: string;
  emptyListBody: string;
  untitledNote: string;
  emptyPage: string;
  endOfPage: string;

  // NoteEditor Home & Editor
  backToList: string;
  homeHeroTitleTop: string;
  homeHeroTitleItalic: string;
  homeHeroDesc: string;
  writeNewNote: string;
  noteSummary: string;
  emptyTrashCount: (count: number) => string;
  recentAndPinned: string;
  itemsCount: (count: number) => string;
  noNotesYet: string;
  prefsAndBackup: string;
  changeTheme: string;
  fontSizeLabel: string;
  fontSizes: [string, string][];
  downloadBackup: string;
  downloadPdf: string;
  homeWord: string;
  saveNow: string;
  saved: string;
  copy: string;
  share: string;
  pinTitle: string;
  moreOptions: string;
  duplicate: string;
  deleteForever: string;
  inTrashNotice: string;
  restoreNote: string;
  smallerText: string;
  largerText: string;
  bullet: string;
  checklist: string;
  divider: string;
  timeStamp: string;
  voice: string;
  stopRec: (dur: string) => string;
  camera: string;
  photo: string;
  noteSheet: string;
  noteNum: (n: string) => string;
  readView: string;
  editView: string;
  titlePlaceholder: string;
  bodyPlaceholder: string;
  detectedLinks: string;
  detectedCode: string;
  copyCode: string;
  codeCopied: string;
  attachmentsTitle: string;
  voiceMemoLabel: (idx: number) => string;
  downloadLabel: string;
  deleteLabel: string;
  wordsCount: (count: number) => string;
  updatedAt: string;
  archiveBtn: string;
  trashBtn: string;
  closeBtn: string;
  deleteNoteAria: (title: string) => string;

  // Settings
  settingsTitle: string;
  settingsSubtitle: string;
  goBack: string;
  tabAppearance: string;
  tabWriting: string;
  tabSecurity: string;
  tabBackup: string;
  appearanceHeading: string;
  languageLabel: string;
  languageDesc: string;
  themeLabel: string;
  themeDesc: string;
  editorFontSize: string;
  editorFontDesc: string;
  compactList: string;
  showWordCount: string;
  defaultNoteColor: string;
  writingHeading: string;
  defaultCollection: string;
  defaultTitleLabel: string;
  defaultTitleHint: string;
  defaultTitlePlaceholder: string;
  sortLabel: string;
  sortRecent: string;
  sortOldest: string;
  sortAz: string;
  lineSpacing: string;
  spacingTight: string;
  spacingNormal: string;
  spacingWide: string;
  workflowHeading: string;
  showPreview: string;
  showDates: string;
  autosaveNotes: string;
  securityHeading: string;
  pinLockTitle: string;
  pinLockOnDesc: string;
  pinLockOffDesc: string;
  lockOnBadge: string;
  lockOffBadge: string;
  newPinLabel: string;
  confirmPinLabel: string;
  pinPlaceholderExample: string;
  pinConfirmPlaceholder: string;
  enableLockBtn: string;
  lockNowBtn: string;
  changePinBtn: string;
  disableLockBtn: string;
  currentPinLabel: string;
  currentPinPlaceholder: string;
  newPinPlaceholder: string;
  saveNewPinBtn: string;
  disablePinPrompt: string;
  disableLockSubmitBtn: string;
  wherePinSaved: string;
  wherePinSavedDesc: string;
  pinErrLength: string;
  pinErrMatch: string;
  pinErrCurrent: string;
  pinErrWrong: string;
  pinErrNewLength: string;
  pinErrNewMatch: string;
  pinErrDisable: string;
  backupHeading: string;
  whereDataLives: string;
  whereDataLivesDesc: string;
  exportJson: string;
  restoreBackup: string;
  exportTxt: string;
  exportPdf: string;
  emptyTrash: string;
  resetAllData: string;
  aboutHeading: string;
  checkUpdate: string;
  checkingUpdate: string;

  // Modals & Toasts
  cameraTitle: string;
  cameraUnsupported: string;
  cameraPermError: string;
  pickFromPhone: string;
  rotateCamera: string;
  takePhoto: string;
  shareTitle: string;
  noBodyText: string;
  copyTextBtn: string;
  sharePdfBtn: string;
  shareTxtBtn: string;
  shareWhatsapp: string;
  shareEmail: string;
  lockBadge: string;
  lockHeadline: string;
  lockSubtitle: string;
  pinInputPlaceholder: string;
  keypadClear: string;
  unlockChecking: string;
  unlockBtn: string;
  wrongPin: string;
  minPinError: string;
  updateKicker: string;
  updateNewLabel: string;
  updateCurrentLabel: string;
  updateSizeLabel: string;
  updateWhatsNew: string;
  updateSafeNote: string;
  updateLater: string;
  updateDetails: string;
  updateBackShort: string;
  updateDetailsTitle: string;
  updateApkSizeLabel: string;
  updateReleaseDateLabel: string;
  updateSizeNote: string;
  updateChangelogFull: string;
  updateNowNative: string;
  updateNowWeb: string;
  cloudBackupHeading: string;
  cloudBackupOnDesc: string;
  cloudBackupOffDesc: string;
  cloudConnectBtn: string;
  cloudConnecting: string;
  cloudSyncNow: string;
  cloudSyncing: string;
  cloudDisconnect: string;
  cloudConnectedBadge: string;
  cloudLastSynced: (time: string) => string;
  deviceAutoBackupLabel: string;
  deviceAutoBackupDesc: string;

  // Toasts & Dialogs
  toastPinned: string;
  toastUnpinned: string;
  toastArchiveUpdated: string;
  toastMovedToTrash: string;
  toastRestored: string;
  toastDuplicated: string;
  toastNothingToCopy: string;
  toastCopied: string;
  toastCopyFailed: string;
  toastDeletedForever: string;
  toastSettingsSaved: string;
  toastBackupSavedNative: string;
  toastBackupDownloaded: string;
  toastBackupFailed: string;
  toastNoNotesToExport: string;
  toastFileSavedNative: string;
  toastTxtDownloaded: string;
  toastTxtFailed: string;
  toastNoNotesForPdf: string;
  toastPdfSavedNative: string;
  toastPdfDownloaded: string;
  toastPdfFailed: string;
  toastAttachmentSavedNative: string;
  toastAttachmentDownloaded: string;
  toastAttachmentFailed: string;
  toastNothingToShare: string;
  toastLockEnabled: string;
  toastPinUpdated: string;
  toastLockDisabled: string;
  toastTrashAlreadyEmpty: string;
  toastTrashCleared: string;
  toastResetDone: string;
  toastBackupRestored: string;
  toastPhotoSaved: string;
  toastPhotoFailed: string;
  toastCameraFailed: string;
  toastVoiceUnsupported: string;
  toastVoiceSaved: string;
  toastVoiceFailed: string;
  toastMicDenied: string;
  toastAttachmentRemoved: string;
  toastAlreadyLatest: string;
  toastUpdateCheckFailed: string;
  toastCloudRestored: (count: number) => string;
  toastCloudSynced: string;
  toastCloudSignInFailed: string;
  toastCloudDisconnected: string;
  toastDeviceRestored: (count: number) => string;

  confirmDeleteTitle: string;
  confirmDeleteMsg: string;
  confirmDeleteBtn: string;
  confirmRestoreTitle: string;
  confirmRestoreMsg: string;
  confirmRestoreAdd: string;
  confirmRestoreReplace: string;
  confirmInvalidTitle: string;
  confirmInvalidMsg: string;
  confirmOk: string;
  confirmCancel: string;
  confirmEmptyTrashTitle: string;
  confirmEmptyTrashMsg: (count: number) => string;
  confirmEmptyTrashBtn: string;
  confirmResetTitle: string;
  confirmResetMsg: string;
  confirmResetBtn: string;
}

const BN: KagozStrings = {
  tagline: 'THOUGHTS, KEPT WELL.',
  newNote: 'নতুন নোট',
  yourSpace: 'আপনার জায়গা',
  homePage: 'হোম পেজ',
  allNotes: 'সব নোট',
  pinned: 'পিন করা',
  archive: 'আর্কাইভ',
  trash: 'ট্র্যাশ',
  collections: 'কালেকশন',
  lockNotebook: 'নোটবুক লক করুন',
  settingsPrefs: 'সেটিংস ও পছন্দ',
  savingLocally: 'এই ডিভাইসে সেভ হচ্ছে',
  myNotebook: 'আমার নোটবুক',
  privateNotebook: 'ব্যক্তিগত নোটবুক',
  openMenu: 'মেনু খুলুন',
  closeMenu: 'মেনু বন্ধ করুন',

  notebookLabel: 'নোটবুক / ০১',
  madeForIdeas: 'চিন্তা গুছিয়ে রাখার জায়গা',
  eyebrow: 'শান্তভাবে লেখার একটি পরিসর',
  searchPlaceholder: 'নোট খুঁজুন...',
  searchAria: 'নোট খুঁজুন',
  clearSearch: 'পরিষ্কার করুন',
  notesCount: (count) => `${count}টি নোট`,
  recentlyTouched: 'সাম্প্রতিক',
  emptyListTitle: 'এখানে এখনো কিছু নেই।',
  emptyListBody: 'নতুন নোট লিখুন অথবা সার্চ পরিবর্তন করুন।',
  untitledNote: 'শিরোনামহীন নোট',
  emptyPage: 'খালি পৃষ্ঠা',
  endOfPage: 'পৃষ্ঠার শেষ',

  backToList: 'নোট তালিকা',
  homeHeroTitleTop: 'নিজের মতো করে',
  homeHeroTitleItalic: 'লিখে রাখুন।',
  homeHeroDesc:
    'একটি নোট বেছে নিন অথবা নতুন পৃষ্ঠা শুরু করুন। আপনার সব লেখা নিরাপদে এই ডিভাইসেই সংরক্ষিত থাকে।',
  writeNewNote: 'নতুন নোট লিখুন',
  noteSummary: 'নোটের হিসাব',
  emptyTrashCount: (count) => `ট্র্যাশ খালি করুন (${count})`,
  recentAndPinned: 'সাম্প্রতিক ও পিন করা নোট',
  itemsCount: (count) => `${count}টি`,
  noNotesYet: 'এখনো কোনো নোট নেই। নতুন নোট লিখে শুরু করুন।',
  prefsAndBackup: 'পছন্দ ও ব্যাকআপ',
  changeTheme: 'থিম পরিবর্তন',
  fontSizeLabel: 'লেখার আকার',
  fontSizes: [
    ['13', 'ছোট'],
    ['15', 'মাঝারি'],
    ['17', 'বড়'],
    ['19', 'অতিরিক্ত বড়'],
    ['21', 'বিশাল'],
  ],
  downloadBackup: 'ব্যাকআপ ডাউনলোড',
  downloadPdf: 'PDF ডাউনলোড',
  homeWord: 'হোম',
  saveNow: 'সেভ করুন',
  saved: 'সেভ',
  copy: 'কপি',
  share: 'শেয়ার',
  pinTitle: 'পিন করুন',
  moreOptions: 'আরও অপশন',
  duplicate: 'নকল করুন',
  deleteForever: 'স্থায়ীভাবে মুছুন',
  inTrashNotice: 'এই নোটটি ট্র্যাশে আছে।',
  restoreNote: 'ফিরিয়ে আনুন',
  smallerText: 'লেখা ছোট করুন',
  largerText: 'লেখা বড় করুন',
  bullet: 'তালিকা',
  checklist: 'কাজ',
  divider: 'দাগ',
  timeStamp: 'সময়',
  voice: 'ভয়েস',
  stopRec: (dur) => `${dur} থামান`,
  camera: 'ক্যামেরা',
  photo: 'ছবি',
  noteSheet: 'নোট পাতা',
  noteNum: (n) => `নং ${n}`,
  readView: 'প্রিভিউ',
  editView: 'লিখুন',
  titlePlaceholder: 'নোটের একটি নাম দিন...',
  bodyPlaceholder: 'যেকোনো জায়গা থেকে শুরু করুন...',
  detectedLinks: 'নোটের লিংকসমূহ (ক্লিক করলে খুলবে)',
  detectedCode: 'কোড হাইলাইট প্রিভিউ',
  copyCode: 'কোড কপি',
  codeCopied: 'কোড কপি হয়েছে',
  attachmentsTitle: 'সংযুক্ত ফাইল ও মিডিয়া',
  voiceMemoLabel: (idx) => `ভয়েস নোট #${idx}`,
  downloadLabel: 'ডাউনলোড',
  deleteLabel: 'মুছুন',
  wordsCount: (count) => `${count} শব্দ`,
  updatedAt: 'আপডেট',
  archiveBtn: 'আর্কাইভ',
  trashBtn: 'ট্র্যাশে পাঠান',
  closeBtn: 'বন্ধ করুন',
  deleteNoteAria: (title) => `${title} ডিলিট করুন`,

  settingsTitle: 'সেটিংস ও পছন্দ',
  settingsSubtitle: 'KAGOZ নোটবুক নিয়ন্ত্রণ পাতা',
  goBack: 'ফিরে যান',
  tabAppearance: 'চেহারা',
  tabWriting: 'লেখা ও তালিকা',
  tabSecurity: 'সিকিউরিটি',
  tabBackup: 'ব্যাকআপ',
  appearanceHeading: 'ভাষা, চেহারা ও থিম',
  languageLabel: 'অ্যাপের ভাষা (Language)',
  languageDesc: 'বাংলা বা ইংরেজি বেছে নিন',
  themeLabel: 'থিম',
  themeDesc: 'অ্যাপের রঙের ধরন',
  editorFontSize: 'লেখার আকার',
  editorFontDesc: 'এডিটরের ফন্ট সাইজ',
  compactList: 'কমপ্যাক্ট নোট লিস্ট',
  showWordCount: 'শব্দ সংখ্যা দেখান',
  defaultNoteColor: 'নোটের রং',
  writingHeading: 'লেখার নিয়ম',
  defaultCollection: 'ডিফল্ট কালেকশন',
  defaultTitleLabel: 'নতুন নোটের নাম',
  defaultTitleHint: 'খালি রাখলে শিরোনামহীন থাকবে',
  defaultTitlePlaceholder: 'যেমন: Quick note',
  sortLabel: 'নোট সাজানোর নিয়ম',
  sortRecent: 'সর্বশেষ আগে',
  sortOldest: 'পুরোনো আগে',
  sortAz: 'নাম অনুযায়ী (A–Z)',
  lineSpacing: 'লেখার লাইন স্পেসিং',
  spacingTight: 'কম',
  spacingNormal: 'স্বাভাবিক',
  spacingWide: 'বেশি',
  workflowHeading: 'কাজের সুবিধা',
  showPreview: 'নোট লিস্টে প্রিভিউ দেখান',
  showDates: 'তারিখ ও সময় দেখান',
  autosaveNotes: 'নোটে পরিবর্তনের পর স্বয়ংক্রিয় সেভ',
  securityHeading: 'অ্যাপ লক ও সিকিউরিটি',
  pinLockTitle: 'পিন লক সুরক্ষা',
  pinLockOnDesc: 'নোটবুক চালু হলেই পিন চাইবে।',
  pinLockOffDesc: 'অ্যাপ খুলতে পিন লক চালু করুন।',
  lockOnBadge: 'চালু আছে',
  lockOffBadge: 'বন্ধ আছে',
  newPinLabel: 'নতুন পিন (৪–৬ সংখ্যা)',
  confirmPinLabel: 'পিন নিশ্চিত করুন',
  pinPlaceholderExample: 'যেমন: 1234',
  pinConfirmPlaceholder: 'আবার লিখুন',
  enableLockBtn: 'অ্যাপ লক চালু করুন',
  lockNowBtn: 'এখনই লক করুন',
  changePinBtn: 'পিন পরিবর্তন',
  disableLockBtn: 'লক বন্ধ করুন',
  currentPinLabel: 'বর্তমান পিন',
  currentPinPlaceholder: 'বর্তমান পিন',
  newPinPlaceholder: 'নতুন পিন',
  saveNewPinBtn: 'নতুন পিন সেভ করুন',
  disablePinPrompt: 'লক বন্ধ করতে বর্তমান পিন দিন',
  disableLockSubmitBtn: 'অ্যাপ লক বন্ধ করুন',
  wherePinSaved: 'পিন কোথায় সেভ থাকে?',
  wherePinSavedDesc: 'পিনটি হ্যাশ করে শুধু আপনার এই ডিভাইসেই রাখা হয়।',
  pinErrLength: '৪ থেকে ৬ সংখ্যার একটি পিন দিন।',
  pinErrMatch: 'দুটি পিন একই হতে হবে।',
  pinErrCurrent: 'বর্তমান পিন লিখুন।',
  pinErrWrong: 'বর্তমান পিন সঠিক নয়।',
  pinErrNewLength: 'নতুন পিন ৪ থেকে ৬ সংখ্যার হতে হবে।',
  pinErrNewMatch: 'নতুন পিন দুটি মেলেনি।',
  pinErrDisable: 'লক বন্ধ করতে বর্তমান পিন দিন।',
  backupHeading: 'গোপনীয়তা ও ব্যাকআপ',
  whereDataLives: 'ডেটা কোথায় থাকে?',
  whereDataLivesDesc: 'এই নোটবুকটি শুধু আপনার ডিভাইসের স্টোরেজে সেভ হয়।',
  exportJson: 'ব্যাকআপ ডাউনলোড (JSON)',
  restoreBackup: 'ব্যাকআপ রিস্টোর',
  exportTxt: 'TXT হিসেবে ডাউনলোড',
  exportPdf: 'PDF ডাউনলোড',
  emptyTrash: 'ট্র্যাশ খালি করুন',
  resetAllData: 'সব ডেটা রিসেট',
  aboutHeading: 'সম্পর্কে ও আপডেট',
  checkUpdate: 'আপডেট চেক করুন',
  checkingUpdate: 'চেক হচ্ছে...',

  cameraTitle: 'ক্যামেরা',
  cameraUnsupported: 'এই ব্রাউজারে সরাসরি ক্যামেরা চালু করা যাচ্ছে না।',
  cameraPermError: 'ক্যামেরার পারমিশন পাওয়া যায়নি। নিচ থেকে ছবি বেছে নিতে পারেন।',
  pickFromPhone: 'ফোন থেকে ছবি বেছে নিন',
  rotateCamera: 'ক্যামেরা ঘোরান',
  takePhoto: 'ছবি তুলুন',
  shareTitle: 'নোট শেয়ার করুন',
  noBodyText: 'কোনো লেখা নেই।',
  copyTextBtn: 'টেক্সট কপি করুন',
  sharePdfBtn: 'PDF শেয়ার / সেভ',
  shareTxtBtn: 'TXT ফাইল',
  shareWhatsapp: 'WhatsApp-এ পাঠান',
  shareEmail: 'ইমেইলে পাঠান',
  lockBadge: 'KAGOZ SECURITY',
  lockHeadline: 'নোটবুক লক করা আছে',
  lockSubtitle: 'আপনার সংরক্ষিত নোট দেখতে ৪ থেকে ৬ সংখ্যার পিন দিন।',
  pinInputPlaceholder: 'পিন লিখুন',
  keypadClear: 'মুছুন',
  unlockChecking: 'যাচাই হচ্ছে...',
  unlockBtn: 'আনলক করুন',
  wrongPin: 'পিন মেলেনি। আবার চেষ্টা করুন।',
  minPinError: 'কমপক্ষে ৪ সংখ্যার পিন দিন।',
  updateKicker: 'নতুন সংস্করণ প্রস্তুত',
  updateNewLabel: 'নতুন',
  updateCurrentLabel: 'বর্তমান',
  updateSizeLabel: 'APK সাইজ',
  updateWhatsNew: 'এই আপডেটে যা থাকছে',
  updateSafeNote:
    'ক্লাউড ও অটো ব্যাকআপের কারণে আপনার সব নোট ও সেটিংস সবসময় নিরাপদ থাকবে।',
  updateLater: 'পরে করব',
  updateDetails: 'বিস্তারিত',
  updateBackShort: 'সংক্ষিপ্ত দেখুন',
  updateDetailsTitle: 'আপডেটের সম্পূর্ণ বিবরণ',
  updateApkSizeLabel: 'ডাউনলোড (APK)',
  updateReleaseDateLabel: 'প্রকাশের তারিখ',
  updateSizeNote:
    'এই সংস্করণে স্থায়ী সাইনিং কী যুক্ত করা হয়েছে, তাই পরবর্তী সব আপডেট সরাসরি অ্যাপের ভেতর থেকেই কোনো প্যাকেজ সংঘাত ছাড়াই আপডেট হবে।',
  updateChangelogFull: 'নতুন সংস্করণের সম্পূর্ণ পরিবর্তনসমূহ',
  updateNowNative: 'এখনই আপডেট করুন',
  updateNowWeb: 'APK ডাউনলোড করুন',
  cloudBackupHeading: 'অটো ক্লাউড ও ডিভাইস ব্যাকআপ',
  cloudBackupOnDesc:
    'আপনার সব নোট ও সেটিংস স্বয়ংক্রিয়ভাবে ক্লাউডে সেভ হচ্ছে—অ্যাপ মুছে আবার ইনস্টল করলেও সব ফিরে পাবেন।',
  cloudBackupOffDesc:
    'Google দিয়ে একবার যুক্ত হলে অ্যাপ আনইনস্টল করে পুনরায় ইনস্টল করলেও সব নোট অটো ফিরে আসবে।',
  cloudConnectBtn: 'Google দিয়ে অটো ব্যাকআপ চালু করুন',
  cloudConnecting: 'যুক্ত হচ্ছে...',
  cloudSyncNow: 'এখনই সিঙ্ক করুন',
  cloudSyncing: 'সিঙ্ক হচ্ছে...',
  cloudDisconnect: 'লগ আউট',
  cloudConnectedBadge: 'চালু',
  cloudLastSynced: (time) => `সর্বশেষ সিঙ্ক: ${time}`,
  deviceAutoBackupLabel: 'ফোন অটো ব্যাকআপ',
  deviceAutoBackupDesc:
    'Android ফোনে ব্যাকআপ স্ন্যাপশট স্বয়ংক্রিয়ভাবে সংরক্ষণ করার চেষ্টা করে।',

  toastPinned: 'পিন করা হয়েছে',
  toastUnpinned: 'পিন সরানো হয়েছে',
  toastArchiveUpdated: 'আর্কাইভ আপডেট হয়েছে',
  toastMovedToTrash: 'ট্র্যাশে পাঠানো হয়েছে',
  toastRestored: 'নোট ফিরিয়ে আনা হয়েছে',
  toastDuplicated: 'নোট কপি হয়েছে',
  toastNothingToCopy: 'কপি করার মতো লেখা নেই',
  toastCopied: 'নোট কপি হয়েছে',
  toastCopyFailed: 'কপি করা যায়নি',
  toastDeletedForever: 'স্থায়ীভাবে মুছে ফেলা হয়েছে',
  toastSettingsSaved: 'পছন্দ সেভ হয়েছে',
  toastBackupSavedNative: 'Documents/KAGOZ ফোল্ডারে ব্যাকআপ সেভ হয়েছে',
  toastBackupDownloaded: 'ব্যাকআপ ডাউনলোড হয়েছে',
  toastBackupFailed: 'ব্যাকআপ তৈরি করা যায়নি',
  toastNoNotesToExport: 'ডাউনলোড করার মতো কোনো নোট নেই',
  toastFileSavedNative: 'Documents/KAGOZ ফোল্ডারে সেভ হয়েছে',
  toastTxtDownloaded: 'TXT ফাইল ডাউনলোড হয়েছে',
  toastTxtFailed: 'TXT তৈরি করা যায়নি',
  toastNoNotesForPdf: 'PDF করার মতো কোনো নোট নেই',
  toastPdfSavedNative: 'Documents/KAGOZ ফোল্ডারে PDF সেভ হয়েছে',
  toastPdfDownloaded: 'PDF ডাউনলোড হয়েছে',
  toastPdfFailed: 'PDF তৈরি করা যায়নি',
  toastAttachmentSavedNative: 'Documents/KAGOZ ফোল্ডারে ফাইল সেভ হয়েছে',
  toastAttachmentDownloaded: 'ফাইল ডাউনলোড হয়েছে',
  toastAttachmentFailed: 'ফাইল ডাউনলোড করা যায়নি',
  toastNothingToShare: 'শেয়ার করার মতো লেখা নেই',
  toastLockEnabled: 'অ্যাপ লক চালু হয়েছে',
  toastPinUpdated: 'নতুন পিন সেভ হয়েছে',
  toastLockDisabled: 'অ্যাপ লক বন্ধ করা হয়েছে',
  toastTrashAlreadyEmpty: 'ট্র্যাশ আগে থেকেই খালি',
  toastTrashCleared: 'ট্র্যাশ খালি হয়েছে',
  toastResetDone: 'ডিফল্ট সেটিংসে ফিরেছে',
  toastBackupRestored: 'ব্যাকআপ রিস্টোর হয়েছে',
  toastPhotoSaved: 'ছবি নোটে সেভ হয়েছে',
  toastPhotoFailed: 'ছবি সেভ করা যায়নি',
  toastCameraFailed: 'ক্যামেরা চালু করা যায়নি। পারমিশন দিন।',
  toastVoiceUnsupported: 'এই ডিভাইসে ভয়েস রেকর্ডিং সাপোর্ট করে না',
  toastVoiceSaved: 'ভয়েস নোট সেভ হয়েছে',
  toastVoiceFailed: 'ভয়েস সেভ করা যায়নি',
  toastMicDenied: 'মাইক্রোফোন পারমিশন পাওয়া যায়নি',
  toastAttachmentRemoved: 'সংযুক্তি মুছে ফেলা হয়েছে',
  toastAlreadyLatest: 'আপনি সর্বশেষ ভার্সন ব্যবহার করছেন',
  toastUpdateCheckFailed: 'আপডেট চেক করা যায়নি',
  toastCloudRestored: (count) => `ক্লাউড অটো ব্যাকআপ থেকে ${count}টি নোট ফিরে এসেছে`,
  toastCloudSynced: 'ক্লাউডে অটো ব্যাকআপ সম্পন্ন হয়েছে',
  toastCloudSignInFailed: 'Google সাইন-ইন সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।',
  toastCloudDisconnected: 'ক্লাউড অ্যাকাউন্ট বিচ্ছিন্ন করা হয়েছে',
  toastDeviceRestored: (count) => `অটো ব্যাকআপ থেকে ${count}টি নোট রিস্টোর হয়েছে`,

  confirmDeleteTitle: 'স্থায়ীভাবে মুছে ফেলবেন?',
  confirmDeleteMsg: 'এই নোট স্থায়ীভাবে মুছে ফেলবেন? মুছলে আর ফেরত পাওয়া যাবে না।',
  confirmDeleteBtn: 'স্থায়ীভাবে মুছুন',
  confirmRestoreTitle: 'ব্যাকআপ রিস্টোর',
  confirmRestoreMsg:
    'বর্তমান নোটের সঙ্গে ব্যাকআপের নোট যোগ করবেন? অথবা ব্যাকআপ দিয়ে সব প্রতিস্থাপন করতে পারেন।',
  confirmRestoreAdd: 'যোগ করুন',
  confirmRestoreReplace: 'প্রতিস্থাপন করুন',
  confirmInvalidTitle: 'ত্রুটি',
  confirmInvalidMsg: 'এই ব্যাকআপ ফাইলটি সঠিক নয়।',
  confirmOk: 'ঠিক আছে',
  confirmCancel: 'বাতিল',
  confirmEmptyTrashTitle: 'ট্র্যাশ খালি করবেন?',
  confirmEmptyTrashMsg: (count) => `ট্র্যাশের ${count}টি নোট স্থায়ীভাবে মুছবেন?`,
  confirmEmptyTrashBtn: 'খালি করুন',
  confirmResetTitle: 'সব ডেটা রিসেট',
  confirmResetMsg:
    'সব নোট ও সেটিংস মুছে ডিফল্ট অবস্থায় ফিরিয়ে আনবেন? আগে ব্যাকআপ নিন।',
  confirmResetBtn: 'রিসেট করুন',
};

const EN: KagozStrings = {
  tagline: 'THOUGHTS, KEPT WELL.',
  newNote: 'New note',
  yourSpace: 'YOUR SPACE',
  homePage: 'Home',
  allNotes: 'All notes',
  pinned: 'Pinned',
  archive: 'Archive',
  trash: 'Trash',
  collections: 'COLLECTIONS',
  lockNotebook: 'Lock notebook',
  settingsPrefs: 'Settings & preferences',
  savingLocally: 'Saved on this device',
  myNotebook: 'My Notebook',
  privateNotebook: 'Private notebook',
  openMenu: 'Open menu',
  closeMenu: 'Close menu',

  notebookLabel: 'NOTEBOOK / 01',
  madeForIdeas: 'MADE FOR YOUR IDEAS',
  eyebrow: 'A LITTLE SPACE TO THINK',
  searchPlaceholder: 'Search notes...',
  searchAria: 'Search notes',
  clearSearch: 'Clear search',
  notesCount: (count) => `${count} ${count === 1 ? 'NOTE' : 'NOTES'}`,
  recentlyTouched: 'RECENTLY TOUCHED',
  emptyListTitle: 'Nothing here yet.',
  emptyListBody: 'Write a new note or try another search.',
  untitledNote: 'Untitled note',
  emptyPage: 'Empty page',
  endOfPage: 'END OF THE PAGE',

  backToList: 'Notes list',
  homeHeroTitleTop: 'Keep your notes',
  homeHeroTitleItalic: 'in your own way.',
  homeHeroDesc:
    'Pick a note or start a fresh page. Everything stays safely stored right here on your device.',
  writeNewNote: 'Write a new note',
  noteSummary: 'Overview',
  emptyTrashCount: (count) => `Empty trash (${count})`,
  recentAndPinned: 'Recent & pinned notes',
  itemsCount: (count) => `${count}`,
  noNotesYet: 'No notes yet. Start by writing a new one.',
  prefsAndBackup: 'Preferences & backup',
  changeTheme: 'Theme',
  fontSizeLabel: 'Font size',
  fontSizes: [
    ['13', 'Small'],
    ['15', 'Medium'],
    ['17', 'Large'],
    ['19', 'Extra large'],
    ['21', 'Huge'],
  ],
  downloadBackup: 'Download backup',
  downloadPdf: 'Download PDF',
  homeWord: 'Home',
  saveNow: 'Save',
  saved: 'Saved',
  copy: 'Copy',
  share: 'Share',
  pinTitle: 'Pin note',
  moreOptions: 'More options',
  duplicate: 'Duplicate',
  deleteForever: 'Delete forever',
  inTrashNotice: 'This note is in Trash.',
  restoreNote: 'Restore',
  smallerText: 'Decrease font size',
  largerText: 'Increase font size',
  bullet: 'Bullet',
  checklist: 'Task',
  divider: 'Divider',
  timeStamp: 'Time',
  voice: 'Voice',
  stopRec: (dur) => `${dur} Stop`,
  camera: 'Camera',
  photo: 'Photo',
  noteSheet: 'NOTE SHEET',
  noteNum: (n) => `NO. ${n}`,
  readView: 'Preview',
  editView: 'Edit',
  titlePlaceholder: 'Give this note a title...',
  bodyPlaceholder: 'Start writing anywhere...',
  detectedLinks: 'Links in this note (tap to open)',
  detectedCode: 'Code highlight preview',
  copyCode: 'Copy code',
  codeCopied: 'Code copied',
  attachmentsTitle: 'Media & Attachments',
  voiceMemoLabel: (idx) => `Voice note #${idx}`,
  downloadLabel: 'Download',
  deleteLabel: 'Delete',
  wordsCount: (count) => `${count} ${count === 1 ? 'word' : 'words'}`,
  updatedAt: 'Updated',
  archiveBtn: 'Archive',
  trashBtn: 'Move to Trash',
  closeBtn: 'Close',
  deleteNoteAria: (title) => `Delete ${title}`,

  settingsTitle: 'Settings & Preferences',
  settingsSubtitle: 'KAGOZ Notebook Control Panel',
  goBack: 'Back',
  tabAppearance: 'Appearance',
  tabWriting: 'Writing & List',
  tabSecurity: 'Security',
  tabBackup: 'Backup',
  appearanceHeading: 'Language, Appearance & Theme',
  languageLabel: 'App Language',
  languageDesc: 'Switch between Bengali and English',
  themeLabel: 'Theme',
  themeDesc: 'Paper surface palette',
  editorFontSize: 'Font size',
  editorFontDesc: 'Editor text size',
  compactList: 'Compact note list',
  showWordCount: 'Show word count',
  defaultNoteColor: 'Default note color',
  writingHeading: 'Writing defaults',
  defaultCollection: 'Default collection',
  defaultTitleLabel: 'Default note title',
  defaultTitleHint: 'Leave blank for untitled notes',
  defaultTitlePlaceholder: 'e.g. Quick note',
  sortLabel: 'Sort order',
  sortRecent: 'Most recent first',
  sortOldest: 'Oldest first',
  sortAz: 'Title (A–Z)',
  lineSpacing: 'Line spacing',
  spacingTight: 'Compact',
  spacingNormal: 'Normal',
  spacingWide: 'Relaxed',
  workflowHeading: 'Workflow',
  showPreview: 'Show preview in note list',
  showDates: 'Show dates & timestamps',
  autosaveNotes: 'Auto-save changes while typing',
  securityHeading: 'App Lock & Security',
  pinLockTitle: 'PIN Lock Protection',
  pinLockOnDesc: 'App requires PIN when opened.',
  pinLockOffDesc: 'Enable a PIN code to lock your notebook.',
  lockOnBadge: 'Enabled',
  lockOffBadge: 'Off',
  newPinLabel: 'New PIN (4–6 digits)',
  confirmPinLabel: 'Confirm PIN',
  pinPlaceholderExample: 'e.g. 1234',
  pinConfirmPlaceholder: 'Re-enter PIN',
  enableLockBtn: 'Enable App Lock',
  lockNowBtn: 'Lock now',
  changePinBtn: 'Change PIN',
  disableLockBtn: 'Turn off lock',
  currentPinLabel: 'Current PIN',
  currentPinPlaceholder: 'Current PIN',
  newPinPlaceholder: 'New PIN',
  saveNewPinBtn: 'Save new PIN',
  disablePinPrompt: 'Enter current PIN to disable lock',
  disableLockSubmitBtn: 'Turn off App Lock',
  wherePinSaved: 'Where is the PIN saved?',
  wherePinSavedDesc: 'Your PIN is hashed and stored only on this device.',
  pinErrLength: 'Enter a 4 to 6 digit PIN.',
  pinErrMatch: 'Both PIN entries must match.',
  pinErrCurrent: 'Enter your current PIN.',
  pinErrWrong: 'Incorrect current PIN.',
  pinErrNewLength: 'New PIN must be 4 to 6 digits.',
  pinErrNewMatch: 'New PIN confirmation does not match.',
  pinErrDisable: 'Enter your current PIN to turn off lock.',
  backupHeading: 'Privacy & Backup',
  whereDataLives: 'Where is data stored?',
  whereDataLivesDesc: 'Notes and media stay locally inside your device storage.',
  exportJson: 'Download Backup (JSON)',
  restoreBackup: 'Restore Backup',
  exportTxt: 'Download as TXT',
  exportPdf: 'Download PDF',
  emptyTrash: 'Empty Trash',
  resetAllData: 'Reset all data',
  aboutHeading: 'About & Updates',
  checkUpdate: 'Check for updates',
  checkingUpdate: 'Checking...',

  cameraTitle: 'Camera',
  cameraUnsupported: 'Camera stream is not supported in this browser.',
  cameraPermError: 'Camera permission denied. You can choose an image file instead.',
  pickFromPhone: 'Choose photo from device',
  rotateCamera: 'Switch camera',
  takePhoto: 'Capture photo',
  shareTitle: 'Share Note',
  noBodyText: 'No body text.',
  copyTextBtn: 'Copy text',
  sharePdfBtn: 'Share / Save PDF',
  shareTxtBtn: 'TXT file',
  shareWhatsapp: 'Send on WhatsApp',
  shareEmail: 'Send via Email',
  lockBadge: 'KAGOZ SECURITY',
  lockHeadline: 'Notebook is locked',
  lockSubtitle: 'Enter your 4 to 6 digit PIN to open your notes.',
  pinInputPlaceholder: 'Enter PIN',
  keypadClear: 'Clear',
  unlockChecking: 'Checking...',
  unlockBtn: 'Unlock',
  wrongPin: 'Wrong PIN. Please try again.',
  minPinError: 'Enter at least 4 digits.',
  updateKicker: 'New Version Available',
  updateNewLabel: 'New',
  updateCurrentLabel: 'Current',
  updateSizeLabel: 'APK Size',
  updateWhatsNew: "What's new in this update",
  updateSafeNote:
    'With auto-backup enabled, your saved notes stay protected across updates and app reinstalls.',
  updateLater: 'Later',
  updateDetails: 'Details',
  updateBackShort: 'Summary',
  updateDetailsTitle: 'Complete Update Details',
  updateApkSizeLabel: 'Download (APK)',
  updateReleaseDateLabel: 'Released',
  updateSizeNote:
    'Downloaded APK packages are compressed; Android shows the unpacked app size after installation.',
  updateChangelogFull: 'Full changelog for this release',
  updateNowNative: 'Update now',
  updateNowWeb: 'Download APK',
  cloudBackupHeading: 'Auto Cloud & Device Backup',
  cloudBackupOnDesc:
    'Your notes and settings auto-sync to your cloud account and restore automatically after reinstall.',
  cloudBackupOffDesc:
    'Connect with Google once so all your notes automatically restore even if you delete and reinstall the app.',
  cloudConnectBtn: 'Enable Auto Cloud Backup with Google',
  cloudConnecting: 'Connecting...',
  cloudSyncNow: 'Sync now',
  cloudSyncing: 'Syncing...',
  cloudDisconnect: 'Sign out',
  cloudConnectedBadge: 'Active',
  cloudLastSynced: (time) => `Last synced: ${time}`,
  deviceAutoBackupLabel: 'On-Device Auto Snapshot',
  deviceAutoBackupDesc:
    'Keeps a local automatic snapshot in device storage on supported Android versions.',

  toastPinned: 'Note pinned',
  toastUnpinned: 'Note unpinned',
  toastArchiveUpdated: 'Archive updated',
  toastMovedToTrash: 'Moved to Trash',
  toastRestored: 'Note restored',
  toastDuplicated: 'Note duplicated',
  toastNothingToCopy: 'Nothing to copy',
  toastCopied: 'Copied to clipboard',
  toastCopyFailed: 'Could not copy',
  toastDeletedForever: 'Deleted permanently',
  toastSettingsSaved: 'Preferences saved',
  toastBackupSavedNative: 'Backup saved to Documents/KAGOZ',
  toastBackupDownloaded: 'Backup downloaded',
  toastBackupFailed: 'Could not export backup',
  toastNoNotesToExport: 'No notes to export',
  toastFileSavedNative: 'Saved to Documents/KAGOZ',
  toastTxtDownloaded: 'TXT file downloaded',
  toastTxtFailed: 'Could not export TXT',
  toastNoNotesForPdf: 'No notes to export as PDF',
  toastPdfSavedNative: 'PDF saved to Documents/KAGOZ',
  toastPdfDownloaded: 'PDF downloaded',
  toastPdfFailed: 'Could not generate PDF',
  toastAttachmentSavedNative: 'File saved to Documents/KAGOZ',
  toastAttachmentDownloaded: 'File downloaded',
  toastAttachmentFailed: 'Could not download file',
  toastNothingToShare: 'Nothing to share',
  toastLockEnabled: 'App Lock enabled',
  toastPinUpdated: 'PIN updated',
  toastLockDisabled: 'App Lock turned off',
  toastTrashAlreadyEmpty: 'Trash is already empty',
  toastTrashCleared: 'Trash emptied',
  toastResetDone: 'Restored default settings',
  toastBackupRestored: 'Backup restored',
  toastPhotoSaved: 'Photo saved to note',
  toastPhotoFailed: 'Could not save photo',
  toastCameraFailed: 'Camera could not start. Please allow camera permission.',
  toastVoiceUnsupported: 'Voice recording is not supported on this device',
  toastVoiceSaved: 'Voice note saved',
  toastVoiceFailed: 'Could not save voice note',
  toastMicDenied: 'Microphone permission denied',
  toastAttachmentRemoved: 'Attachment removed',
  toastAlreadyLatest: 'You are on the latest version',
  toastUpdateCheckFailed: 'Could not check for updates',
  toastCloudRestored: (count) => `Restored ${count} notes from cloud auto-backup`,
  toastCloudSynced: 'Cloud auto-backup synced',
  toastCloudSignInFailed: 'Google sign-in could not be completed',
  toastCloudDisconnected: 'Signed out of cloud backup',
  toastDeviceRestored: (count) => `Restored ${count} notes from device auto-backup`,

  confirmDeleteTitle: 'Delete forever?',
  confirmDeleteMsg: 'This note will be permanently deleted and cannot be recovered.',
  confirmDeleteBtn: 'Delete forever',
  confirmRestoreTitle: 'Restore backup',
  confirmRestoreMsg:
    'Merge backup notes with your current notes, or replace everything with the backup?',
  confirmRestoreAdd: 'Merge',
  confirmRestoreReplace: 'Replace all',
  confirmInvalidTitle: 'Invalid file',
  confirmInvalidMsg: 'This backup file is not valid.',
  confirmOk: 'OK',
  confirmCancel: 'Cancel',
  confirmEmptyTrashTitle: 'Empty Trash?',
  confirmEmptyTrashMsg: (count) => `Permanently delete ${count} trashed notes?`,
  confirmEmptyTrashBtn: 'Empty Trash',
  confirmResetTitle: 'Reset all data',
  confirmResetMsg:
    'Erase all notes and settings back to defaults? Export a backup first.',
  confirmResetBtn: 'Reset all',
};

export function getStrings(language: AppLanguage): KagozStrings {
  return language === 'en' ? EN : BN;
}

export function getFilterLabel(
  filter: FilterValue,
  language: AppLanguage
): string {
  const t = getStrings(language);
  if (filter === 'All notes') return t.allNotes;
  if (filter === 'Pinned') return t.pinned;
  if (filter === 'Archive') return t.archive;
  if (filter === 'Trash') return t.trash;
  return filter;
}
