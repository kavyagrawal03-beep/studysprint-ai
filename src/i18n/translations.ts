import { NavSection } from '../types/studysprint';
import { useStudy } from '../context/StudyContext';

export type AppLanguage = 'English' | 'Hindi' | 'Hinglish';

export interface TranslationBundle {
  brandTagline: string;
  studyToolsLabel: string;
  languageLabel: string;
  themeLabel: string;
  themes: {
    dark: string;
    amoled: string;
    light: string;
  };
  welcome: {
    headline: string;
    subheadline: string;
    tagline: string;
    guestCta: string;
    googleCta: string;
    connectingGoogle: string;
    privacyPrefix: string;
    privacyBody: string;
    noLogin: string;
    classesBadge: string;
    cards: {
      tutorTitle: string;
      tutorDesc: string;
      plannerTitle: string;
      plannerDesc: string;
      analyticsTitle: string;
      analyticsDesc: string;
      notesTitle: string;
      notesDesc: string;
    };
  };
  header: {
    searchPlaceholder: string;
    logStudy: string;
    fullscreenEnter: string;
    fullscreenExit: string;
    notificationsTitle: string;
    restoreAll: string;
    allCleared: string;
    openNotificationsCentre: string;
    studentProfile: string;
    settingsBackup: string;
    signOut: string;
    signInGoogle: string;
    guestMode: string;
    greetings: {
      morning: string;
      afternoon: string;
      evening: string;
    };
    signOutModalTitle: string;
    signOutModalBody: string;
  };
  nav: Record<NavSection, string>;
  common: {
    save: string;
    cancel: string;
    edit: string;
    delete: string;
    add: string;
    search: string;
    filter: string;
    all: string;
    today: string;
    thisWeek: string;
    thisMonth: string;
    loading: string;
    exportCsv: string;
    backupJson: string;
    printPdf: string;
    clear: string;
    reset: string;
    apply: string;
    close: string;
    classLabel: string;
    minutesShort: string;
    hoursShort: string;
    sessions: string;
    confidence: string;
    aiReady: string;
    aiDisabled: string;
    noDataYet: string;
  };
  dashboard: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    handwrittenQuote: string;
    focusPriority: string;
    favouriteSubject: string;
    boardLabel: string;
    sessionLabel: string;
    editProfile: string;
    dailyQuizCta: string;
    openAssistantCta: string;
    todayStudy: string;
    weeklyGoal: string;
    studyStreak: string;
    weakestSubject: string;
    upcomingExams: string;
    todaysSchedule: string;
    recentSessions: string;
    aiRecommendations: string;
    recentAchievements: string;
    subjectDistribution: string;
    quickActions: string;
    noSessionsYet: string;
    noScheduleToday: string;
    noUpcomingExams: string;
    xpLevelLabel: string;
    goalCompleted: string;
  };
  notes: {
    title: string;
    handwrittenTitle: string;
    handwrittenQuote: string;
    newNote: string;
    searchPlaceholder: string;
    allSubjects: string;
    starred: string;
    allNotes: string;
    aiCompanion: string;
    explainSelection: string;
    summarize: string;
    simplify: string;
    revisionSheet: string;
    keyConcepts: string;
    flashcards: string;
    practiceQs: string;
    appendToPage: string;
    drawShapes: string;
    drawingActive: string;
    clearSketch: string;
    pageLayout: string;
    addPageBreak: string;
    removePage: string;
    emptyHint: string;
    pin: string;
    pinned: string;
    exportHtml: string;
    layouts: {
      standard: string;
      lined: string;
      grid: string;
      dotted: string;
      cornell: string;
    };
  };
  assistant: {
    title: string;
    subtitle: string;
    newChat: string;
    conversations: string;
    depthLabel: string;
    depths: {
      foundational: string;
      standard: string;
      advanced: string;
    };
    subjectFocus: string;
    welcomeTitle: string;
    welcomeHandwritten: string;
    welcomeDesc: string;
    inputPlaceholder: string;
    send: string;
    regenerate: string;
    thinking: string;
    starters: string[];
  };
  analytics: {
    overviewTab: string;
    marksheetTab: string;
    achievementsTab: string;
    xpSystemTitle: string;
    levelLabel: string;
    xpLabel: string;
    trend30Day: string;
    subjectDistribution: string;
    growthReport: string;
    studyBalance: string;
    aiAnalyserTitle: string;
    runAiAnalysis: string;
    refreshAiAnalysis: string;
    badgesTitle: string;
    unlockedLabel: string;
    lockedLabel: string;
  };
  settings: {
    appearanceTitle: string;
    appearanceSubtitle: string;
    languageSectionTitle: string;
    languageSectionDesc: string;
    aiControlsTitle: string;
    aiControlsSubtitle: string;
    academicDefaultsTitle: string;
    marksheetConfigTitle: string;
    notificationsTitle: string;
    backupTitle: string;
    resetTitle: string;
  };
  pages: {
    profileSubtitle: string;
    historySubtitle: string;
    calendarSubtitle: string;
    timetableSubtitle: string;
    testCenterSubtitle: string;
    dailyQuizSubtitle: string;
    marksheetsSubtitle: string;
    mistakeNotebookSubtitle: string;
    dsaLabSubtitle: string;
    learningHubSubtitle: string;
    calculatorSubtitle: string;
    periodicTableSubtitle: string;
    subjectsSubtitle: string;
    homeworkSubtitle: string;
    examsSubtitle: string;
    revisionsSubtitle: string;
    focusSubtitle: string;
    worksheetsSubtitle: string;
    notificationsSubtitle: string;
    plannerSubtitle: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationBundle> = {
  English: {
    brandTagline: 'Make Every Minute Move You Forward.',
    studyToolsLabel: 'Study Tools',
    languageLabel: 'Language',
    themeLabel: 'Theme',
    themes: {
      dark: 'Aether Dark',
      amoled: 'AMOLED',
      light: 'Light',
    },
    welcome: {
      headline: 'Welcome to StudySprint.',
      subheadline: 'Your personal AI-powered learning companion for Classes 6–12.',
      tagline: 'Learn smarter. Improve every day.',
      guestCta: 'Start Personalized Setup',
      googleCta: 'Continue with Google',
      connectingGoogle: 'Connecting to Google...',
      privacyPrefix: 'Privacy first:',
      privacyBody:
        'Google sign-in is optional. Guest mode saves all study sessions, notes, plans, and quizzes directly in your browser.',
      noLogin: 'No login required to start',
      classesBadge: 'Classes 6–12',
      cards: {
        tutorTitle: 'Contextual AI Study Tutor',
        tutorDesc: 'Foundational, standard, or exam-rigor explanations tailored to your class and subjects.',
        plannerTitle: 'Adaptive Study Planner & Calendar',
        plannerDesc: 'Daily blocks, weekly goals, homework deadlines, and exam countdowns in one view.',
        analyticsTitle: 'Real Progress Analytics',
        analyticsDesc: 'Track daily hours, 7-day rolling goals, confidence ratings, and subject balance.',
        notesTitle: 'Notes, Revisions & Mock Tests',
        notesDesc: 'Rich handwritten-style headings, canvas sketches, spaced repetition, and timed tests.',
      },
    },
    header: {
      searchPlaceholder: 'Search study logs & topics...',
      logStudy: 'Log Study',
      fullscreenEnter: 'Fullscreen',
      fullscreenExit: 'Exit Fullscreen',
      notificationsTitle: 'Smart Alerts & Reminders',
      restoreAll: 'Restore all',
      allCleared: 'All active reminders are cleared.',
      openNotificationsCentre: 'Open Notifications Centre',
      studentProfile: 'Student Profile',
      settingsBackup: 'Settings & Backup',
      signOut: 'Sign Out',
      signInGoogle: 'Sign In with Google',
      guestMode: 'Guest Mode',
      greetings: {
        morning: 'Good morning',
        afternoon: 'Good afternoon',
        evening: 'Good evening',
      },
      signOutModalTitle: 'Sign out of Google account?',
      signOutModalBody:
        'Your local study sessions, notes, plans, and quizzes stay saved on this device and will not be erased.',
    },
    nav: {
      dashboard: 'Dashboard',
      assistant: 'AI Study Assistant',
      planner: 'Study Planner',
      history: 'Study History',
      subjects: 'Subjects',
      notes: 'Notes Studio',
      revisions: 'Revision Centre',
      tests: 'Test Centre',
      'daily-quiz': 'Daily Quiz',
      'test-history': 'Test History',
      marksheets: 'Marksheets',
      mistakes: 'Mistake Notebook',
      'test-analytics': 'Performance Analytics',
      homework: 'Homework',
      exams: 'Exams',
      calendar: 'Calendar',
      analytics: 'Analytics',
      achievements: 'Achievements',
      notifications: 'Notifications',
      profile: 'My Profile',
      settings: 'Settings',
      focus: 'Focus Timer',
      timetable: 'Weekly Timetable',
      learning: 'Learning & Careers',
      worksheets: 'Worksheets',
      'periodic-table': 'Periodic Table',
      calculator: 'Scientific Calc',
      dsa: 'DSA Lab',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      add: 'Add',
      search: 'Search',
      filter: 'Filter',
      all: 'All',
      today: 'Today',
      thisWeek: 'Last 7 Days',
      thisMonth: 'This Month',
      loading: 'Loading...',
      exportCsv: 'Export CSV',
      backupJson: 'Backup JSON',
      printPdf: 'Print / PDF',
      clear: 'Clear',
      reset: 'Reset',
      apply: 'Apply',
      close: 'Close',
      classLabel: 'Class',
      minutesShort: 'm',
      hoursShort: 'h',
      sessions: 'Sessions',
      confidence: 'Confidence',
      aiReady: 'AI Connected',
      aiDisabled: 'AI Offline / Disabled',
      noDataYet: 'No recorded data yet.',
    },
    dashboard: {
      heroEyebrow: 'Your Learning Journey Starts Here.',
      heroTitle: 'Welcome back',
      heroSubtitle: 'Track real study hours, refine weak concepts, and keep momentum steady.',
      handwrittenQuote: 'Little Steps, Big Dreams',
      focusPriority: 'Focus Priority',
      favouriteSubject: 'Favourite',
      boardLabel: 'Board',
      sessionLabel: 'Session',
      editProfile: 'Edit Profile',
      dailyQuizCta: 'Daily Quiz',
      openAssistantCta: 'Ask AI Tutor',
      todayStudy: "Today's Study",
      weeklyGoal: 'Weekly Goal',
      studyStreak: 'Study Streak',
      weakestSubject: 'Needs Support',
      upcomingExams: 'Upcoming Exams',
      todaysSchedule: "Today's Schedule",
      recentSessions: 'Recent Study Sessions',
      aiRecommendations: 'AI Academic Insights',
      recentAchievements: 'Milestones & XP',
      subjectDistribution: 'Subject Study Distribution',
      quickActions: 'Quick Actions',
      noSessionsYet: 'No study sessions logged yet — add your first session to unlock insights.',
      noScheduleToday: 'No scheduled blocks for today. Add slots in Planner or Timetable.',
      noUpcomingExams: 'No upcoming exam roadmaps added yet.',
      xpLevelLabel: 'Scholar Level',
      goalCompleted: 'Weekly goal reached!',
    },
    notes: {
      title: 'Notes Studio',
      handwrittenTitle: 'Personal Study Notebook',
      handwrittenQuote: 'Little Steps, Big Dreams',
      newNote: 'New Note',
      searchPlaceholder: 'Search notes, folders, chapters...',
      allSubjects: 'All Subjects',
      starred: 'Starred',
      allNotes: 'All Notes',
      aiCompanion: 'AI Notes Companion',
      explainSelection: 'Explain Selection',
      summarize: 'Summarize',
      simplify: 'Simplify Note',
      revisionSheet: 'Revision Sheet',
      keyConcepts: 'Key Concepts',
      flashcards: 'Flashcards',
      practiceQs: 'Practice Qs',
      appendToPage: 'Append to Page',
      drawShapes: 'Draw / Shapes',
      drawingActive: 'Drawing Active',
      clearSketch: 'Clear Sketch',
      pageLayout: 'Page Layout',
      addPageBreak: '+ Add Page',
      removePage: 'Remove Page',
      emptyHint: 'Start typing your structured notes or draw diagrams cleanly.',
      pin: 'Pin',
      pinned: 'Pinned',
      exportHtml: 'Export HTML',
      layouts: {
        standard: 'Blank Standard',
        lined: 'Lined Notebook',
        grid: 'Math Grid',
        dotted: 'Dotted Grid',
        cornell: 'Cornell Margin',
      },
    },
    assistant: {
      title: 'AI Study Assistant',
      subtitle: 'Contextual explanations powered by Gemini, grounded in your class, board, and real study history.',
      newChat: 'New Chat',
      conversations: 'Saved Chats',
      depthLabel: 'Explanation Depth',
      depths: {
        foundational: 'Foundational',
        standard: 'Standard',
        advanced: 'Exam Rigor',
      },
      subjectFocus: 'Subject Focus',
      welcomeTitle: 'Ask Anything About Your Syllabus',
      welcomeHandwritten: 'Curiosity builds mastery.',
      welcomeDesc:
        'Pick a topic or ask any conceptual question. Responses adapt to your chosen language, explanation style, and grade level.',
      inputPlaceholder: 'Ask a concept, formula, or problem-solving question...',
      send: 'Send',
      regenerate: 'Regenerate',
      thinking: 'Thinking carefully...',
      starters: [
        'Explain my weakest topic with a simple real-life analogy and 2 practice questions.',
        'Help me build a 45-minute revision checklist for my upcoming exam.',
        'Break down the key formulas and common exam traps in Physics Kinematics.',
        'Quiz me with 3 quick conceptual questions on Quadratic Equations.',
      ],
    },
    analytics: {
      overviewTab: 'Academic Analytics',
      marksheetTab: 'Exam Marksheet Summary',
      achievementsTab: 'XP, Level & Badges',
      xpSystemTitle: 'Student XP & Consistency Level',
      levelLabel: 'Level',
      xpLabel: 'Earned XP',
      trend30Day: '30-Day Study Trend (Minutes)',
      subjectDistribution: 'Subject Time Distribution',
      growthReport: 'Subject Academic Growth Report',
      studyBalance: 'Rule-Based Study Balance Observations',
      aiAnalyserTitle: 'AI Performance Analyser',
      runAiAnalysis: 'Run AI Performance Analysis',
      refreshAiAnalysis: 'Refresh AI Analysis',
      badgesTitle: 'Earned Milestones & Badges',
      unlockedLabel: 'Unlocked',
      lockedLabel: 'In Progress',
    },
    settings: {
      appearanceTitle: 'Appearance, Theme & Language Studio',
      appearanceSubtitle: 'Switch seamlessly between Midnight Dark, AMOLED Black, and Daylight White with instant language updates.',
      languageSectionTitle: 'Application & AI Language Mode',
      languageSectionDesc: 'Updates navigation, headings, buttons, notes headings, and AI responses across StudySprint.',
      aiControlsTitle: 'AI Assistant & Model Controls',
      aiControlsSubtitle: 'AI requests are processed securely on the server.',
      academicDefaultsTitle: 'Study Goals & Revision Intervals',
      marksheetConfigTitle: 'School Marksheet Identity & Grading Scale',
      notificationsTitle: 'Notifications & Offline App',
      backupTitle: 'Data Backup, Export & Reset',
      resetTitle: 'Reset All Workspace Data',
    },
    pages: {
      profileSubtitle: 'Customize your student identity, avatar studio, academic goals, and language preferences.',
      historySubtitle: 'Filter, edit, search, and export every recorded manual and focus study session.',
      calendarSubtitle: 'Daily, weekly, and monthly unified view of study sessions, homework, revisions, and exams.',
      timetableSubtitle: 'Plan recurring weekly class and self-study slots with automatic conflict detection.',
      testCenterSubtitle: 'Configure subject, chapter, topic, or full-syllabus assessments with instant scoring.',
      dailyQuizSubtitle: 'Build daily recall consistency with adaptive quick, standard, or challenge quizzes.',
      marksheetsSubtitle: 'Detailed school-style report cards computed directly from verified test attempts.',
      mistakeNotebookSubtitle: 'Wrong and skipped questions saved automatically with AI gap coaching and retries.',
      dsaLabSubtitle: '11 interactive Data Structures & Algorithms modules with visualizers and graded exercises.',
      learningHubSubtitle: 'Interactive concept study guides, mastery tracking, and Career & Stream Explorer.',
      calculatorSubtitle: 'Scientific expression evaluator, equation solver, unit converter, and geometry toolkit.',
      periodicTableSubtitle: 'Interactive 118-element periodic explorer with comparison, quiz mode, and AI bonding guide.',
      subjectsSubtitle: 'Organize active subjects, syllabus chapters, study time breakdowns, and AI insights.',
      homeworkSubtitle: 'Track assignment deadlines, priority levels, and AI-assisted study breakdowns.',
      examsSubtitle: 'Manage upcoming exam dates, chapter-wise preparation checklists, and revision status.',
      revisionsSubtitle: 'Spaced-repetition scheduler and custom flashcard decks linked to your study history.',
      focusSubtitle: 'Pomodoro study timer with automatic Study Log tracking and completion chimes.',
      worksheetsSubtitle: 'Generate, practice, and auto-grade structured printable subject worksheets.',
      notificationsSubtitle: 'Rule-based smart alerts for study gaps, overdue revisions, homework, and exam countdowns.',
      plannerSubtitle: 'Generate adaptive schedules, time-blocked routines, and daily study tasks.',
    },
  },

  Hindi: {
    brandTagline: 'हर मिनट आपको आगे बढ़ाए।',
    studyToolsLabel: 'अध्ययन उपकरण',
    languageLabel: 'भाषा',
    themeLabel: 'थीम',
    themes: {
      dark: 'एथर डार्क',
      amoled: 'AMOLED',
      light: 'लाइट',
    },
    welcome: {
      headline: 'स्टडीस्प्रिंट में आपका स्वागत है।',
      subheadline: 'आपकी पढ़ाई को बेहतर बनाने वाला आपका स्मार्ट साथी।',
      tagline: 'समझें, सीखें और हर दिन आगे बढ़ें।',
      guestCta: 'पर्सनल सेटअप शुरू करें',
      googleCta: 'Google से जारी रखें',
      connectingGoogle: 'Google से जुड़ रहा है...',
      privacyPrefix: 'गोपनीयता पहले:',
      privacyBody:
        'Google लॉगिन वैकल्पिक है। गेस्ट मोड में आपके सभी स्टडी लॉग, नोट्स, प्लान और टेस्ट आपके ब्राउज़र में सुरक्षित रहते हैं।',
      noLogin: 'शुरू करने के लिए लॉगिन ज़रूरी नहीं',
      classesBadge: 'कक्षा 6–12',
      cards: {
        tutorTitle: 'स्मार्ट AI स्टडी ट्यूटर',
        tutorDesc: 'आपकी कक्षा और विषय के अनुसार आसान, मानक या परीक्षा-स्तरीय स्पष्टीकरण।',
        plannerTitle: 'स्मार्ट स्टडी प्लानर और कैलेंडर',
        plannerDesc: 'दैनिक समय-सारणी, साप्ताहिक लक्ष्य, होमवर्क और परीक्षा काउंटडाउन एक साथ।',
        analyticsTitle: 'वास्तविक प्रगति विश्लेषण',
        analyticsDesc: 'दैनिक घंटे, 7-दिन के लक्ष्य, आत्मविश्वास और विषय संतुलन को ट्रैक करें।',
        notesTitle: 'नोट्स, रिवीज़न और मॉक टेस्ट',
        notesDesc: 'हैंडराइटिंग शीर्षक, डायग्राम कैनवास, रिवीज़न और समयबद्ध परीक्षा अभ्यास।',
      },
    },
    header: {
      searchPlaceholder: 'स्टडी लॉग और विषय खोजें...',
      logStudy: 'पढ़ाई दर्ज करें',
      fullscreenEnter: 'फुलस्क्रीन',
      fullscreenExit: 'फुलस्क्रीन बंद करें',
      notificationsTitle: 'स्मार्ट अलर्ट और रिमाइंडर',
      restoreAll: 'सभी वापस लाएँ',
      allCleared: 'सभी सक्रिय रिमाइंडर पूरे हो चुके हैं।',
      openNotificationsCentre: 'सूचना केंद्र खोलें',
      studentProfile: 'छात्र प्रोफ़ाइल',
      settingsBackup: 'सेटिंग्स और बैकअप',
      signOut: 'साइन आउट',
      signInGoogle: 'Google से साइन इन करें',
      guestMode: 'गेस्ट मोड',
      greetings: {
        morning: 'सुप्रभात',
        afternoon: 'नमस्कार',
        evening: 'शुभ संध्या',
      },
      signOutModalTitle: 'Google खाते से साइन आउट करें?',
      signOutModalBody:
        'आपके लोकल स्टडी सत्र, नोट्स, प्लान और क्विज़ इस डिवाइस पर सुरक्षित रहेंगे और हटेंगे नहीं।',
    },
    nav: {
      dashboard: 'डैशबोर्ड',
      assistant: 'AI स्टडी सहायक',
      planner: 'स्टडी प्लानर',
      history: 'पढ़ाई का इतिहास',
      subjects: 'विषय प्रबंधक',
      notes: 'नोट्स स्टूडियो',
      revisions: 'रिवीज़न केंद्र',
      tests: 'परीक्षा केंद्र',
      'daily-quiz': 'दैनिक क्विज़',
      'test-history': 'परीक्षा इतिहास',
      marksheets: 'अंकपत्र (मार्कशीट)',
      mistakes: 'गलती सुधार पुस्तिका',
      'test-analytics': 'प्रदर्शन विश्लेषण',
      homework: 'होमवर्क',
      exams: 'परीक्षा तैयारी',
      calendar: 'कैलेंडर',
      analytics: 'विश्लेषण',
      achievements: 'उपलब्धियाँ',
      notifications: 'सूचनाएँ',
      profile: 'मेरी प्रोफ़ाइल',
      settings: 'सेटिंग्स',
      focus: 'फ़ोकस टाइमर',
      timetable: 'साप्ताहिक समय-सारणी',
      learning: 'अध्ययन व करियर केंद्र',
      worksheets: 'वर्कशीट केंद्र',
      'periodic-table': 'आवर्त सारणी',
      calculator: 'वैज्ञानिक कैलकुलेटर',
      dsa: 'DSA प्रयोगशाला',
    },
    common: {
      save: 'सहेजें',
      cancel: 'रद्द करें',
      edit: 'संपादित करें',
      delete: 'हटाएँ',
      add: 'जोड़ें',
      search: 'खोजें',
      filter: 'फ़िल्टर',
      all: 'सभी',
      today: 'आज',
      thisWeek: 'पिछले 7 दिन',
      thisMonth: 'इस महीने',
      loading: 'लोड हो रहा है...',
      exportCsv: 'CSV निर्यात करें',
      backupJson: 'JSON बैकअप',
      printPdf: 'प्रिंट / PDF',
      clear: 'साफ़ करें',
      reset: 'रीसेट',
      apply: 'लागू करें',
      close: 'बंद करें',
      classLabel: 'कक्षा',
      minutesShort: 'मि',
      hoursShort: 'घं',
      sessions: 'सत्र',
      confidence: 'आत्मविश्वास',
      aiReady: 'AI सक्रिय',
      aiDisabled: 'AI ऑफ़लाइन / बंद',
      noDataYet: 'अभी तक कोई डेटा दर्ज नहीं है।',
    },
    dashboard: {
      heroEyebrow: 'आपकी सीखने की यात्रा यहाँ से शुरू होती है।',
      heroTitle: 'वापसी पर स्वागत है',
      heroSubtitle: 'अपने वास्तविक अध्ययन घंटों को ट्रैक करें, कमजोर विषयों को सुधारें और निरंतर आगे बढ़ें।',
      handwrittenQuote: 'मेरी पढ़ाई की डायरी',
      focusPriority: 'प्राथमिक विषय',
      favouriteSubject: 'पसंदीदा',
      boardLabel: 'बोर्ड',
      sessionLabel: 'सत्र',
      editProfile: 'प्रोफ़ाइल बदलें',
      dailyQuizCta: 'दैनिक क्विज़',
      openAssistantCta: 'AI ट्यूटर से पूछें',
      todayStudy: 'आज की पढ़ाई',
      weeklyGoal: 'साप्ताहिक लक्ष्य',
      studyStreak: 'लगातार दिन',
      weakestSubject: 'सुधार की आवश्यकता',
      upcomingExams: 'आगामी परीक्षाएँ',
      todaysSchedule: 'आज की समय-सारणी',
      recentSessions: 'हाल के अध्ययन सत्र',
      aiRecommendations: 'AI अध्ययन सुझाव',
      recentAchievements: 'उपलब्धियाँ और XP',
      subjectDistribution: 'विषयवार समय वितरण',
      quickActions: 'त्वरित कार्य',
      noSessionsYet: 'अभी कोई अध्ययन सत्र दर्ज नहीं है — विश्लेषण देखने के लिए पहला सत्र जोड़ें।',
      noScheduleToday: 'आज के लिए कोई निर्धारित स्लॉट नहीं है। प्लानर या टाइमटेबल में जोड़ें।',
      noUpcomingExams: 'अभी कोई आगामी परीक्षा योजना नहीं जोड़ी गई है।',
      xpLevelLabel: 'अध्ययन स्तर',
      goalCompleted: 'साप्ताहिक लक्ष्य पूरा हुआ!',
    },
    notes: {
      title: 'नोट्स स्टूडियो',
      handwrittenTitle: 'मेरी पढ़ाई की डायरी',
      handwrittenQuote: 'छोटे कदम, बड़े सपने',
      newNote: 'नया नोट',
      searchPlaceholder: 'नोट्स, फ़ोल्डर या अध्याय खोजें...',
      allSubjects: 'सभी विषय',
      starred: 'पसंदीदा',
      allNotes: 'सभी नोट्स',
      aiCompanion: 'AI नोट्स साथी',
      explainSelection: 'चयनित भाग समझाएँ',
      summarize: 'सारांश बनाएँ',
      simplify: 'सरल भाषा में लिखें',
      revisionSheet: 'रिवीज़न शीट',
      keyConcepts: 'मुख्य बिंदु',
      flashcards: 'फ़्लैशकार्ड',
      practiceQs: 'अभ्यास प्रश्न',
      appendToPage: 'पृष्ठ में जोड़ें',
      drawShapes: 'चित्र / आकृतियाँ',
      drawingActive: 'ड्राइंग चालू है',
      clearSketch: 'चित्र साफ़ करें',
      pageLayout: 'पृष्ठ प्रारूप',
      addPageBreak: '+ नया पृष्ठ',
      removePage: 'पृष्ठ हटाएँ',
      emptyHint: 'यहाँ अपने नोट्स लिखें या डायग्राम बनाएँ।',
      pin: 'पिन करें',
      pinned: 'पिन किया गया',
      exportHtml: 'HTML डाउनलोड',
      layouts: {
        standard: 'सादा पृष्ठ',
        lined: 'रेखाओं वाला पृष्ठ',
        grid: 'गणित ग्रिड',
        dotted: 'डॉट ग्रिड',
        cornell: 'कॉर्नेल मार्जिन',
      },
    },
    assistant: {
      title: 'AI स्टडी सहायक',
      subtitle: 'Gemini द्वारा संचालित स्मार्ट सहायता — आपकी कक्षा, बोर्ड और अध्ययन रिकॉर्ड के अनुरूप।',
      newChat: 'नई बातचीत',
      conversations: 'पिछली बातचीत',
      depthLabel: 'समझाने का स्तर',
      depths: {
        foundational: 'सरल आधार',
        standard: 'मानक स्तर',
        advanced: 'परीक्षा स्तर',
      },
      subjectFocus: 'मुख्य विषय',
      welcomeTitle: 'अपने पाठ्यक्रम से जुड़ा कोई भी प्रश्न पूछें',
      welcomeHandwritten: 'जिज्ञासा ही सफलता की चाबी है।',
      welcomeDesc: 'अपना विषय चुनें या कोई कठिन अवधारणा पूछें। उत्तर आपकी भाषा और कक्षा के अनुसार मिलेगा।',
      inputPlaceholder: 'कोई अवधारणा, सूत्र या प्रश्न पूछें...',
      send: 'भेजें',
      regenerate: 'फिर से उत्तर लिखें',
      thinking: 'सोच रहा हूँ...',
      starters: [
        'मेरे सबसे कठिन विषय को आसान उदाहरण और 2 अभ्यास प्रश्नों के साथ समझाएँ।',
        'मेरी आगामी परीक्षा के लिए 45 मिनट की रिवीज़न सूची बनाएँ।',
        'भौतिकी में गति के मुख्य सूत्र और आम गलतियाँ समझाएँ।',
        'द्विघात समीकरण पर 3 त्वरित प्रश्न पूछें।',
      ],
    },
    analytics: {
      overviewTab: 'शैक्षणिक विश्लेषण',
      marksheetTab: 'परीक्षा अंकपत्र सारांश',
      achievementsTab: 'XP, स्तर और बैज',
      xpSystemTitle: 'छात्र XP और निरंतरता स्तर',
      levelLabel: 'स्तर',
      xpLabel: 'अर्जित XP',
      trend30Day: '30-दिन अध्ययन प्रवृत्ति (मिनट)',
      subjectDistribution: 'विषयवार समय वितरण',
      growthReport: 'विषयवार प्रगति रिपोर्ट',
      studyBalance: 'नियम-आधारित अध्ययन संतुलन',
      aiAnalyserTitle: 'AI प्रदर्शन विश्लेषक',
      runAiAnalysis: 'AI प्रदर्शन विश्लेषण चलाएँ',
      refreshAiAnalysis: 'AI विश्लेषण ताज़ा करें',
      badgesTitle: 'अर्जित उपलब्धियाँ और बैज',
      unlockedLabel: 'अनलॉक',
      lockedLabel: 'प्रगति पर',
    },
    settings: {
      appearanceTitle: 'रूप, थीम और भाषा स्टूडियो',
      appearanceSubtitle: 'मिडनाइट डार्क, AMOLED और व्हाइट मोड तथा भाषा तुरंत बदलें।',
      languageSectionTitle: 'ऐप और AI भाषा चुनें',
      languageSectionDesc: 'यह नेविगेशन, शीर्षक, बटन और सभी AI उत्तरों की भाषा तुरंत बदलता है।',
      aiControlsTitle: 'AI सहायक और मॉडल नियंत्रण',
      aiControlsSubtitle: 'सभी AI अनुरोध सर्वर पर सुरक्षित रूप से चलते हैं।',
      academicDefaultsTitle: 'अध्ययन लक्ष्य और रिवीज़न अंतराल',
      marksheetConfigTitle: 'स्कूल मार्कशीट और ग्रेडिंग स्केल',
      notificationsTitle: 'सूचनाएँ और ऑफ़लाइन ऐप',
      backupTitle: 'डेटा बैकअप, निर्यात और रीसेट',
      resetTitle: 'सभी डेटा रीसेट करें',
    },
    pages: {
      profileSubtitle: 'अपनी छात्र पहचान, अवतार स्टूडियो, लक्ष्य और भाषा प्राथमिकताएँ संपादित करें।',
      historySubtitle: 'अपने सभी दर्ज किए गए अध्ययन सत्रों को खोजें, संपादित करें और निर्यात करें।',
      calendarSubtitle: 'अध्ययन सत्र, होमवर्क, रिवीज़न और परीक्षा तिथियों का एकीकृत कैलेंडर।',
      timetableSubtitle: 'साप्ताहिक कक्षा और स्व-अध्ययन समय-सारणी बनाएँ।',
      testCenterSubtitle: 'विषय, अध्याय या पूर्ण पाठ्यक्रम पर आधारित टेस्ट तैयार करें और तुरंत अंक देखें।',
      dailyQuizSubtitle: 'रोज़ाना त्वरित और मानक क्विज़ हल करके अभ्यास की आदत बनाएँ।',
      marksheetsSubtitle: 'आपके वास्तविक परीक्षा परिणामों से बना स्कूल-शैली रिपोर्ट कार्ड।',
      mistakeNotebookSubtitle: 'गलत और छोड़े गए प्रश्न स्वतः सहेजे जाते हैं — AI सहायता के साथ दोबारा हल करें।',
      dsaLabSubtitle: '11 डेटा स्ट्रक्चर और एल्गोरिदम मॉड्यूल — विज़ुअलाइज़र और 33 अभ्यास प्रश्नों के साथ।',
      learningHubSubtitle: 'अध्ययन मार्गदर्शिका, विषय दक्षता और करियर एक्सप्लोरर।',
      calculatorSubtitle: 'वैज्ञानिक कैलकुलेटर, समीकरण हल, इकाई परिवर्तक और ज्यामिति टूल।',
      periodicTableSubtitle: '118 तत्वों की इंटरैक्टिव आवर्त सारणी, तुलना और क्विज़ मोड के साथ।',
      subjectsSubtitle: 'सक्रिय विषय, अध्याय, अध्ययन समय और AI सुझाव प्रबंधित करें।',
      homeworkSubtitle: 'होमवर्क की अंतिम तिथियाँ, प्राथमिकता और AI चरण-दर-चरण योजना।',
      examsSubtitle: 'आगामी परीक्षाएँ और अध्यायवार तैयारी की स्थिति ट्रैक करें।',
      revisionsSubtitle: 'वैज्ञानिक अंतराल पर रिवीज़न और फ़्लैशकार्ड अभ्यास।',
      focusSubtitle: 'पोमोडोरो टाइमर जो आपकी पढ़ाई को स्वतः स्टडी लॉग में जोड़ता है।',
      worksheetsSubtitle: 'प्रिंट करने योग्य अभ्यास वर्कशीट बनाएँ और हल करें।',
      notificationsSubtitle: 'अध्ययन अंतराल, रिवीज़न और परीक्षाओं के लिए स्मार्ट रिमाइंडर।',
      plannerSubtitle: 'दैनिक व साप्ताहिक समय-बद्ध अध्ययन योजना बनाएँ।',
    },
  },

  Hinglish: {
    brandTagline: 'Make Every Minute Move You Forward.',
    studyToolsLabel: 'Study Tools',
    languageLabel: 'Language',
    themeLabel: 'Theme',
    themes: {
      dark: 'Aether Dark',
      amoled: 'AMOLED',
      light: 'Light',
    },
    welcome: {
      headline: 'StudySprint mein aapka swagat hai!',
      subheadline: 'Apni padhai ko smart banao aur har din improve karo.',
      tagline: 'Mushkil topics ko simple tareeke se samjho.',
      guestCta: 'Personalized Setup Shuru Karein',
      googleCta: 'Google se Continue Karein',
      connectingGoogle: 'Google se connect ho raha hai...',
      privacyPrefix: 'Privacy sabse pehle:',
      privacyBody:
        'Google login optional hai. Guest mode mein aapke saare study sessions, notes, plans aur quizzes aapke browser mein safe rehte hain.',
      noLogin: 'Shuru karne ke liye login zaroori nahi',
      classesBadge: 'Classes 6–12',
      cards: {
        tutorTitle: 'Smart AI Study Tutor',
        tutorDesc: 'Aapki class aur subjects ke hisaab se simple, standard ya exam-level explanations.',
        plannerTitle: 'Adaptive Study Planner & Calendar',
        plannerDesc: 'Daily time blocks, weekly goals, homework deadlines aur exam countdown ek jagah.',
        analyticsTitle: 'Real Progress Analytics',
        analyticsDesc: 'Daily study hours, 7-day goal pace, confidence aur subject balance track karein.',
        notesTitle: 'Notes, Revisions & Mock Tests',
        notesDesc: 'Handwritten-style headings, sketch canvas, spaced repetition aur timed tests.',
      },
    },
    header: {
      searchPlaceholder: 'Study logs aur topics search karein...',
      logStudy: 'Study Log Karein',
      fullscreenEnter: 'Fullscreen',
      fullscreenExit: 'Exit Fullscreen',
      notificationsTitle: 'Smart Alerts & Reminders',
      restoreAll: 'Sab wapas laayein',
      allCleared: 'Saare active reminders clear hain.',
      openNotificationsCentre: 'Notifications Centre Kholein',
      studentProfile: 'Student Profile',
      settingsBackup: 'Settings & Backup',
      signOut: 'Sign Out',
      signInGoogle: 'Google se Sign In',
      guestMode: 'Guest Mode',
      greetings: {
        morning: 'Good morning',
        afternoon: 'Good afternoon',
        evening: 'Good evening',
      },
      signOutModalTitle: 'Google account se sign out karein?',
      signOutModalBody:
        'Aapke local study sessions, notes, plans aur quizzes is device par safe rahenge.',
    },
    nav: {
      dashboard: 'Dashboard',
      assistant: 'AI Study Assistant',
      planner: 'Study Planner',
      history: 'Study History',
      subjects: 'Subjects',
      notes: 'Notes Studio',
      revisions: 'Revision Centre',
      tests: 'Test Centre',
      'daily-quiz': 'Daily Quiz',
      'test-history': 'Test History',
      marksheets: 'Marksheets',
      mistakes: 'Mistake Notebook',
      'test-analytics': 'Performance Analytics',
      homework: 'Homework',
      exams: 'Exams',
      calendar: 'Calendar',
      analytics: 'Analytics',
      achievements: 'Achievements',
      notifications: 'Notifications',
      profile: 'My Profile',
      settings: 'Settings',
      focus: 'Focus Timer',
      timetable: 'Weekly Timetable',
      learning: 'Learning & Careers',
      worksheets: 'Worksheets',
      'periodic-table': 'Periodic Table',
      calculator: 'Scientific Calc',
      dsa: 'DSA Lab',
    },
    common: {
      save: 'Save Karein',
      cancel: 'Cancel',
      edit: 'Edit',
      delete: 'Delete',
      add: 'Add Karein',
      search: 'Search',
      filter: 'Filter',
      all: 'Sab',
      today: 'Aaj',
      thisWeek: 'Last 7 Days',
      thisMonth: 'Is Mahine',
      loading: 'Load ho raha hai...',
      exportCsv: 'Export CSV',
      backupJson: 'Backup JSON',
      printPdf: 'Print / PDF',
      clear: 'Clear',
      reset: 'Reset',
      apply: 'Apply Karein',
      close: 'Band Karein',
      classLabel: 'Class',
      minutesShort: 'm',
      hoursShort: 'h',
      sessions: 'Sessions',
      confidence: 'Confidence',
      aiReady: 'AI Connected',
      aiDisabled: 'AI Offline / Disabled',
      noDataYet: 'Abhi tak koi data record nahi hua hai.',
    },
    dashboard: {
      heroEyebrow: 'Ab apni learning journey ko next level par le jao.',
      heroTitle: 'Welcome back',
      heroSubtitle: 'Apne real study hours track karo, weak topics strong banao aur consistency rakho.',
      handwrittenQuote: 'Little Steps, Big Dreams',
      focusPriority: 'Focus Subject',
      favouriteSubject: 'Favourite',
      boardLabel: 'Board',
      sessionLabel: 'Session',
      editProfile: 'Edit Profile',
      dailyQuizCta: 'Daily Quiz',
      openAssistantCta: 'AI Tutor se Poochein',
      todayStudy: 'Aaj Ki Padhai',
      weeklyGoal: 'Weekly Goal',
      studyStreak: 'Study Streak',
      weakestSubject: 'Extra Practice Chahiye',
      upcomingExams: 'Aane Wale Exams',
      todaysSchedule: 'Aaj Ka Schedule',
      recentSessions: 'Recent Study Sessions',
      aiRecommendations: 'AI Academic Insights',
      recentAchievements: 'Badges & XP',
      subjectDistribution: 'Subject Study Distribution',
      quickActions: 'Quick Actions',
      noSessionsYet: 'Abhi koi session log nahi hua — insights ke liye apna pehla session add karein.',
      noScheduleToday: 'Aaj ke liye koi fixed block nahi hai. Planner ya Timetable mein add karein.',
      noUpcomingExams: 'Abhi koi upcoming exam plan add nahi hai.',
      xpLevelLabel: 'Scholar Level',
      goalCompleted: 'Weekly goal complete ho gaya!',
    },
    notes: {
      title: 'Notes Studio',
      handwrittenTitle: 'Meri Study Notebook',
      handwrittenQuote: 'Little Steps, Big Dreams',
      newNote: 'Naya Note',
      searchPlaceholder: 'Notes, folder ya chapter search karein...',
      allSubjects: 'Saare Subjects',
      starred: 'Starred',
      allNotes: 'Saare Notes',
      aiCompanion: 'AI Notes Companion',
      explainSelection: 'Selection Samjhao',
      summarize: 'Summary Banao',
      simplify: 'Simple Banao',
      revisionSheet: 'Revision Sheet',
      keyConcepts: 'Key Concepts',
      flashcards: 'Flashcards',
      practiceQs: 'Practice Qs',
      appendToPage: 'Page Mein Add Karein',
      drawShapes: 'Draw / Shapes',
      drawingActive: 'Drawing Active',
      clearSketch: 'Clear Sketch',
      pageLayout: 'Page Layout',
      addPageBreak: '+ New Page',
      removePage: 'Remove Page',
      emptyHint: 'Apne neat study notes likho ya diagrams draw karo.',
      pin: 'Pin',
      pinned: 'Pinned',
      exportHtml: 'Export HTML',
      layouts: {
        standard: 'Blank Standard',
        lined: 'Lined Notebook',
        grid: 'Math Grid',
        dotted: 'Dotted Grid',
        cornell: 'Cornell Margin',
      },
    },
    assistant: {
      title: 'AI Study Assistant',
      subtitle: 'Gemini AI se smart help — aapki class, board aur real study history ke hisaab se.',
      newChat: 'Nayi Chat',
      conversations: 'Saved Chats',
      depthLabel: 'Explanation Depth',
      depths: {
        foundational: 'Simple Basics',
        standard: 'Standard',
        advanced: 'Exam Rigor',
      },
      subjectFocus: 'Subject Focus',
      welcomeTitle: 'Apne Syllabus Se Koi Bhi Doubt Poochein',
      welcomeHandwritten: 'Seekhne ki curiosity hi superpower hai.',
      welcomeDesc:
        'Apna topic chuno ya koi bhi concept poocho. Answer aapki language aur learning style ke hisaab se aayega.',
      inputPlaceholder: 'Koi concept, formula ya question type karein...',
      send: 'Send',
      regenerate: 'Regenerate',
      thinking: 'Soch raha hoon...',
      starters: [
        'Mera sabse weak topic ek easy real-life example aur 2 questions ke saath samjhao.',
        'Aane wale exam ke liye 45-minute ki smart revision checklist banao.',
        'Physics Kinematics ke important formulas aur common mistakes batao.',
        'Quadratic Equations par mujhe 3 quick quiz questions do.',
      ],
    },
    analytics: {
      overviewTab: 'Academic Analytics',
      marksheetTab: 'Exam Marksheet Summary',
      achievementsTab: 'XP, Level & Badges',
      xpSystemTitle: 'Student XP & Consistency Level',
      levelLabel: 'Level',
      xpLabel: 'Earned XP',
      trend30Day: '30-Day Study Trend (Minutes)',
      subjectDistribution: 'Subject Time Distribution',
      growthReport: 'Subject Academic Growth Report',
      studyBalance: 'Rule-Based Study Balance Observations',
      aiAnalyserTitle: 'AI Performance Analyser',
      runAiAnalysis: 'Run AI Performance Analysis',
      refreshAiAnalysis: 'Refresh AI Analysis',
      badgesTitle: 'Earned Milestones & Badges',
      unlockedLabel: 'Unlocked',
      lockedLabel: 'In Progress',
    },
    settings: {
      appearanceTitle: 'Appearance, Theme & Language Studio',
      appearanceSubtitle: 'Midnight Dark, AMOLED Black aur Daylight White theme ya language turant switch karein.',
      languageSectionTitle: 'App aur AI Language Mode',
      languageSectionDesc: 'Ye poore app ke menus, buttons, notes headings aur Gemini AI answers ki language set karta hai.',
      aiControlsTitle: 'AI Assistant & Model Controls',
      aiControlsSubtitle: 'AI requests server par securely process hoti hain.',
      academicDefaultsTitle: 'Study Goals & Revision Intervals',
      marksheetConfigTitle: 'School Marksheet Identity & Grading Scale',
      notificationsTitle: 'Notifications & Offline App',
      backupTitle: 'Data Backup, Export & Reset',
      resetTitle: 'Reset All Workspace Data',
    },
    pages: {
      profileSubtitle: 'Apni student profile, custom avatar, academic goals aur language customize karein.',
      historySubtitle: 'Apne saare manual aur focus timer sessions filter, edit aur export karein.',
      calendarSubtitle: 'Study sessions, homework, revisions aur exams ka daily, weekly aur monthly calendar.',
      timetableSubtitle: 'Apna weekly class aur self-study timetable conflict alerts ke saath set karein.',
      testCenterSubtitle: 'Subject, chapter, topic ya full-syllabus test start karein aur instant result dekhein.',
      dailyQuizSubtitle: 'Rozana quick, standard ya challenge quiz solve karke recall strong banayein.',
      marksheetsSubtitle: 'Verified test attempts se bani school-style report cards aur insights.',
      mistakeNotebookSubtitle: 'Galat aur skipped questions auto-save hote hain — AI coach ke saath retry karein.',
      dsaLabSubtitle: '11 interactive Data Structures & Algorithms topics, visualizers aur graded exercises.',
      learningHubSubtitle: 'Study guides, mastery tracking aur interactive Career & Stream Explorer.',
      calculatorSubtitle: 'Scientific calculator, step-by-step equation solver, unit converter aur geometry tools.',
      periodicTableSubtitle: '118 elements explorer with side-by-side compare, quiz mode aur AI bonding guide.',
      subjectsSubtitle: 'Subjects, syllabus chapters, time breakdown aur AI insights manage karein.',
      homeworkSubtitle: 'Homework deadlines, priority tags aur AI step-by-step breakdowns track karein.',
      examsSubtitle: 'Upcoming exam dates aur chapter-wise syllabus progress manage karein.',
      revisionsSubtitle: 'Spaced-repetition revision scheduler aur flashcards.',
      focusSubtitle: 'Pomodoro focus timer jo aapki padhai automatically Study Log mein add karta hai.',
      worksheetsSubtitle: 'Printable practice worksheets generate aur grade karein.',
      notificationsSubtitle: 'Study gaps, pending revisions aur exam countdown ke smart alerts.',
      plannerSubtitle: 'Adaptive weekly aur daily time-blocked study plans banayein.',
    },
  },
};

export function useTranslation() {
  const { profile, updateProfile } = useStudy();
  const lang: AppLanguage =
    profile.language === 'Hindi' || profile.language === 'Hinglish' ? profile.language : 'English';
  const t = TRANSLATIONS[lang];
  const setLanguage = (nextLang: AppLanguage) => updateProfile({ language: nextLang });
  return { t, lang, setLanguage };
}
