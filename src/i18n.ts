import type {
  KeepStopStartKey,
  Language,
  ListKind,
  MoodScore,
  ScreenId,
  TaskRecurrence,
} from './types';

export interface Dictionary {
  app: {
    name: string;
    subtitle: string;
  };
  nav: Record<ScreenId, string> & {
    more: string;
    moreTitle: string;
    closeMenu: string;
  };
  common: {
    delete: string;
    save: string;
    cancel: string;
    close: string;
    optional: string;
    noNotes: string;
    percentSymbol: string;
  };
  today: {
    title: string;
    topTasksTitle: string;
    topTasksSubtitle: string;
    addTask: string;
    editTask: string;
    editTaskAria: string;
    overdueBadge: string;
    manageTasks: string;
    showLess: string;
    emptyTasksTitle: string;
    emptyTasksDescription: string;
    emptyTasksCta: string;
    taskTitleLabel: string;
    taskTitleHint: string;
    taskRecurrenceLabel: string;
    taskDueDateLabel: string;
    taskStartTimeLabel: string;
    taskEndTimeLabel: string;
    taskGoalLabel: string;
    taskNoGoal: string;
    openTasksTitle: string;
    completedTasksTitle: string;
    toggleTaskAria: string;
    uncompleteTask: string;
    recurrence: Record<TaskRecurrence, string>;
    habitsTitle: string;
    emptyHabitsTitle: string;
    emptyHabitsDescription: string;
    emptyHabitsCta: string;
    goalsNextStepsTitle: string;
    nextStepPrefix: string;
    emptyGoalsTitle: string;
    emptyGoalsDescription: string;
    emptyGoalsCta: string;
    journalPromptTitle: string;
    journalPromptQuestion: string;
    journalPromptHint: string;
    journalSaved: string;
    saveJournal: string;
    fridayBannerTitle: string;
    fridayBannerCta: string;
    fridayBannerDismissAria: string;
    commitmentsTitle: string;
    commitmentsShowAll: string;
    commitmentsShowLess: string;
    commitmentsOverduePrefix: string;
    commitmentsDueToday: string;
    commitmentsDaysLeftPrefix: string;
    commitmentsDayUnit: string;
    commitmentsTaskBadge: string;
    commitmentsGoalBadge: string;
    dayCloseTitle: string;
    dayCloseHabitsLabel: string;
    dayCloseTasksLabel: string;
    dayCloseInputLabel: string;
    dayCloseInputHint: string;
    dayCloseTomorrowLabel: string;
    dayCloseNoTomorrowTask: string;
    dayCloseSave: string;
    dayCloseSaved: string;
  };
  studyPlan: {
    timelineTitle: string;
    addBlock: string;
    addFirstBlock: string;
    editBlock: string;
    editBlockAria: string;
    deleteBlockAria: string;
    emptyTitle: string;
    emptyDescription: string;
    todayEmptySubtitle: string;
    subjectLabel: string;
    subjectHint: string;
    startDateLabel: string;
    endDateLabel: string;
    examDateLabel: string;
    examStartTimeLabel: string;
    examEndTimeLabel: string;
    examDateShort: string;
    activeBadge: string;
    todayStripPrefix: string;
    todayStripSeparator: string;
    daysRemainingPrefix: string;
    daySingular: string;
    daysPlural: string;
    hourSingular: string;
    hoursPlural: string;
    lessThanHour: string;
    untilExamSuffix: string;
    examToday: string;
    examTodayShort: string;
    nextExamTitle: string;
    examReminderTitle: string;
    examInTwoDays: string;
    examTomorrow: string;
    dismissReminderAria: string;
  };
  search: {
    buttonLabel: string;
    modalTitle: string;
    placeholder: string;
    noResults: string;
    groups: {
      tasks: string;
      goals: string;
      journal: string;
      transactions: string;
      listItems: string;
      reviews: string;
    };
  };
  year2027: {
    title: string;
    daysRemainingLabel: string;
    daysUnit: string;
    yearProgressLabel: string;
    startsInLabel: string;
    goalsCountLabel: string;
    addGoal: string;
    editGoal: string;
    addGoalTaskAria: string;
    deleteGoalAria: string;
    editGoalAria: string;
    incrementAria: string;
    decrementAria: string;
    nextStepLabel: string;
    openTasksLabel: string;
    moreTasks: string;
    toggleTaskAria: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
    form: {
      titleLabel: string;
      titleHint: string;
      categoryLabel: string;
      categoryHint: string;
      targetLabel: string;
      currentLabel: string;
      unitLabel: string;
      unitHint: string;
      nextStepLabel: string;
      nextStepHint: string;
      deadlineLabel: string;
    };
  };
  habits: {
    title: string;
    addHabit: string;
    editHabit: string;
    editHabitAria: string;
    habitNameLabel: string;
    habitNameHint: string;
    colorLabel: string;
    cadenceLabel: string;
    cadenceDaily: string;
    cadenceWeekly: string;
    targetPerWeekLabel: string;
    perWeekShort: string;
    goalLabel: string;
    noGoal: string;
    habitColumn: string;
    streakColumn: string;
    dayCompletionRow: string;
    daysShort: string;
    weeksShort: string;
    previousWeek: string;
    nextWeek: string;
    currentWeek: string;
    heatmapTitle: string;
    archiveHabitAria: string;
    archivedSectionTitle: string;
    archivedOnPrefix: string;
    restoreHabit: string;
    restoreHabitAria: string;
    toggleCellAria: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
  };
  money: {
    title: string;
    previousMonth: string;
    currentMonth: string;
    nextMonth: string;
    thisMonthIncome: string;
    thisMonthExpense: string;
    thisMonthSaved: string;
    thisMonthBalance: string;
    savingsCardTitle: string;
    savingsMonthLabel: string;
    savingsTotalLabel: string;
    savingsGoalYearSavedLabel: string;
    savingsGoalSetButton: string;
    savingsGoalEditButton: string;
    savingsGoalEmptyTitle: string;
    savingsGoalEmptyDescription: string;
    savingsGoalModalTitle: string;
    savingsGoalYearLabel: string;
    savingsGoalYearHint: string;
    savingsGoalTargetLabel: string;
    savingsGoalTargetHint: string;
    savingsMonthlyTargetLabel: string;
    savingsYearlyTargetLabel: string;
    savingsRemainingLabel: string;
    savingsPaceAheadPrefix: string;
    savingsPaceBehindPrefix: string;
    savingsPaceOnTrack: string;
    budgetTitle: string;
    budgetUnsetHint: string;
    setBudget: string;
    editBudget: string;
    budgetInputHint: string;
    budgetExceededPrefix: string;
    budgetCategoriesTitle: string;
    addBudgetCategory: string;
    editBudgetCategory: string;
    editBudgetCategoryAria: string;
    deleteBudgetCategoryAria: string;
    budgetCategoryLabel: string;
    budgetCategoryHint: string;
    budgetCategoryAmountLabel: string;
    categoryAllocatedLabel: string;
    categorySpentLabel: string;
    categoryRemainingLabel: string;
    categoryOverLabel: string;
    quickAddExpenseAria: string;
    recurringMonthlyLabel: string;
    recurringBadge: string;
    editTransaction: string;
    editTransactionAria: string;
    topCategoriesTitle: string;
    monthlyChartTitle: string;
    monthlyChartEmpty: string;
    income: string;
    expense: string;
    saving: string;
    transactionsTitle: string;
    addTransaction: string;
    formTitle: string;
    dateLabel: string;
    amountLabel: string;
    categoryLabel: string;
    categoryHint: string;
    noteLabel: string;
    noteHint: string;
    tableDate: string;
    tableCategory: string;
    tableNote: string;
    tableType: string;
    tableAmount: string;
    tableActions: string;
    deleteTransactionAria: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
  };
  journal: {
    title: string;
    todaySectionTitle: string;
    editingDatePrefix: string;
    moodLabel: string;
    moodHeatmapTitle: string;
    entryLabel: string;
    entryHint: string;
    saveEntry: string;
    updateEntry: string;
    entriesTitle: string;
    filterAll: string;
    filterEmpty: string;
    todayBadge: string;
    editEntryAria: string;
    deleteEntryAria: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
    moods: Record<MoodScore, { emoji: string; label: string }>;
  };
  review: {
    title: string;
    habitsMetricLabel: string;
    tasksMetricLabel: string;
    movedGoalsLabel: string;
    expensesMetricLabel: string;
    savedMetricLabel: string;
    noMovedGoals: string;
    formTitle: string;
    editingWeekPrefix: string;
    autoFillButton: string;
    copyButton: string;
    copiedNotice: string;
    movedLabel: string;
    stalledLabel: string;
    nextLabel: string;
    saveReview: string;
    updateReview: string;
    savedNotice: string;
    pastReviewsTitle: string;
    currentWeekBadge: string;
    editReviewAria: string;
    emptyTitle: string;
    emptyDescription: string;
    emptyCta: string;
  };
  lists: {
    title: string;
    tabs: Record<ListKind, string>;
    addItem: string;
    itemTitleLabel: string;
    itemTitleHint: string;
    itemNoteLabel: string;
    itemNoteHint: string;
    deleteItemAria: string;
    toggleItemAria: string;
    emptyTitles: Record<ListKind, string>;
    emptyDescriptions: Record<ListKind, string>;
    emptyCta: string;
    kssTitle: string;
    kssSubtitle: string;
    kssColumns: Record<KeepStopStartKey, { title: string; hint: string; empty: string }>;
    kssAddItemAria: string;
    kssRemoveItemAria: string;
    kssEditItemAria: string;
  };
  auth: {
    signInWithGoogle: string;
    loading: string;
    signInError: string;
    mergedToastMessage: string;
    downloadBackupButton: string;
  };
  settings: {
    title: string;
    accountTitle: string;
    signedInAs: string;
    signOutButton: string;
    syncStatusLabel: string;
    syncStatus: {
      synced: string;
      saving: string;
      offline: string;
      error: string;
    };
    preferencesTitle: string;
    languageLabel: string;
    languageHint: string;
    arabic: string;
    english: string;
    themeLabel: string;
    themeHint: string;
    dark: string;
    light: string;
    reminderLabel: string;
    reminderHint: string;
    notificationsLabel: string;
    enableNotificationsButton: string;
    notificationsStatus: {
      enabled: string;
      denied: string;
      unsupported: string;
    };
    notificationsDeniedHint: string;
    notificationsIosHint: string;
    dataTitle: string;
    exportButton: string;
    exportHint: string;
    importButton: string;
    importHint: string;
    importSuccess: string;
    importError: string;
    restoreBackupButton: string;
    restoreBackupHint: string;
    restoreBackupEmpty: string;
    restoreBackupSavedAt: string;
    restoreConfirmTitle: string;
    restoreConfirmMessage: string;
    restoreConfirmAction: string;
    restoreSuccess: string;
    clearButton: string;
    clearHint: string;
    clearConfirmTitle: string;
    clearConfirmMessage: string;
    clearConfirmAction: string;
    clearSuccess: string;
  };
}

export const translations: Record<Language, Dictionary> = {
  ar: {
    app: {
      name: 'لوحة 2027',
      subtitle: 'مساحتك الشخصية للعام الجديد',
    },
    nav: {
      today: 'اليوم',
      year2027: '2027',
      habits: 'العادات',
      money: 'المال',
      journal: 'اليوميات',
      review: 'المراجعة',
      lists: 'القوائم',
      settings: 'الإعدادات',
      more: 'المزيد',
      moreTitle: 'أقسام أخرى',
      closeMenu: 'إغلاق القائمة',
    },
    common: {
      delete: 'حذف',
      save: 'حفظ',
      cancel: 'إلغاء',
      close: 'إغلاق',
      optional: 'اختياري',
      noNotes: '—',
      percentSymbol: '%',
    },
    today: {
      title: 'اليوم',
      topTasksTitle: 'أهم ٣ مهام اليوم',
      topTasksSubtitle: 'ركّز على ما يصنع الفرق الأكبر اليوم',
      addTask: 'إضافة مهمة',
      editTask: 'تعديل المهمة',
      editTaskAria: 'تعديل المهمة',
      overdueBadge: 'متأخر',
      manageTasks: 'عرض جميع المهام',
      showLess: 'عرض أهم ٣ فقط',
      emptyTasksTitle: 'لا توجد مهام مستحقة اليوم',
      emptyTasksDescription: 'أضف أولوية واضحة ليومك لتبدأ بتركيز وهدوء.',
      emptyTasksCta: 'أضف مهمة لليوم',
      taskTitleLabel: 'عنوان المهمة',
      taskTitleHint: 'اكتب المهمة بوضوح',
      taskRecurrenceLabel: 'التكرار',
      taskDueDateLabel: 'تاريخ الاستحقاق',
      taskStartTimeLabel: 'وقت البداية',
      taskEndTimeLabel: 'وقت النهاية',
      taskGoalLabel: 'الهدف',
      taskNoGoal: 'بدون هدف',
      openTasksTitle: 'مهام مفتوحة',
      completedTasksTitle: 'المهام المكتملة',
      toggleTaskAria: 'تبديل إكمال المهمة',
      uncompleteTask: 'إلغاء الإكمال',
      recurrence: {
        once: 'مرة واحدة',
        daily: 'يومي',
        weekly: 'أسبوعي',
        monthly: 'شهري',
      },
      habitsTitle: 'عادات اليوم',
      emptyHabitsTitle: 'لم تضف عادات بعد',
      emptyHabitsDescription: 'العادات الصغيرة المتكررة تصنع نتائج 2027.',
      emptyHabitsCta: 'انتقل إلى العادات',
      goalsNextStepsTitle: 'الخطوة التالية لكل هدف',
      nextStepPrefix: 'الخطوة التالية:',
      emptyGoalsTitle: 'لا توجد أهداف لعام 2027 بعد',
      emptyGoalsDescription: 'حدّد أهدافك وخطوتك التالية لكل منها لتبقى واضحة أمامك.',
      emptyGoalsCta: 'أنشئ هدفك الأول',
      journalPromptTitle: 'سطر اليوم',
      journalPromptQuestion: 'ما أبرز ما تشعر به أو تعلمته اليوم؟',
      journalPromptHint: 'اكتب سطراً صادقاً عن يومك...',
      journalSaved: 'تم الحفظ',
      saveJournal: 'حفظ السطر',
      fridayBannerTitle: 'النهارده الجمعة — وقت المراجعة الأسبوعية',
      fridayBannerCta: 'ابدأ المراجعة',
      fridayBannerDismissAria: 'إخفاء التنبيه اليوم',
      commitmentsTitle: 'المطلوب خلاصه',
      commitmentsShowAll: 'عرض الكل',
      commitmentsShowLess: 'عرض أقل',
      commitmentsOverduePrefix: 'متأخر',
      commitmentsDueToday: 'اليوم',
      commitmentsDaysLeftPrefix: 'باقي',
      commitmentsDayUnit: 'يوم',
      commitmentsTaskBadge: 'مهمة',
      commitmentsGoalBadge: 'هدف',
      dayCloseTitle: 'قفل اليوم',
      dayCloseHabitsLabel: 'عادات اليوم',
      dayCloseTasksLabel: 'مهام خلصت النهاردة',
      dayCloseInputLabel: 'إيه اللي اتعمل النهاردة',
      dayCloseInputHint: 'اكتب ملخص سريع لإنجاز اليوم...',
      dayCloseTomorrowLabel: 'أول مهمة لبكرة',
      dayCloseNoTomorrowTask: 'لا توجد مهام مفتوحة لبكرة',
      dayCloseSave: 'حفظ قفل اليوم',
      dayCloseSaved: 'تم الحفظ',
    },
    studyPlan: {
      timelineTitle: 'خطة المذاكرة والامتحانات',
      addBlock: 'إضافة مادة',
      addFirstBlock: 'أضف أول مادة',
      editBlock: 'تعديل المادة',
      editBlockAria: 'تعديل المادة',
      deleteBlockAria: 'حذف المادة',
      emptyTitle: 'لا توجد مواد في خطة المذاكرة بعد',
      emptyDescription:
        'أضف مواعيد المذاكرة والامتحانات لمتابعة العد التنازلي والتذكيرات من هنا ومن صفحة اليوم.',
      todayEmptySubtitle: 'أضف أول مادة لمتابعة العد التنازلي للامتحانات',
      subjectLabel: 'اسم المادة',
      subjectHint: 'مثال: الإحصاء، الفيزياء، البرمجة',
      startDateLabel: 'تاريخ البداية',
      endDateLabel: 'تاريخ النهاية',
      examDateLabel: 'تاريخ الامتحان',
      examStartTimeLabel: 'وقت بداية الامتحان',
      examEndTimeLabel: 'وقت نهاية الامتحان',
      examDateShort: 'الامتحان',
      activeBadge: 'قيد المذاكرة',
      todayStripPrefix: 'النهاردة:',
      todayStripSeparator: '،',
      daysRemainingPrefix: 'فاضل',
      daySingular: 'يوم',
      daysPlural: 'أيام',
      hourSingular: 'ساعة',
      hoursPlural: 'ساعات',
      lessThanHour: 'أقل من ساعة',
      untilExamSuffix: 'للامتحان',
      examToday: 'الامتحان النهاردة',
      examTodayShort: 'اليوم',
      nextExamTitle: 'أقرب امتحان قادم',
      examReminderTitle: 'تذكير امتحان',
      examInTwoDays: 'الامتحان بعد يومين',
      examTomorrow: 'الامتحان بكرة',
      dismissReminderAria: 'إخفاء تذكير الامتحان',
    },
    search: {
      buttonLabel: 'بحث',
      modalTitle: 'بحث شامل',
      placeholder:
        'ابحث في المهام، الأهداف، اليوميات، المعاملات، القوائم، المراجعات...',
      noResults: 'لا توجد نتائج مطابقة.',
      groups: {
        tasks: 'المهام',
        goals: 'الأهداف',
        journal: 'اليوميات',
        transactions: 'المعاملات',
        listItems: 'القوائم',
        reviews: 'المراجعات',
      },
    },
    year2027: {
      title: 'أهداف 2027',
      daysRemainingLabel: 'الأيام المتبقية في 2027',
      daysUnit: 'يوم',
      yearProgressLabel: 'نسبة التقدم في العام',
      startsInLabel: 'يبدأ عام 2027 خلال',
      goalsCountLabel: 'الأهداف النشطة',
      addGoal: 'هدف جديد',
      editGoal: 'تعديل الهدف',
      addGoalTaskAria: 'إضافة مهمة لهذا الهدف',
      deleteGoalAria: 'حذف الهدف',
      editGoalAria: 'تعديل الهدف',
      incrementAria: 'زيادة التقدم',
      decrementAria: 'تقليل التقدم',
      nextStepLabel: 'الخطوة التالية',
      openTasksLabel: 'مهام مفتوحة',
      moreTasks: 'مهام أخرى',
      toggleTaskAria: 'تحديد المهمة كمنجزة',
      emptyTitle: 'لم تضع أهدافك لعام 2027 بعد',
      emptyDescription: 'قسّم طموحاتك إلى أهداف قابلة للقياس مع خطوة تالية واضحة.',
      emptyCta: 'أضف أول هدف',
      form: {
        titleLabel: 'عنوان الهدف',
        titleHint: 'مثال: قراءة كتب في الفكر والتاريخ',
        categoryLabel: 'الفئة',
        categoryHint: 'مثال: الصحة، التعلم، العمل، المال',
        targetLabel: 'الهدف الرقمي',
        currentLabel: 'التقدم الحالي',
        unitLabel: 'الوحدة',
        unitHint: 'مثال: كتاب، ساعة، كيلومتر',
        nextStepLabel: 'الخطوة التالية',
        nextStepHint: 'أصغر خطوة عملية يمكنك تنفيذها الآن',
        deadlineLabel: 'الموعد المستهدف',
      },
    },
    habits: {
      title: 'العادات',
      addHabit: 'عادة جديدة',
      editHabit: 'تعديل العادة',
      editHabitAria: 'تعديل العادة',
      habitNameLabel: 'اسم العادة',
      habitNameHint: 'مثال: القراءة، المشي، الصلاة في وقتها',
      colorLabel: 'اللون',
      cadenceLabel: 'الوتيرة',
      cadenceDaily: 'يومية',
      cadenceWeekly: 'أسبوعية',
      targetPerWeekLabel: 'عدد المرات في الأسبوع',
      perWeekShort: 'مرات/أسبوع',
      goalLabel: 'الهدف',
      noGoal: 'بدون هدف',
      habitColumn: 'العادة',
      streakColumn: 'السلسلة',
      dayCompletionRow: 'نسبة الإنجاز',
      daysShort: 'ي',
      weeksShort: 'أ',
      previousWeek: 'الأسبوع السابق',
      nextWeek: 'الأسبوع التالي',
      currentWeek: 'هذا الأسبوع',
      heatmapTitle: 'التزام الشهر',
      archiveHabitAria: 'أرشفة العادة',
      archivedSectionTitle: 'العادات المؤرشفة',
      archivedOnPrefix: 'أُرشفت في',
      restoreHabit: 'استعادة',
      restoreHabitAria: 'استعادة العادة',
      toggleCellAria: 'تبديل حالة العادة',
      emptyTitle: 'قائمة العادات فارغة',
      emptyDescription: 'ابدأ بعادة يومية أو أسبوعية بسيطة وتابع سلسلتك أسبوعاً بعد أسبوع.',
      emptyCta: 'أضف أول عادة',
    },
    money: {
      title: 'المال',
      previousMonth: 'الشهر السابق',
      currentMonth: 'هذا الشهر',
      nextMonth: 'الشهر التالي',
      thisMonthIncome: 'الدخل',
      thisMonthExpense: 'المصاريف',
      thisMonthSaved: 'اللي اتحوّش',
      thisMonthBalance: 'الصافي',
      savingsCardTitle: 'التحويش',
      savingsMonthLabel: 'الشهر ده حوّشت',
      savingsTotalLabel: 'إجمالي اللي اتحوّش (الكل)',
      savingsGoalYearSavedLabel: 'المحوّش في',
      savingsGoalSetButton: 'تحديد هدف التحويش',
      savingsGoalEditButton: 'تعديل الهدف',
      savingsGoalEmptyTitle: 'لم تحدد هدف التحويش السنوي بعد',
      savingsGoalEmptyDescription:
        'حدد السنة والمبلغ المستهدف لمتابعة التقدم والمعدل الشهري.',
      savingsGoalModalTitle: 'هدف التحويش السنوي',
      savingsGoalYearLabel: 'السنة',
      savingsGoalYearHint: 'أدخل السنة',
      savingsGoalTargetLabel: 'المبلغ المستهدف',
      savingsGoalTargetHint: 'أدخل المبلغ المستهدف',
      savingsMonthlyTargetLabel: 'الهدف الشهري',
      savingsYearlyTargetLabel: 'الهدف السنوي',
      savingsRemainingLabel: 'المتبقي',
      savingsPaceAheadPrefix: 'متقدم عن المعدل الشهري بـ',
      savingsPaceBehindPrefix: 'متأخر عن المعدل الشهري بـ',
      savingsPaceOnTrack: 'على المعدل الشهري تماماً',
      budgetTitle: 'حد الإنفاق الشهري',
      budgetUnsetHint: 'اختياري — حدد ميزانية شهرية لمتابعة مصروفاتك',
      setBudget: 'تحديد حد',
      editBudget: 'تعديل الحد',
      budgetInputHint: 'أدخل الحد الشهري (اتركه فارغاً للإلغاء)',
      budgetExceededPrefix: 'تجاوزت الحد بـ',
      budgetCategoriesTitle: 'فئات الميزانية',
      addBudgetCategory: 'إضافة فئة',
      editBudgetCategory: 'تعديل الفئة',
      editBudgetCategoryAria: 'تعديل فئة الميزانية',
      deleteBudgetCategoryAria: 'حذف فئة الميزانية',
      budgetCategoryLabel: 'اسم الفئة',
      budgetCategoryHint: 'اسم الفئة',
      budgetCategoryAmountLabel: 'المبلغ المخصص',
      categoryAllocatedLabel: 'المخصص',
      categorySpentLabel: 'المصروف',
      categoryRemainingLabel: 'المتبقي',
      categoryOverLabel: 'تجاوز بـ',
      quickAddExpenseAria: 'إضافة مصروف سريع لهذه الفئة',
      recurringMonthlyLabel: 'تتكرر كل شهر',
      recurringBadge: 'شهري',
      editTransaction: 'تعديل المعاملة',
      editTransactionAria: 'تعديل المعاملة',
      topCategoriesTitle: 'أكثر الفئات صرفاً',
      monthlyChartTitle: 'الدخل مقابل المصروف شهرياً',
      monthlyChartEmpty: 'أضف معاملات مالية ليظهر الرسم البياني الشهري.',
      income: 'دخل',
      expense: 'مصروف',
      saving: 'تحويش',
      transactionsTitle: 'سجل المعاملات',
      addTransaction: 'إضافة معاملة',
      formTitle: 'معاملة جديدة',
      dateLabel: 'التاريخ',
      amountLabel: 'المبلغ',
      categoryLabel: 'الفئة',
      categoryHint: 'مثال: راتب، طعام، مواصلات، ادخار',
      noteLabel: 'ملاحظة',
      noteHint: 'تفاصيل إضافية عند الحاجة',
      tableDate: 'التاريخ',
      tableCategory: 'الفئة',
      tableNote: 'ملاحظة',
      tableType: 'النوع',
      tableAmount: 'المبلغ',
      tableActions: 'إجراء',
      deleteTransactionAria: 'حذف المعاملة',
      emptyTitle: 'لا توجد معاملات مسجلة بعد',
      emptyDescription: 'سجّل دخلك ومصروفاتك بانتظام لتحصل على صورة واضحة لوضعك المالي.',
      emptyCta: 'سجّل أول معاملة',
    },
    journal: {
      title: 'اليوميات',
      todaySectionTitle: 'تدوينة اليوم',
      editingDatePrefix: 'تعديل تدوينة',
      moodLabel: 'كيف كان مزاجك؟',
      moodHeatmapTitle: 'خريطة المزاج الشهرية',
      entryLabel: 'أفكارك وملاحظاتك',
      entryHint: 'دوّن ما مررت به اليوم بحرية ووضوح...',
      saveEntry: 'حفظ التدوينة',
      updateEntry: 'تحديث التدوينة',
      entriesTitle: 'السجل السابق',
      filterAll: 'الكل',
      filterEmpty: 'لا توجد تدوينات بهذا المزاج.',
      todayBadge: 'اليوم',
      editEntryAria: 'تعديل التدوينة',
      deleteEntryAria: 'حذف التدوينة',
      emptyTitle: 'دفتر اليوميات فارغ',
      emptyDescription: 'بضع جمل يومياً تساعدك على فهم نفسك وتوثيق رحلتك في 2027.',
      emptyCta: 'اكتب تدوينة اليوم',
      moods: {
        1: { emoji: '😞', label: 'مرهق' },
        2: { emoji: '😕', label: 'متعب' },
        3: { emoji: '😐', label: 'عادي' },
        4: { emoji: '🙂', label: 'جيد' },
        5: { emoji: '😄', label: 'ممتاز' },
      },
    },
    review: {
      title: 'المراجعة',
      habitsMetricLabel: 'العادات المكتملة',
      tasksMetricLabel: 'المهام المنجزة',
      movedGoalsLabel: 'الأهداف اللي اتحركت',
      expensesMetricLabel: 'مصاريف الأسبوع',
      savedMetricLabel: 'تحويش الأسبوع',
      noMovedGoals: 'مفيش أهداف اتحركت الأسبوع ده لسه.',
      formTitle: 'مراجعة هذا الأسبوع',
      editingWeekPrefix: 'تعديل مراجعة أسبوع',
      autoFillButton: 'املأ تلقائي',
      copyButton: 'نسخ كنص',
      copiedNotice: 'تم النسخ',
      movedLabel: 'إيه اللي اتحرك؟',
      stalledLabel: 'إيه اللي وقف؟',
      nextLabel: 'أول حاجة الأسبوع الجاي',
      saveReview: 'حفظ المراجعة',
      updateReview: 'تحديث المراجعة',
      savedNotice: 'تم حفظ المراجعة',
      pastReviewsTitle: 'المراجعات السابقة',
      currentWeekBadge: 'هذا الأسبوع',
      editReviewAria: 'تعديل المراجعة',
      emptyTitle: 'لا توجد مراجعات محفوظة بعد',
      emptyDescription:
        'خصص بضع دقائق كل جمعة لتسجيل ما تحرك وما توقف وخطوتك الأولى للأسبوع القادم.',
      emptyCta: 'اكتب مراجعة هذا الأسبوع',
    },
    lists: {
      title: 'القوائم',
      tabs: {
        books: 'كتب',
        movies: 'أفلام',
        places: 'أماكن',
        gifts: 'هدايا',
      },
      addItem: 'إضافة عنصر',
      itemTitleLabel: 'العنوان',
      itemTitleHint: 'اكتب اسم العنصر',
      itemNoteLabel: 'ملاحظة',
      itemNoteHint: 'المؤلف، التوصية، أو فكرة سريعة',
      deleteItemAria: 'حذف العنصر',
      toggleItemAria: 'تبديل حالة الإنجاز',
      emptyTitles: {
        books: 'قائمة الكتب فارغة',
        movies: 'قائمة الأفلام فارغة',
        places: 'قائمة الأماكن فارغة',
        gifts: 'قائمة الهدايا فارغة',
      },
      emptyDescriptions: {
        books: 'احفظ الكتب التي تنوي قراءتها خلال 2027.',
        movies: 'اجمع الأفلام والوثائقيات التي تريد مشاهدتها.',
        places: 'دوّن الأماكن والمدن التي تود زيارتها.',
        gifts: 'سجّل أفكار الهدايا لمن تحب قبل حلول المناسبات.',
      },
      emptyCta: 'أضف أول عنصر',
      kssTitle: 'استمر / توقف / ابدأ',
      kssSubtitle: 'مراجعة دورية بسيطة لتوجيه عاداتك وقراراتك',
      kssColumns: {
        keep: {
          title: 'استمر',
          hint: 'شيء ناجح تريد الاستمرار فيه...',
          empty: 'أضف ما ينجح معك لتستمر عليه.',
        },
        stop: {
          title: 'توقف',
          hint: 'عادة أو تشتيت تريد التوقف عنه...',
          empty: 'أضف ما يستهلك وقتك دون فائدة.',
        },
        start: {
          title: 'ابدأ',
          hint: 'فكرة أو عادة جديدة تريد تجربتها...',
          empty: 'أضف خطوة جديدة تريد البدء بها.',
        },
      },
      kssAddItemAria: 'إضافة بند',
      kssRemoveItemAria: 'حذف البند',
      kssEditItemAria: 'تعديل البند',
    },
    auth: {
      signInWithGoogle: 'الدخول بجوجل',
      loading: 'جاري التحميل...',
      signInError: 'تعذر تسجيل الدخول بجوجل. حاول مرة أخرى.',
      mergedToastMessage: 'تم دمج نسختي الجهاز والسحابة',
      downloadBackupButton: 'تنزيل نسخة احتياطية',
    },
    settings: {
      title: 'الإعدادات',
      accountTitle: 'الحساب والمزامنة',
      signedInAs: 'الحساب المتصل',
      signOutButton: 'تسجيل الخروج',
      syncStatusLabel: 'حالة المزامنة',
      syncStatus: {
        synced: 'متزامن',
        saving: 'بيحفظ',
        offline: 'مش متصل',
        error: 'فيه مشكلة في المزامنة',
      },
      preferencesTitle: 'التفضيلات',
      languageLabel: 'اللغة',
      languageHint: 'التبديل بين العربية (من اليمين لليسار) والإنجليزية',
      arabic: 'العربية',
      english: 'English',
      themeLabel: 'المظهر',
      themeHint: 'اختر الوضع الداكن أو الفاتح',
      dark: 'داكن',
      light: 'فاتح',
      reminderLabel: 'وقت التذكير اليومي',
      reminderHint: 'الوقت المفضل لمراجعة لوحتك اليومية',
      notificationsLabel: 'الإشعارات',
      enableNotificationsButton: 'فعّل الإشعارات',
      notificationsStatus: {
        enabled: 'مفعّل',
        denied: 'مرفوض',
        unsupported: 'مش مدعوم في المتصفح ده',
      },
      notificationsDeniedHint:
        'لتفعيل الإشعارات مرة أخرى، أعد السماح لها من إعدادات الموقع في المتصفح.',
      notificationsIosHint:
        'على الآيفون لازم تضيف التطبيق للشاشة الرئيسية الأول',
      dataTitle: 'البيانات والنسخ الاحتياطي',
      exportButton: 'تصدير JSON',
      exportHint: 'احفظ نسخة احتياطية كاملة من بياناتك على جهازك',
      importButton: 'استيراد JSON',
      importHint: 'استرجع بياناتك من ملف نسخة احتياطية سابق',
      importSuccess: 'تم استيراد البيانات بنجاح.',
      importError: 'تعذر قراءة الملف. تأكد من أنه ملف JSON صالح من هذه اللوحة.',
      restoreBackupButton: 'استعادة آخر نسخة',
      restoreBackupHint: 'استعادة النسخة المحفوظة تلقائياً قبل آخر دمج أو مزامنة',
      restoreBackupEmpty: 'لا توجد نسخة استعادة محفوظة بعد',
      restoreBackupSavedAt: 'آخر نسخة:',
      restoreConfirmTitle: 'تأكيد استعادة النسخة',
      restoreConfirmMessage:
        'سيتم استبدال بياناتك الحالية بالنسخة الاحتياطية المحفوظة تلقائياً ومزامنتها. هل تريد المتابعة؟',
      restoreConfirmAction: 'نعم، استعد النسخة',
      restoreSuccess: 'تمت استعادة آخر نسخة احتياطية بنجاح.',
      clearButton: 'مسح جميع البيانات',
      clearHint: 'إعادة ضبط اللوحة وحذف جميع السجلات المحلية',
      clearConfirmTitle: 'تأكيد مسح البيانات',
      clearConfirmMessage: 'سيتم حذف جميع الأهداف والعادات والمهام والمعاملات واليوميات والقوائم نهائياً من هذا المتصفح.',
      clearConfirmAction: 'نعم، امسح الكل',
      clearSuccess: 'تم مسح جميع البيانات وإعادة الضبط.',
    },
  },
  en: {
    app: {
      name: '2027 Life',
      subtitle: 'Your personal space for the year ahead',
    },
    nav: {
      today: 'Today',
      year2027: '2027',
      habits: 'Habits',
      money: 'Money',
      journal: 'Journal',
      review: 'Review',
      lists: 'Lists',
      settings: 'Settings',
      more: 'More',
      moreTitle: 'More sections',
      closeMenu: 'Close menu',
    },
    common: {
      delete: 'Delete',
      save: 'Save',
      cancel: 'Cancel',
      close: 'Close',
      optional: 'Optional',
      noNotes: '—',
      percentSymbol: '%',
    },
    today: {
      title: 'Today',
      topTasksTitle: 'Top 3 priorities today',
      topTasksSubtitle: 'Focus on the three things that matter most',
      addTask: 'Add task',
      editTask: 'Edit task',
      editTaskAria: 'Edit task',
      overdueBadge: 'Overdue',
      manageTasks: 'Show all tasks',
      showLess: 'Show top 3 only',
      emptyTasksTitle: 'No tasks due today',
      emptyTasksDescription: 'Add a clear priority to start your day with focus.',
      emptyTasksCta: 'Add a task for today',
      taskTitleLabel: 'Task title',
      taskTitleHint: 'Write a clear, actionable task',
      taskRecurrenceLabel: 'Recurrence',
      taskDueDateLabel: 'Due date',
      taskStartTimeLabel: 'Start time',
      taskEndTimeLabel: 'End time',
      taskGoalLabel: 'Goal',
      taskNoGoal: 'No goal',
      openTasksTitle: 'Open tasks',
      completedTasksTitle: 'Completed tasks',
      toggleTaskAria: 'Toggle task completion',
      uncompleteTask: 'Uncomplete',
      recurrence: {
        once: 'Once',
        daily: 'Daily',
        weekly: 'Weekly',
        monthly: 'Monthly',
      },
      habitsTitle: "Today's habits",
      emptyHabitsTitle: 'No habits tracked yet',
      emptyHabitsDescription: 'Small daily actions compound across 2027.',
      emptyHabitsCta: 'Go to Habits',
      goalsNextStepsTitle: 'Next step per goal',
      nextStepPrefix: 'Next step:',
      emptyGoalsTitle: 'No 2027 goals yet',
      emptyGoalsDescription: 'Define your goals and next steps to keep momentum clear.',
      emptyGoalsCta: 'Create your first goal',
      journalPromptTitle: 'One-line journal',
      journalPromptQuestion: 'What stood out or stayed with you today?',
      journalPromptHint: 'Write one honest line about today...',
      journalSaved: 'Saved',
      saveJournal: 'Save line',
      fridayBannerTitle: "It's Friday — time for your weekly review",
      fridayBannerCta: 'Start review',
      fridayBannerDismissAria: 'Dismiss for today',
      commitmentsTitle: 'Due soon',
      commitmentsShowAll: 'Show all',
      commitmentsShowLess: 'Show less',
      commitmentsOverduePrefix: 'Overdue',
      commitmentsDueToday: 'Today',
      commitmentsDaysLeftPrefix: 'In',
      commitmentsDayUnit: 'd',
      commitmentsTaskBadge: 'Task',
      commitmentsGoalBadge: 'Goal',
      dayCloseTitle: 'Close the day',
      dayCloseHabitsLabel: 'Daily habits',
      dayCloseTasksLabel: 'Tasks done today',
      dayCloseInputLabel: 'What got done today',
      dayCloseInputHint: 'Write a quick summary of what got done...',
      dayCloseTomorrowLabel: 'First task for tomorrow',
      dayCloseNoTomorrowTask: 'No open tasks for tomorrow',
      dayCloseSave: 'Save day close',
      dayCloseSaved: 'Saved',
    },
    studyPlan: {
      timelineTitle: 'Study & exam plan',
      addBlock: 'Add subject',
      addFirstBlock: 'Add first subject',
      editBlock: 'Edit subject',
      editBlockAria: 'Edit subject',
      deleteBlockAria: 'Delete subject',
      emptyTitle: 'No study blocks yet',
      emptyDescription:
        'Add your study windows and exam dates to track countdowns and reminders here and on Today.',
      todayEmptySubtitle: 'Add your first subject to track upcoming exams',
      subjectLabel: 'Subject',
      subjectHint: 'e.g. Statistics, Physics, Programming',
      startDateLabel: 'Start date',
      endDateLabel: 'End date',
      examDateLabel: 'Exam date',
      examStartTimeLabel: 'Exam start time',
      examEndTimeLabel: 'Exam end time',
      examDateShort: 'Exam',
      activeBadge: 'Studying now',
      todayStripPrefix: 'Today:',
      todayStripSeparator: ' —',
      daysRemainingPrefix: '',
      daySingular: 'day',
      daysPlural: 'days',
      hourSingular: 'hour',
      hoursPlural: 'hours',
      lessThanHour: 'Under 1 hour',
      untilExamSuffix: 'until exam',
      examToday: 'exam is today',
      examTodayShort: 'Today',
      nextExamTitle: 'Next upcoming exam',
      examReminderTitle: 'Exam reminder',
      examInTwoDays: 'Exam in 2 days',
      examTomorrow: 'Exam tomorrow',
      dismissReminderAria: 'Dismiss exam reminder',
    },
    search: {
      buttonLabel: 'Search',
      modalTitle: 'Search',
      placeholder:
        'Search tasks, goals, journal, transactions, lists, reviews...',
      noResults: 'No matching results.',
      groups: {
        tasks: 'Tasks',
        goals: 'Goals',
        journal: 'Journal',
        transactions: 'Transactions',
        listItems: 'Lists',
        reviews: 'Reviews',
      },
    },
    year2027: {
      title: '2027 Goals',
      daysRemainingLabel: 'Days remaining in 2027',
      daysUnit: 'days',
      yearProgressLabel: 'Year progress',
      startsInLabel: '2027 starts in',
      goalsCountLabel: 'Active goals',
      addGoal: 'New goal',
      editGoal: 'Edit goal',
      addGoalTaskAria: 'Add task for this goal',
      deleteGoalAria: 'Delete goal',
      editGoalAria: 'Edit goal',
      incrementAria: 'Increase progress',
      decrementAria: 'Decrease progress',
      nextStepLabel: 'Next step',
      openTasksLabel: 'Open tasks',
      moreTasks: 'more tasks',
      toggleTaskAria: 'Mark task done',
      emptyTitle: 'No goals set for 2027 yet',
      emptyDescription: 'Turn your ambitions into measurable goals with a clear next step.',
      emptyCta: 'Add your first goal',
      form: {
        titleLabel: 'Goal title',
        titleHint: 'e.g. Read non-fiction books',
        categoryLabel: 'Category',
        categoryHint: 'e.g. Health, Learning, Career, Finance',
        targetLabel: 'Target',
        currentLabel: 'Current',
        unitLabel: 'Unit',
        unitHint: 'e.g. books, hours, km',
        nextStepLabel: 'Next step',
        nextStepHint: 'Smallest concrete action you can take next',
        deadlineLabel: 'Deadline',
      },
    },
    habits: {
      title: 'Habits',
      addHabit: 'New habit',
      editHabit: 'Edit habit',
      editHabitAria: 'Edit habit',
      habitNameLabel: 'Habit name',
      habitNameHint: 'e.g. Reading, Morning walk, Journaling',
      colorLabel: 'Color',
      cadenceLabel: 'Cadence',
      cadenceDaily: 'Daily',
      cadenceWeekly: 'Weekly',
      targetPerWeekLabel: 'Times per week',
      perWeekShort: '/wk',
      goalLabel: 'Goal',
      noGoal: 'No goal',
      habitColumn: 'Habit',
      streakColumn: 'Streak',
      dayCompletionRow: 'Completion',
      daysShort: 'd',
      weeksShort: 'w',
      previousWeek: 'Previous week',
      nextWeek: 'Next week',
      currentWeek: 'This week',
      heatmapTitle: 'Monthly consistency',
      archiveHabitAria: 'Archive habit',
      archivedSectionTitle: 'Archived habits',
      archivedOnPrefix: 'Archived',
      restoreHabit: 'Restore',
      restoreHabitAria: 'Restore habit',
      toggleCellAria: 'Toggle habit log',
      emptyTitle: 'No habits yet',
      emptyDescription: 'Start with one simple daily or weekly habit and build your streak.',
      emptyCta: 'Add your first habit',
    },
    money: {
      title: 'Money',
      previousMonth: 'Previous month',
      currentMonth: 'This month',
      nextMonth: 'Next month',
      thisMonthIncome: 'Income',
      thisMonthExpense: 'Expenses',
      thisMonthSaved: 'Saved',
      thisMonthBalance: 'Net',
      savingsCardTitle: 'Savings',
      savingsMonthLabel: 'Saved this month',
      savingsTotalLabel: 'Total saved (all-time)',
      savingsGoalYearSavedLabel: 'Saved in',
      savingsGoalSetButton: 'Set savings goal',
      savingsGoalEditButton: 'Edit goal',
      savingsGoalEmptyTitle: 'No yearly savings goal set yet',
      savingsGoalEmptyDescription:
        'Set a target year and amount to track your progress and monthly pace.',
      savingsGoalModalTitle: 'Yearly savings goal',
      savingsGoalYearLabel: 'Year',
      savingsGoalYearHint: 'Enter year',
      savingsGoalTargetLabel: 'Target amount',
      savingsGoalTargetHint: 'Enter target amount',
      savingsMonthlyTargetLabel: 'Monthly target',
      savingsYearlyTargetLabel: 'Yearly target',
      savingsRemainingLabel: 'Remaining',
      savingsPaceAheadPrefix: 'Ahead of monthly pace by',
      savingsPaceBehindPrefix: 'Behind monthly pace by',
      savingsPaceOnTrack: 'Right on monthly pace',
      budgetTitle: 'Monthly spending limit',
      budgetUnsetHint: 'Optional — set a monthly limit to track spending',
      setBudget: 'Set limit',
      editBudget: 'Edit limit',
      budgetInputHint: 'Enter monthly limit (leave empty to clear)',
      budgetExceededPrefix: 'Over limit by',
      budgetCategoriesTitle: 'Budget categories',
      addBudgetCategory: 'Add category',
      editBudgetCategory: 'Edit category',
      editBudgetCategoryAria: 'Edit budget category',
      deleteBudgetCategoryAria: 'Delete budget category',
      budgetCategoryLabel: 'Category name',
      budgetCategoryHint: 'Category name',
      budgetCategoryAmountLabel: 'Allocated amount',
      categoryAllocatedLabel: 'Allocated',
      categorySpentLabel: 'Spent',
      categoryRemainingLabel: 'Left',
      categoryOverLabel: 'Over by',
      quickAddExpenseAria: 'Quick add expense for this category',
      recurringMonthlyLabel: 'Repeats monthly',
      recurringBadge: 'Monthly',
      editTransaction: 'Edit transaction',
      editTransactionAria: 'Edit transaction',
      topCategoriesTitle: 'Top spending categories',
      monthlyChartTitle: 'Monthly income vs expense',
      monthlyChartEmpty: 'Add transactions to see your monthly overview chart.',
      income: 'Income',
      expense: 'Expense',
      saving: 'Saving',
      transactionsTitle: 'Transactions',
      addTransaction: 'Add transaction',
      formTitle: 'New transaction',
      dateLabel: 'Date',
      amountLabel: 'Amount',
      categoryLabel: 'Category',
      categoryHint: 'e.g. Salary, Groceries, Transport, Savings',
      noteLabel: 'Note',
      noteHint: 'Optional context',
      tableDate: 'Date',
      tableCategory: 'Category',
      tableNote: 'Note',
      tableType: 'Type',
      tableAmount: 'Amount',
      tableActions: 'Action',
      deleteTransactionAria: 'Delete transaction',
      emptyTitle: 'No transactions recorded yet',
      emptyDescription: 'Log your income and expenses to stay on top of your monthly balance.',
      emptyCta: 'Record first transaction',
    },
    journal: {
      title: 'Journal',
      todaySectionTitle: "Today's entry",
      editingDatePrefix: 'Editing entry for',
      moodLabel: 'How is your mood?',
      moodHeatmapTitle: 'Monthly mood map',
      entryLabel: 'Thoughts & reflections',
      entryHint: 'Write freely about your day...',
      saveEntry: 'Save entry',
      updateEntry: 'Update entry',
      entriesTitle: 'Past entries',
      filterAll: 'All',
      filterEmpty: 'No entries with this mood.',
      todayBadge: 'Today',
      editEntryAria: 'Edit entry',
      deleteEntryAria: 'Delete entry',
      emptyTitle: 'Your journal is empty',
      emptyDescription: 'A few honest lines a day build clarity across your 2027 journey.',
      emptyCta: "Write today's entry",
      moods: {
        1: { emoji: '😞', label: 'Drained' },
        2: { emoji: '😕', label: 'Low' },
        3: { emoji: '😐', label: 'Okay' },
        4: { emoji: '🙂', label: 'Good' },
        5: { emoji: '😄', label: 'Great' },
      },
    },
    review: {
      title: 'Review',
      habitsMetricLabel: 'Habits completed',
      tasksMetricLabel: 'Tasks done',
      movedGoalsLabel: 'Goals that moved',
      expensesMetricLabel: 'Week expenses',
      savedMetricLabel: 'Week saved',
      noMovedGoals: 'No goals moved yet this week.',
      formTitle: "This week's review",
      editingWeekPrefix: 'Editing week of',
      autoFillButton: 'Auto-fill',
      copyButton: 'Copy Markdown',
      copiedNotice: 'Copied',
      movedLabel: 'What moved forward?',
      stalledLabel: 'What stalled?',
      nextLabel: 'First priority next week',
      saveReview: 'Save review',
      updateReview: 'Update review',
      savedNotice: 'Review saved',
      pastReviewsTitle: 'Past reviews',
      currentWeekBadge: 'This week',
      editReviewAria: 'Edit review',
      emptyTitle: 'No weekly reviews yet',
      emptyDescription:
        'Spend a few minutes each Friday capturing what moved, what stalled, and your first step next week.',
      emptyCta: "Write this week's review",
    },
    lists: {
      title: 'Lists',
      tabs: {
        books: 'Books',
        movies: 'Movies',
        places: 'Places',
        gifts: 'Gifts',
      },
      addItem: 'Add item',
      itemTitleLabel: 'Title',
      itemTitleHint: 'Enter item name',
      itemNoteLabel: 'Note',
      itemNoteHint: 'Author, recommendation, or quick note',
      deleteItemAria: 'Delete item',
      toggleItemAria: 'Toggle done',
      emptyTitles: {
        books: 'No books saved yet',
        movies: 'No movies saved yet',
        places: 'No places saved yet',
        gifts: 'No gift ideas yet',
      },
      emptyDescriptions: {
        books: 'Collect the books you want to read in 2027.',
        movies: 'Keep track of films and documentaries to watch.',
        places: 'Note the cities, cafes, and places you want to visit.',
        gifts: 'Save thoughtful gift ideas before occasions arrive.',
      },
      emptyCta: 'Add first item',
      kssTitle: 'Keep / Stop / Start',
      kssSubtitle: 'A simple check-in to refine your habits and decisions',
      kssColumns: {
        keep: {
          title: 'Keep',
          hint: 'Something working well to keep...',
          empty: 'Add what is working well for you.',
        },
        stop: {
          title: 'Stop',
          hint: 'A drain or habit to stop...',
          empty: 'Add what you want to let go of.',
        },
        start: {
          title: 'Start',
          hint: 'A new habit or idea to start...',
          empty: 'Add something new to try.',
        },
      },
      kssAddItemAria: 'Add entry',
      kssRemoveItemAria: 'Remove entry',
      kssEditItemAria: 'Edit entry',
    },
    auth: {
      signInWithGoogle: 'Sign in with Google',
      loading: 'Loading...',
      signInError: 'Could not sign in with Google. Please try again.',
      mergedToastMessage: 'Merged device and cloud data',
      downloadBackupButton: 'Download backup',
    },
    settings: {
      title: 'Settings',
      accountTitle: 'Account & sync',
      signedInAs: 'Signed in as',
      signOutButton: 'Sign out',
      syncStatusLabel: 'Sync status',
      syncStatus: {
        synced: 'Synced',
        saving: 'Saving',
        offline: 'Offline',
        error: 'Sync error',
      },
      preferencesTitle: 'Preferences',
      languageLabel: 'Language',
      languageHint: 'Switch between Arabic (RTL) and English (LTR)',
      arabic: 'العربية',
      english: 'English',
      themeLabel: 'Theme',
      themeHint: 'Choose dark or light appearance',
      dark: 'Dark',
      light: 'Light',
      reminderLabel: 'Daily reminder time',
      reminderHint: 'Preferred time for your daily check-in',
      notificationsLabel: 'Notifications',
      enableNotificationsButton: 'Enable notifications',
      notificationsStatus: {
        enabled: 'Enabled',
        denied: 'Denied',
        unsupported: 'Not supported in this browser',
      },
      notificationsDeniedHint:
        'To enable notifications again, allow them from your browser site settings.',
      notificationsIosHint:
        'On iPhone, you need to add this app to your Home Screen first.',
      dataTitle: 'Data & backup',
      exportButton: 'Export JSON',
      exportHint: 'Download a full backup of your dashboard data',
      importButton: 'Import JSON',
      importHint: 'Restore your dashboard from a previous JSON backup',
      importSuccess: 'Data imported successfully.',
      importError: 'Could not read file. Make sure it is a valid dashboard JSON backup.',
      restoreBackupButton: 'Restore last backup',
      restoreBackupHint:
        'Restore the automatic snapshot saved before the last sync merge or overwrite',
      restoreBackupEmpty: 'No recovery snapshot saved yet',
      restoreBackupSavedAt: 'Last snapshot:',
      restoreConfirmTitle: 'Confirm backup restore',
      restoreConfirmMessage:
        'Your current data will be replaced with the automatically saved recovery snapshot and synced. Continue?',
      restoreConfirmAction: 'Yes, restore backup',
      restoreSuccess: 'Last recovery backup restored successfully.',
      clearButton: 'Clear all data',
      clearHint: 'Reset the dashboard and erase all local records',
      clearConfirmTitle: 'Confirm data reset',
      clearConfirmMessage: 'This will permanently delete all goals, habits, tasks, transactions, journal entries, and lists from this browser.',
      clearConfirmAction: 'Yes, clear all',
      clearSuccess: 'All data cleared and reset.',
    },
  },
};
