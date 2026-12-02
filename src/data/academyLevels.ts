export type AcademyBorough = 'queens' | 'manhattan' | 'brooklyn' | 'bronx';

export type AcademyToolType =
  | 'wood_pole'
  | 'cones'
  | 'clipboard'
  | 'extinguisher'
  | 'decibel'
  | 'flag'
  | 'sensor'
  | 'tape'
  | 'thermometer'
  | 'megaphone'
  | 'tablet';

export type AcademySceneTheme =
  | 'queens_wire'
  | 'queens_manhole'
  | 'queens_hydrant'
  | 'manhattan_fire'
  | 'manhattan_noise'
  | 'manhattan_bikelane'
  | 'brooklyn_gas'
  | 'brooklyn_watermain'
  | 'brooklyn_park'
  | 'bronx_heat'
  | 'bronx_co'
  | 'bronx_finale';

export interface DecisionChoice {
  id: string;
  labelEn: string;
  labelAr: string;
  isCorrect: boolean;
  feedbackEn: string;
  feedbackAr: string;
}

export interface DecisionPrompt {
  speakerEn: string;
  speakerAr: string;
  questionEn: string;
  questionAr: string;
  choices: DecisionChoice[];
}

export interface AcademyLevelConfig {
  id: number; // 1..12
  borough: AcademyBorough;
  boroughLabelEn: string;
  boroughLabelAr: string;
  badgeMissionId: number; // 1..4 mapping to Account safety badges
  agency: string;
  sceneTheme: AcademySceneTheme;
  streetLabel: string;
  titleEn: string;
  titleAr: string;
  briefingEn: string;
  briefingAr: string;
  toolType: AcademyToolType;
  toolLabelEn: string;
  toolLabelAr: string;
  toolPos: [number, number];
  hazardPos: [number, number];
  stationPos: [number, number];
  playerStart: [number, number];
  hazardLabelEn: string;
  hazardLabelAr: string;
  stationLabelEn: string;
  stationLabelAr: string;
  step1HintEn: string;
  step1HintAr: string;
  step2HintEn: string;
  step2HintAr: string;
  step3HintEn: string;
  step3HintAr: string;
  hazardDecision: DecisionPrompt;
  dispatchDecision: DecisionPrompt;
  debriefEn: string;
  debriefAr: string;
}

export const ACADEMY_BOROUGHS: {
  id: AcademyBorough;
  nameEn: string;
  nameAr: string;
  badgeMissionId: number;
  accentHex: string;
  levels: [number, number, number];
}[] = [
  {
    id: 'queens',
    nameEn: 'Queens',
    nameAr: 'كوينز',
    badgeMissionId: 1,
    accentHex: '#2563EB',
    levels: [1, 2, 3],
  },
  {
    id: 'manhattan',
    nameEn: 'Manhattan',
    nameAr: 'مانهاتن',
    badgeMissionId: 2,
    accentHex: '#DC2626',
    levels: [4, 5, 6],
  },
  {
    id: 'brooklyn',
    nameEn: 'Brooklyn',
    nameAr: 'بروكلين',
    badgeMissionId: 3,
    accentHex: '#059669',
    levels: [7, 8, 9],
  },
  {
    id: 'bronx',
    nameEn: 'The Bronx',
    nameAr: 'برونكس',
    badgeMissionId: 4,
    accentHex: '#D97706',
    levels: [10, 11, 12],
  },
];

export const ACADEMY_LEVELS: AcademyLevelConfig[] = [
  // ================= BOROUGH 1: QUEENS (Levels 1-3) =================
  {
    id: 1,
    borough: 'queens',
    boroughLabelEn: 'Queens',
    boroughLabelAr: 'كوينز',
    badgeMissionId: 1,
    agency: 'ConEd / FDNY',
    sceneTheme: 'queens_wire',
    streetLabel: 'Queens Blvd & 71st Ave',
    titleEn: 'Downed Electrical Wire & Wet Puddle',
    titleAr: 'سلك كهرباء ساقط وبركة مياه',
    briefingEn:
      'A high-voltage utility line snapped into a storm puddle near a Queens bus stop. Secure a non-conductive dry wooden pole, keep bystanders 35 feet back, and alert ConEd & 911.',
    briefingAr:
      'سقط كابل كهرباء عالي الجهد داخل بركة مياه قرب محطة حافلات في كوينز. التقط عصا خشبية جافة غير موصلة، أبعد المارة، وأبلغ الطوارئ وشركة الكهرباء.',
    toolType: 'wood_pole',
    toolLabelEn: 'Dry Wooden Pole',
    toolLabelAr: 'عصا خشبية جافة',
    toolPos: [-6.5, 4.5],
    hazardPos: [3.2, -1.5],
    stationPos: [-7.5, -5.5],
    playerStart: [-1.5, 7.2],
    hazardLabelEn: 'Energized Wire & Puddle',
    hazardLabelAr: 'سلك مكهرب وبركة مياه',
    stationLabelEn: 'NYC 311 / 911 Callbox',
    stationLabelAr: 'نقطة بلاغ 311 / 911',
    step1HintEn: 'Walk to the Dry Wooden Pole on the west sidewalk and press E (or click it).',
    step1HintAr: 'اتجه إلى العصا الخشبية الجافة على الرصيف الغربي واضغط E أو انقر عليها.',
    step2HintEn: 'Approach the energized puddle perimeter safely (stay dry!) and press E to intervene.',
    step2HintAr: 'اقترب بحذر من محيط البركة المكهربة واضغط E للتعامل الآمن.',
    step3HintEn: 'Move to the NYC 311 Callbox to dispatch ConEd & FDNY emergency crews.',
    step3HintAr: 'اتجه إلى محطة بلاغ 311 لإرسال فرق الكهرباء والإطفاء.',
    hazardDecision: {
      speakerEn: 'Queens Street Bystander',
      speakerAr: 'أحد المارة في كوينز',
      questionEn:
        'A commuter dropped their bag near the sparking puddle and is stepping toward the wet curb. What is your immediate safety action?',
      questionAr:
        'سقطت حقيبة أحد المارة قرب البركة المكهربة ويحاول الاقتراب منها. ما هو الإجراء الفوري الصحيح؟',
      choices: [
        {
          id: 'correct_dry_barrier',
          labelEn: 'Halt them 35ft back; use the dry wooden pole only to block access—never touch the wire or step in water.',
          labelAr: 'أوقفه على بُعد 10 أمتار واستخدم العصا الخشبية الجافة فقط كحاجز دون لمس السلك أو الماء.',
          isCorrect: true,
          feedbackEn:
            'Correct! Ground voltage radiates through wet pavement. Keeping everyone 35 feet away prevents electrocution.',
          feedbackAr:
            'صحيح! الجهد الكهربائي ينتشر عبر الرصيف المبلل، وإبعاد الجميع يحميهم من الصعق.',
        },
        {
          id: 'wrong_grab_bag',
          labelEn: 'Step into the edge of the puddle with rubber sneakers to pull the bag out quickly.',
          labelAr: 'ادخل بحذاء رياضي مطاطي لطرف البركة لسحب الحقيبة بسرعة.',
          isCorrect: false,
          feedbackEn:
            'Unsafe! Everyday sneakers do not insulate high-voltage utility lines. Never enter energized water.',
          feedbackAr:
            'خطر شديد! الأحذية العادية لا تعزل الجهد العالي أبداً. لا تدخل المياه المكهربة.',
        },
        {
          id: 'wrong_water_spray',
          labelEn: 'Pour water over the sparks to cool down the cable insulation.',
          labelAr: 'اسكب الماء على الشرر لتبريد الكابل.',
          isCorrect: false,
          feedbackEn:
            'Dangerous! Water conducts electricity and widens the lethal ground-gradient zone.',
          feedbackAr:
            'خطر بالغ! الماء موصل للكهرباء ويوسع نطاق الخطر فوراً.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC 311 Emergency Routing',
      speakerAr: 'نظام توجيه طوارئ 311',
      questionEn:
        'The perimeter is clear. Which agency protocol must be logged right now for an active sparking power line?',
      questionAr:
        'تم تأمين المحيط. ما هو البروتوكول الصحيح للإبلاغ عن كابل كهرباء حي ومشتعل بالشرر؟',
      choices: [
        {
          id: 'correct_911_coned',
          labelEn: 'Escalate immediately to 911 (FDNY) + ConEd Emergency Utility Cut-Off with exact intersection.',
          labelAr: 'تصعيد فوري إلى 911 (الإطفاء) وشركة الكهرباء ConEd لقطع التيار مع تحديد التقاطع بدقة.',
          isCorrect: true,
          feedbackEn:
            'Confirmed! Active live wires are life-safety emergencies requiring 911 + ConEd de-energizing.',
          feedbackAr:
            'ممتاز! الأسلاك الحية طارئ مهدد للحياة يتطلب 911 وقطع التيار الفوري.',
        },
        {
          id: 'wrong_dsny',
          labelEn: 'File a routine 48-hour DSNY street cleaning request.',
          labelAr: 'تسجيل طلب نظافة شوارع روتيني خلال 48 ساعة.',
          isCorrect: false,
          feedbackEn:
            'Incorrect! Live electrical wires cannot wait for routine sanitation tickets.',
          feedbackAr:
            'خطأ! الأسلاك المكهربة لا تحتمل الانتظار وتحتاج استجابة طارئة فورية.',
        },
      ],
    },
    debriefEn:
      'Mission Cleared! You maintained a 35-foot dry isolation zone and triggered an immediate 911/ConEd emergency shutoff.',
    debriefAr:
      'تم إنجاز المهمة! حافظت على مسافة أمان جافة وفعلت استجابة طارئة فورية.',
  },
  {
    id: 2,
    borough: 'queens',
    boroughLabelEn: 'Queens',
    boroughLabelAr: 'كوينز',
    badgeMissionId: 1,
    agency: 'NYC DEP / DOT',
    sceneTheme: 'queens_manhole',
    streetLabel: 'Northern Blvd & 108th St',
    titleEn: 'Flooded Catch Basin & Open Manhole',
    titleAr: 'بالوعة صرف مفتوحة ومغمورة بالمياه',
    briefingEn:
      'Flash-flood runoff dislodged a cast-iron manhole cover in Corona, Queens. Grab reflective orange safety cones, barricade the open shaft, and report it to NYC DEP.',
    briefingAr:
      'أزاحت مياه الأمطار غطاء بالوعة صرف في كوينز. احصل على أقماع التحذير العاكسة، أمّن محيط الفتحة، وبلّغ هيئة المياه والبيئة.',
    toolType: 'cones',
    toolLabelEn: 'Reflective Traffic Cones',
    toolLabelAr: 'أقماع مرور عاكسة',
    toolPos: [6.8, 5.2],
    hazardPos: [-1.5, -1.2],
    stationPos: [7.4, -5.8],
    playerStart: [0.5, 7.5],
    hazardLabelEn: 'Open Flooded Manhole',
    hazardLabelAr: 'بالوعة مفتوحة ومغمورة',
    stationLabelEn: 'DEP 311 Field Terminal',
    stationLabelAr: 'محطة بلاغ 311',
    step1HintEn: 'Collect the Reflective Traffic Cones from the east curb.',
    step1HintAr: 'التقط أقماع المرور العاكسة من الرصيف الشرقي.',
    step2HintEn: 'Place the cones around the open flooded manhole without stepping into murky water.',
    step2HintAr: 'ضع الأقماع حول البالوعة المفتوحة دون الخوض في المياه العكرة.',
    step3HintEn: 'Head to the 311 Field Terminal to route a DEP Priority Street Hazard ticket.',
    step3HintAr: 'اتجه لمحطة 311 لإرسال بلاغ عاجل لهيئة المياه والطرق.',
    hazardDecision: {
      speakerEn: 'Corona Crossing Safety Check',
      speakerAr: 'فحص سلامة التقاطع',
      questionEn:
        'Floodwater hides the exact edge of the open manhole while a delivery van approaches. How should you set the cones?',
      questionAr:
        'تُخفي المياه حافة الفتحة تماماً مع اقتراب شاحنة توصيل. كيف تضع الأقماع بأمان؟',
      choices: [
        {
          id: 'correct_setback',
          labelEn: 'Set cones on visible dry asphalt 12–15ft upstream of the vortex so vehicles merge safely early.',
          labelAr: 'ضع الأقماع على الأسفلت الجاف قبل الفتحة بمسافة 4 أمتار لإعطاء السائقين وقتاً لتغيير المسار.',
          isCorrect: true,
          feedbackEn:
            'Smart placement! Upstream visibility protects both drivers and responders from hidden drop-offs.',
          feedbackAr:
            'تصرف ذكي! وضع الأقماع مسبقاً يحمي السائقين والمشاة من السقوط.',
        },
        {
          id: 'wrong_lift_cover',
          labelEn: 'Wade into the water and drag the heavy 150lb cast-iron cover back by hand.',
          labelAr: 'خُض في المياه واسحب الغطاء الحديدي الثقيل بيديك لإعادته.',
          isCorrect: false,
          feedbackEn:
            'Unsafe! Flood suction and heavy iron lids cause severe crush injuries; wait for DEP crews.',
          feedbackAr:
            'خطر! شفط المياه ووزن الغطاء الحديدي يسببان إصابات بالغة؛ اترك التركيب لفرق DEP.',
        },
        {
          id: 'wrong_ignore',
          labelEn: 'Stand inside the intersection waving without placing any cones.',
          labelAr: 'قف وسط التقاطع ملوحاً بيدك دون وضع أي أقماع.',
          isCorrect: false,
          feedbackEn:
            'High risk! Standing in active wet traffic without reflective cones puts you in direct danger.',
          feedbackAr:
            'مخاطرة عالية! الوقوف وسط حركة المرور المبللة دون حواجز عاكسة يعرضك للدهس.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC 311 Triage Console',
      speakerAr: 'وحدة فرز بلاغات 311',
      questionEn:
        'Which 311 category ensures rapid cover replacement and catch-basin unclogging?',
      questionAr: 'ما هو تصنيف 311 الأسرع لاستبدال الغطاء وتسليك البالوعة؟',
      choices: [
        {
          id: 'correct_dep_manhole',
          labelEn: 'DEP Emergency — Missing Manhole Cover & Street Flooding (GPS pin + photo attached).',
          labelAr: 'طوارئ DEP — غطاء بالوعة مفقود وتجمع مياه (مع إحداثيات GPS وصورة).',
          isCorrect: true,
          feedbackEn:
            'Logged! DEP routes missing manhole covers under Priority 1 street safety dispatch.',
          feedbackAr:
            'تم التسجيل! تُعالج هيئة DEP أغطية البالوعات المفقودة كأولوية قصوى.',
        },
        {
          id: 'wrong_parks',
          labelEn: 'DPR Park Maintenance routine inquiry.',
          labelAr: 'استفسار صيانة حدائق روتيني.',
          isCorrect: false,
          feedbackEn:
            'Wrong agency! Street manholes and storm sewers are managed by NYC DEP and DOT.',
          feedbackAr:
            'جهة خاطئة! بالوعات الشوارع من اختصاص هيئة المياه DEP وهيئة النقل DOT.',
        },
      ],
    },
    debriefEn:
      'Barricade Secured! Reflective upstream cones prevented axle damage and pedestrian falls while DEP was dispatched.',
    debriefAr:
      'تم تأمين الطريق! الأقماع العاكسة منعت الحوادث حتى وصول فرق الصيانة.',
  },
  {
    id: 3,
    borough: 'queens',
    boroughLabelEn: 'Queens',
    boroughLabelAr: 'كوينز',
    badgeMissionId: 1,
    agency: 'NYC DSNY / FDNY',
    sceneTheme: 'queens_hydrant',
    streetLabel: 'Roosevelt Ave & 82nd St',
    titleEn: 'Illegal Dumping & Blocked Fire Hydrant',
    titleAr: 'إلقاء مخلفات عشوائي وإغلاق صنبور حريق',
    briefingEn:
      'Unmarked debris bags and chemical paint cans were dumped right around an FDNY fire hydrant in Jackson Heights. Grab the field clipboard, verify safety clearances, and route a DSNY + FDNY alert.',
    briefingAr:
      'تم إلقاء مخلفات وعبوات طلاء حول صنبور إطفاء حريق في كوينز. التقط لوحة الفحص، تحقّق من مسافة الأمان، وأرسل بلاغ النظافة والإطفاء.',
    toolType: 'clipboard',
    toolLabelEn: '311 Inspection Clipboard',
    toolLabelAr: 'لوحة الفحص الميداني',
    toolPos: [-6.8, 3.8],
    hazardPos: [4.2, -0.5],
    stationPos: [-7.0, -5.8],
    playerStart: [-0.8, 7.2],
    hazardLabelEn: 'Blocked FDNY Hydrant & Debris',
    hazardLabelAr: 'صنبور حريق مغلق بمخلفات',
    stationLabelEn: 'DSNY 311 Reporting Kiosk',
    stationLabelAr: 'كشك بلاغ 311',
    step1HintEn: 'Pick up the 311 Inspection Clipboard on the west sidewalk.',
    step1HintAr: 'التقط لوحة الفحص الميداني من الرصيف الغربي.',
    step2HintEn: 'Inspect the blocked fire hydrant and leaking paint drums safely.',
    step2HintAr: 'افحص صنبور الحريق المغلق وعبوات الطلاء المتسربة بأمان.',
    step3HintEn: 'Use the 311 Kiosk to dispatch DSNY HazMat & keep FDNY clearance open.',
    step3HintAr: 'استخدم كشك 311 لإرسال بلاغ إزالة المخلفات وتأمين الصنبور.',
    hazardDecision: {
      speakerEn: 'Jackson Heights Block Captain',
      speakerAr: 'مسؤول السلامة بالحي',
      questionEn:
        'You spot a leaking unlabeled solvent drum jammed against the red FDNY hydrant. What should you do?',
      questionAr:
        'لاحظت عبوة مذيبات كيميائية متسربة ملاصقة لصنبور الحريق. ماذا تفعل؟',
      choices: [
        {
          id: 'correct_photo_distance',
          labelEn: 'Document from upwind without opening drums; verify 15-ft hydrant obstruction for DSNY/FDNY.',
          labelAr: 'وثّق المخالفة من اتجاه الريح دون فتح العبوات، وسجل إعاقة صنبور الحريق لـ DSNY وFDNY.',
          isCorrect: true,
          feedbackEn:
            'Excellent! Never open unknown chemical containers or wash solvents into NYC storm drains.',
          feedbackAr:
            'ممتاز! لا تفتح أبداً عبوات كيميائية مجهولة ولا تغسلها في المصارف.',
        },
        {
          id: 'wrong_hose_drain',
          labelEn: 'Wash the leaking chemical solvent into the street sewer grate.',
          labelAr: 'اغسل المادة الكيميائية المتسربة داخل بالوعة الشارع.',
          isCorrect: false,
          feedbackEn:
            'Illegal & toxic! Flushing solvents contaminates NYC waterways and can trigger sewer vapor explosions.',
          feedbackAr:
            'خطر ومخالف! تصريف المذيبات يلوث المياه وقد يسبب انفجار أبخرة.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC 311 Agency Router',
      speakerAr: 'موجّه هيئات 311',
      questionEn: 'How should this Queens street report be prioritized?',
      questionAr: 'كيف يجب تحديد أولوية هذا البلاغ؟',
      choices: [
        {
          id: 'correct_dsny_hydrant',
          labelEn: 'Flag "Blocked Fire Hydrant + Hazardous Illegal Dumping" for Priority DSNY & FDNY clearance.',
          labelAr: 'تصنيف "إغلاق صنبور حريق + مخلفات خطرة" لإزالة عاجلة عبر DSNY وFDNY.',
          isCorrect: true,
          feedbackEn:
            'Queens Chapter Complete! Priority hydrant clearance keeps fire response times intact.',
          feedbackAr:
            'اكتمل فصل كوينز! إخلاء صنابير الحريق يحافظ على سرعة استجابة الإطفاء.',
        },
        {
          id: 'wrong_low_prio',
          labelEn: 'Submit as an ordinary missed recycling pickup.',
          labelAr: 'تقديمه كطلب عادي لعدم جمع إعادة التدوير.',
          isCorrect: false,
          feedbackEn:
            'Too low priority! Blocked hydrants and chemical drums require urgent hazard clearance.',
          feedbackAr:
            'أولوية منخفضة جداً! إغلاق صنبور الحريق والمواد الكيميائية يتطلبان استجابة عاجلة.',
        },
      ],
    },
    debriefEn:
      'Queens Chapter Mastered! You documented the chemical hazard upwind and ensured 15-foot FDNY hydrant access.',
    debriefAr:
      'أتقنت فصل كوينز! وثّقت الخطر الكيميائي بأمان وأمّنت الوصول لصنبور الحريق.',
  },

  // ================= BOROUGH 2: MANHATTAN (Levels 4-6) =================
  {
    id: 4,
    borough: 'manhattan',
    boroughLabelEn: 'Manhattan',
    boroughLabelAr: 'مانهاتن',
    badgeMissionId: 2,
    agency: 'FDNY / HPD',
    sceneTheme: 'manhattan_fire',
    streetLabel: 'E 86th St & Lexington Ave',
    titleEn: 'Apartment Smoke & Fire Evacuation',
    titleAr: 'حريق شقة سكنية وإخلاء الدخان',
    briefingEn:
      'Thick smoke is pouring from a Manhattan residential doorway. Pick up the Class ABC Fire Extinguisher, apply safe P.A.S.S. judgment, and guide tenants down the stairs—never the elevator.',
    briefingAr:
      'يتصاعد دخان كثيف من مدخل مبنى سكني في مانهاتن. التقط طفاية الحريق ABC، طبّق إجراءات الأمان، وأخلِ السكان عبر الدرج وليس المصعد.',
    toolType: 'extinguisher',
    toolLabelEn: 'Class ABC Extinguisher',
    toolLabelAr: 'طفاية حريق ABC',
    toolPos: [-6.2, 4.8],
    hazardPos: [2.8, -1.8],
    stationPos: [7.2, -5.5],
    playerStart: [-1.0, 7.2],
    hazardLabelEn: 'Active Apartment Smoke & Flames',
    hazardLabelAr: 'دخان ولهب في المدخل السكني',
    stationLabelEn: 'FDNY Pull-Box & Stair Exit',
    stationLabelAr: 'نقطة إنذار الإطفاء والدرج',
    step1HintEn: 'Grab the red Class ABC Fire Extinguisher near the lobby entrance.',
    step1HintAr: 'التقط طفاية الحريق الحمراء ABC قرب المدخل.',
    step2HintEn: 'Approach the smoke plume from a low crouched posture and press E to act.',
    step2HintAr: 'اقترب من مصدر الدخان بوضعية منخفضة واضغط E للتصرف.',
    step3HintEn: 'Move to the FDNY Pull-Box to complete stairwell evacuation & alert FDNY.',
    step3HintAr: 'اتجه إلى نقطة إنذار الإطفاء لإتمام الإخلاء واستدعاء FDNY.',
    hazardDecision: {
      speakerEn: 'Building Fire Safety Warden',
      speakerAr: 'مسؤول السلامة من الحرائق',
      questionEn:
        'A small trash-bin flare-up sits near the doorway while smoke fills the upper hallway. How do you deploy the Class ABC extinguisher?',
      questionAr:
        'هناك اشتعال محدود قرب المدخل مع تصاعد الدخان. كيف تستخدم طفاية ABC بشكل صحيح؟',
      choices: [
        {
          id: 'correct_pass',
          labelEn: 'Use P.A.S.S. (Pull, Aim at base, Squeeze, Sweep) with exit behind you—stay low under smoke.',
          labelAr: 'طبّق قاعدة P.A.S.S (اسحب، وجّه لقاعدة النار، اضغط، امسح) مع بقاء المخرج خلفك والانخفاض أسفل الدخان.',
          isCorrect: true,
          feedbackEn:
            'Spot on! Aiming at the base of the flame while keeping an unobstructed escape route behind you is textbook FDNY training.',
          feedbackAr:
            'إجابة نموذجية! التوجيه لقاعدة اللهب مع تأمين طريق الهروب خلفك هو المعيار الصحيح.',
        },
        {
          id: 'wrong_top_flames',
          labelEn: 'Spray straight into the top of the smoke cloud while blocking your own exit door.',
          labelAr: 'رش الرغوة في أعلى سحابة الدخان مع الوقوف أمام باب الخروج الوحيد.',
          isCorrect: false,
          feedbackEn:
            'Incorrect! Spraying the top of flames wastes agent and trapping yourself inside is fatal.',
          feedbackAr:
            'خطأ! الرش في أعلى اللهب لا يطفئ النار، ومحاصرة نفسك داخل الغرفة خطر قاتل.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'Upper East Side Tenant',
      speakerAr: 'أحد سكان المبنى',
      questionEn:
        'Tenants from Floor 6 ask whether to take the elevator or the enclosed fire stairwell to evacuate. What do you instruct?',
      questionAr:
        'يسأل السكان في الطابق السادس هل يستخدمون المصعد أم درج الطوارئ للإخلاء؟',
      choices: [
        {
          id: 'correct_stairs',
          labelEn: 'Use the enclosed fire STAIRS only, close doors behind you, and call 911 once outside.',
          labelAr: 'استخدم درج الطوارئ فقط، أغلق الأبواب خلفك لمنع انتشار الدخان، واتصل بـ 911 من الخارج.',
          isCorrect: true,
          feedbackEn:
            'Correct! Elevators can stall or open onto the fire floor; closed doors slow smoke spread.',
          feedbackAr:
            'صحيح تماماً! المصاعد قد تتعطل أو تنفتح على طابق الحريق، وإغلاق الأبواب يبطئ الدخان.',
        },
        {
          id: 'wrong_elevator',
          labelEn: 'Take the express elevator to get down faster.',
          labelAr: 'استخدم المصعد السريع للنزول بشكل أسرع.',
          isCorrect: false,
          feedbackEn:
            'Never use elevators during a fire! Power loss or heat-triggered sensors can trap riders inside.',
          feedbackAr:
            'ممنوع تماماً استخدام المصعد أثناء الحريق! انقطاع الكهرباء يحاصر الركاب.',
        },
      ],
    },
    debriefEn:
      'Evacuation Success! P.A.S.S. suppression and stairwell evacuation kept all tenants safe until FDNY Engine 22 arrived.',
    debriefAr:
      'نجاح الإخلاء! استخدام الطفاية بشكل صحيح والدرج الآمن حافظ على سلامة جميع السكان.',
  },
  {
    id: 5,
    borough: 'manhattan',
    boroughLabelEn: 'Manhattan',
    boroughLabelAr: 'مانهاتن',
    badgeMissionId: 2,
    agency: 'NYPD / 311',
    sceneTheme: 'manhattan_noise',
    streetLabel: 'W 46th St & 9th Ave (Hell’s Kitchen)',
    titleEn: 'Apartment Loud Noise De-Escalation',
    titleAr: 'تهدئة ضوضاء سكنية في مانهاتن',
    briefingEn:
      'Heavy bass music is shaking a Manhattan brownstone corridor past 11:30 PM. Collect your decibel meter, practice calm neighbor de-escalation first, and only log a verified 311 noise report if needed.',
    briefingAr:
      'موسيقى صاخبة تهز مبنى سكنياً في مانهاتن بعد منتصف الليل. التقط مقياس الصوت، تواصل بلباقة مع الجار أولاً، ثم وثّق بلاغ 311 إذا استمرت الضوضاء.',
    toolType: 'decibel',
    toolLabelEn: 'Acoustic Decibel Meter',
    toolLabelAr: 'مقياس مستوى الصوت',
    toolPos: [6.4, 4.5],
    hazardPos: [-2.8, -1.6],
    stationPos: [-7.2, -5.6],
    playerStart: [0.5, 7.2],
    hazardLabelEn: 'Apt 4B Neighbor (Loud Stereo)',
    hazardLabelAr: 'جار الشقة 4B (موسيقى صاخبة)',
    stationLabelEn: '311 Noise Documentation Desk',
    stationLabelAr: 'منصة توثيق بلاغ 311',
    step1HintEn: 'Pick up the Acoustic Decibel Meter on the east sidewalk.',
    step1HintAr: 'التقط مقياس الصوت من الرصيف الشرقي.',
    step2HintEn: 'Walk up to the Apt 4B doorway to talk calmly with your neighbor.',
    step2HintAr: 'اقترب من مدخل الشقة 4B للحوار الهادئ مع الجار.',
    step3HintEn: 'Proceed to the 311 Desk to finalize your respectful civic noise protocol.',
    step3HintAr: 'اتجه لمنصة 311 لإكمال بروتوكول التوثيق المدني.',
    hazardDecision: {
      speakerEn: 'Neighbor in Apt 4B',
      speakerAr: 'الجار في الشقة 4B',
      questionEn:
        'Your neighbor opens the door holding a speaker remote, unaware the bass carries through the walls. How do you open the conversation?',
      questionAr:
        'فتح الجار الباب وهو لا يدرك مدى ارتفاع الصوت عبر الجدران. كيف تبدأ الحديث؟',
      choices: [
        {
          id: 'correct_polite',
          labelEn: '"Hi neighbor, I live next door—it’s past 11:30 PM and the bass is shaking our bedroom. Could we lower it a bit?"',
          labelAr: '"مرحباً جاري، الوقت تجاوز 11:30 مساءً والصوت مرتفع جداً في غرفتنا، هل يمكنك خفضه قليلاً من فضلك؟"',
          isCorrect: true,
          feedbackEn:
            'Great de-escalation! Over 60% of residential NYC noise disputes resolve peacefully without tying up NYPD patrol units.',
          feedbackAr:
            'تهدئة ممتازة! أغلب خلافات الضوضاء السكنية تُحل ودياً دون إشغال دوريات الشرطة.',
        },
        {
          id: 'wrong_threaten',
          labelEn: 'Bang aggressively on the door and shout that you are getting them evicted tonight.',
          labelAr: 'اطرق الباب بعنف واهدده بالطرد من الشقة الليلة.',
          isCorrect: false,
          feedbackEn:
            'Escalates conflict! Hostile confrontation turns simple noise issues into unsafe disputes.',
          feedbackAr:
            'يزيد التوتر! الأسلوب العدائي يحول مشكلة بسيطة إلى نزاع غير آمن.',
        },
        {
          id: 'wrong_cut_breaker',
          labelEn: 'Walk to the basement and cut off their apartment electrical breaker.',
          labelAr: 'انزل للقبو واقطع قاطع الكهرباء عن شقتهم.',
          isCorrect: false,
          feedbackEn:
            'Unsafe & unlawful! Tampering with building electrical panels can endanger medical devices.',
          feedbackAr:
            'تصرف غير قانوني وخطر! العبث بلوحات الكهرباء قد يضر بأجهزة طبية منزلية.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC 311 Residential Noise Guide',
      speakerAr: 'دليل 311 للضوضاء السكنية',
      questionEn:
        'If loud music resumes repeatedly at 2:00 AM after a polite request, what is the proper non-emergency civic channel?',
      questionAr:
        'إذا عادت الضوضاء الصاخبة الساعة 2 فجراً بعد الحديث الودي، ما هي القناة الصحيحة؟',
      choices: [
        {
          id: 'correct_311_log',
          labelEn: 'Log a factual NYC 311 Noise – Residential report with time, unit, and building access notes (never 911).',
          labelAr: 'تسجيل بلاغ 311 للضوضاء السكنية بالوقت ورقم الشقة بدقة (دون إشغال 911).',
          isCorrect: true,
          feedbackEn:
            'Correct! Keeping 911 clear for life-safety emergencies while logging structured 311 tickets helps NYPD prioritize fairly.',
          feedbackAr:
            'صحيح! إبقاء 911 للطوارئ المهددة للحياة وتوثيق الضوضاء عبر 311 هو المسار السليم.',
        },
        {
          id: 'wrong_911_noise',
          labelEn: 'Call 911 five times in a row for loud stereo music.',
          labelAr: 'الاتصال بـ 911 خمس مرات متتالية بسبب الموسيقى.',
          isCorrect: false,
          feedbackEn:
            'Misuse of 911! Non-violent noise complaints belong on NYC 311.',
          feedbackAr:
            'إساءة استخدام لخط 911! بلاغات الضوضاء غير العنيفة مكانها 311.',
        },
      ],
    },
    debriefEn:
      'De-Escalation Certified! Calm neighbor communication resolved the issue peacefully while reserving 911 for emergencies.',
    debriefAr:
      'تمت الشهادة! التواصل الهادئ حل المشكلة وحافظ على خطوط الطوارئ متاحة.',
  },
  {
    id: 6,
    borough: 'manhattan',
    boroughLabelEn: 'Manhattan',
    boroughLabelAr: 'مانهاتن',
    badgeMissionId: 2,
    agency: 'NYC DOT / NYPD',
    sceneTheme: 'manhattan_bikelane',
    streetLabel: '2nd Ave & E 34th St',
    titleEn: 'Blocked Bike Lane & Blind-Spot Hazard',
    titleAr: 'مسار دراجات مغلق وخطر النقطة العمياء',
    briefingEn:
      'A double-parked delivery truck is blocking Manhattan’s protected green bike lane, forcing cyclists into speeding avenue lanes. Grab the hi-vis safety flag, guide the cyclist safely, and log an Illegal Parking 311 report.',
    briefingAr:
      'شاحنة توصيل متوقفة بشكل مزدوج تغلق مسار الدراجات المحمي في مانهاتن. التقط علم التحذير العاكس، وجّه راكب الدراجة بأمان، وسجل بلاغ وقوف مخالف.',
    toolType: 'flag',
    toolLabelEn: 'Hi-Vis Crossing Flag',
    toolLabelAr: 'علم إرشاد عاكس',
    toolPos: [-6.4, 4.4],
    hazardPos: [2.2, -1.0],
    stationPos: [7.4, -5.6],
    playerStart: [-1.2, 7.2],
    hazardLabelEn: 'Double-Parked Truck in Bike Lane',
    hazardLabelAr: 'شاحنة تغلق مسار الدراجات',
    stationLabelEn: 'DOT / NYPD 311 Kiosk',
    stationLabelAr: 'نقطة بلاغ DOT / 311',
    step1HintEn: 'Grab the Hi-Vis Crossing Flag on the west curb.',
    step1HintAr: 'التقط علم الإرشاد العاكس من الرصيف الغربي.',
    step2HintEn: 'Approach the blocked green bike lane to warn the oncoming cyclist.',
    step2HintAr: 'اقترب من مسار الدراجات الأخضر لتحذير راكب الدراجة القادم.',
    step3HintEn: 'Submit the verified Illegal Parking report at the 311 Kiosk.',
    step3HintAr: 'سجل بلاغ الوقوف المخالف في كشك 311.',
    hazardDecision: {
      speakerEn: 'Midtown Commuter Cyclist',
      speakerAr: 'راكب دراجة في مانهاتن',
      questionEn:
        'A commuter cyclist is about to swerve blindly around the box truck into moving taxi traffic. What is the safest guidance?',
      questionAr:
        'راكب دراجة على وشك الانحراف فجأة حول الشاحنة نحو سيارات الأجرة المسرعة. كيف توجهه؟',
      choices: [
        {
          id: 'correct_pause_check',
          labelEn: 'Signal the cyclist to slow and dismount onto the sidewalk apron until traffic clears, keeping out of the truck blind spot.',
          labelAr: 'أشر لراكب الدراجة بالتوقف والعبور بأمان عبر الرصيف بعيداً عن النقطة العمياء للشاحنة.',
          isCorrect: true,
          feedbackEn:
            'Life-saving call! Avoiding sudden merges into avenue blind spots prevents Vision Zero collisions.',
          feedbackAr:
            'قرار منقذ للحياة! تجنب الاندفاع المفاجئ داخل النقطة العمياء يمنع حوادث السير.',
        },
        {
          id: 'wrong_wave_fast',
          labelEn: 'Tell them to sprint between two moving yellow cabs at full speed.',
          labelAr: 'اطلب منه الاندفاع بسرعة بين سيارتي أجرة متحركتين.',
          isCorrect: false,
          feedbackEn:
            'Extremely dangerous! Never wave cyclists into active multi-lane traffic.',
          feedbackAr:
            'خطر بالغ! لا توجه راكبي الدراجات أبداً وسط مسارات السيارات المسرعة.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC Vision Zero 311 Portal',
      speakerAr: 'بوابة رؤية صفر 311',
      questionEn:
        'What evidence makes a Manhattan Bike Lane Obstruction 311 ticket actionable?',
      questionAr: 'ما البيانات التي تجعل بلاغ إغلاق مسار الدراجات قابلاً للتنفيذ الفوري؟',
      choices: [
        {
          id: 'correct_photo_cross',
          labelEn: 'Exact cross-street, vehicle description/plate, and timestamped photo from the sidewalk.',
          labelAr: 'التقاطع الدقيق، وصف/لوحة المركبة، وصورة موثقة بالوقت من على الرصيف الآمن.',
          isCorrect: true,
          feedbackEn:
            'Manhattan Chapter Complete! Structured location & photo data powers DOT protected-lane enforcement.',
          feedbackAr:
            'اكتمل فصل مانهاتن! التوثيق الدقيق من الرصيف يدعم إنفاذ سلامة الطرق.',
        },
        {
          id: 'wrong_argue',
          labelEn: 'Block the truck bumper with your body until police arrive.',
          labelAr: 'قف أمام مقدمة الشاحنة بجسدك حتى تصل الشرطة.',
          isCorrect: false,
          feedbackEn:
            'Never put yourself in front of a commercial vehicle! Document safely from the curb.',
          feedbackAr:
            'لا تقف أبداً أمام مركبة ثقيلة! وثّق المخالفة بأمان من فوق الرصيف.',
        },
      ],
    },
    debriefEn:
      'Manhattan Chapter Mastered! You prevented a blind-spot collision and logged an actionable Vision Zero bike-lane ticket.',
    debriefAr:
      'أتقنت فصل مانهاتن! منعت حادث تصادم وسجلت بلاغ سلامة طرق مكتمل البيانات.',
  },

  // ================= BOROUGH 3: BROOKLYN (Levels 7-9) =================
  {
    id: 7,
    borough: 'brooklyn',
    boroughLabelEn: 'Brooklyn',
    boroughLabelAr: 'بروكلين',
    badgeMissionId: 3,
    agency: 'ConEd Gas / FDNY',
    sceneTheme: 'brooklyn_gas',
    streetLabel: 'Bergen St & 5th Ave (Park Slope)',
    titleEn: 'Brownstone Gas Leak & Zero-Spark Rule',
    titleAr: 'تسرب غاز في مبنى سكني وقاعدة منع الشرر',
    briefingEn:
      'A sharp rotten-egg mercaptan odor is rising from a Brooklyn brownstone cellar. Grab the gas detector sensor, enforce the zero-spark evacuation rule, and call 911 + ConEd from upwind.',
    briefingAr:
      'رائحة غاز قوية تتصاعد من قبو مبنى في بروكلين. التقط مستشعر الغاز، طبّق قاعدة منع أي شرارة كهربائية، أخلِ السكان، وأبلغ الطوارئ من مسافة آمنة.',
    toolType: 'sensor',
    toolLabelEn: 'Portable Gas Sensor',
    toolLabelAr: 'مستشعر غاز محمول',
    toolPos: [-6.5, 4.6],
    hazardPos: [3.0, -1.6],
    stationPos: [-7.5, -5.8],
    playerStart: [-0.6, 7.2],
    hazardLabelEn: 'Mercaptan Gas Plume (Cellar)',
    hazardLabelAr: 'تسرب غاز من قبو المبنى',
    stationLabelEn: 'Upwind 911 / Gas Emergency Box',
    stationLabelAr: 'نقطة بلاغ طوارئ الغاز',
    step1HintEn: 'Pick up the Portable Gas Sensor on the west stoop.',
    step1HintAr: 'التقط مستشعر الغاز المحمول قرب الدرج الغربي.',
    step2HintEn: 'Approach the cellar entrance upwind to alert residents safely.',
    step2HintAr: 'اقترب من مدخل القبو بعكس اتجاه الغاز لتحذير السكان.',
    step3HintEn: 'Move to the Upwind Emergency Box far from the building to call 911 & ConEd.',
    step3HintAr: 'ابتعد إلى نقطة الطوارئ عكس اتجاه الريح للاتصال بـ 911 وطوارئ الغاز.',
    hazardDecision: {
      speakerEn: 'Brownstone Resident',
      speakerAr: 'أحد سكان المبنى',
      questionEn:
        'A resident says "It’s dark in the basement, let me flip the hallway light switch and ring the neighbor’s buzzer." How do you respond?',
      questionAr:
        'يقول أحد السكان: "القبو مظلم، سأضغط مفتاح الإضاءة وأرن الجرس لتحذير الجيران". بماذا ترد؟',
      choices: [
        {
          id: 'correct_no_spark',
          labelEn: 'STOP! Flipping switches, buzzers, or phones indoors can create an ignition spark. Leave doors open and exit upwind immediately.',
          labelAr: 'توقف فوراً! مفاتيح الكهرباء والأجراس والهواتف داخل المبنى تُصدر شرارة قد تسبب انفجاراً. أخلِ المبنى فوراً للخارج.',
          isCorrect: true,
          feedbackEn:
            'Critical save! Even a tiny switch arc can ignite accumulated natural gas.',
          feedbackAr:
            'إنقاذ حاسم! حتى شرارة مفتاح إضاءة صغيرة قد تشعل الغاز المتجمع.',
        },
        {
          id: 'wrong_light_switch',
          labelEn: 'Turn on the basement lights and an electric box fan to blow the smell out.',
          labelAr: 'شغّل إضاءة القبو ومروحة كهربائية لطرد الرائحة.',
          isCorrect: false,
          feedbackEn:
            'Explosion hazard! Electric motors and switches ignite gas vapors instantly.',
          feedbackAr:
            'خطر انفجار فوري! المراوح الكهربائية والمفاتيح تشعل أبخرة الغاز.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'FDNY Gas Leak Protocol',
      speakerAr: 'بروتوكول إطفاء نيويورك للغاز',
      questionEn:
        'Where should you place the emergency 911 & ConEd Gas call?',
      questionAr: 'من أين يجب إجراء اتصال الطوارئ بـ 911 وشركة الغاز؟',
      choices: [
        {
          id: 'correct_outside_upwind',
          labelEn: 'From outdoors, at least half a block upwind, keeping all residents outside until FDNY clears the building.',
          labelAr: 'من الخارج، على مسافة آمنة عكس اتجاه الريح، مع منع عودة السكان حتى تصريح FDNY.',
          isCorrect: true,
          feedbackEn:
            'Verified! Calling from a safe outdoor distance eliminates indoor spark risks.',
          feedbackAr:
            'ممتاز! الاتصال من خارج المبنى يمنع تماماً أي مصدر إشعال داخلي.',
        },
        {
          id: 'wrong_inside_phone',
          labelEn: 'Stand inside the cellar next to the gas meter while dialing.',
          labelAr: 'قف داخل القبو بجانب عداد الغاز أثناء الاتصال.',
          isCorrect: false,
          feedbackEn:
            'Never linger inside a gas-filled space! Evacuate first, call from outside.',
          feedbackAr:
            'لا تبقَ أبداً داخل مكان فيه تسرب غاز! أخلِ أولاً ثم اتصل من الخارج.',
        },
      ],
    },
    debriefEn:
      'Gas Leak Contained! Zero-spark discipline and upwind evacuation protected the entire Park Slope block.',
    debriefAr:
      'تم احتواء تسرب الغاز! الالتزام بمنع الشرر والإخلاء الآمن حمى المبنى بالكامل.',
  },
  {
    id: 8,
    borough: 'brooklyn',
    boroughLabelEn: 'Brooklyn',
    boroughLabelAr: 'بروكلين',
    badgeMissionId: 3,
    agency: 'NYC DEP',
    sceneTheme: 'brooklyn_watermain',
    streetLabel: 'Atlantic Ave & Flatbush Ave',
    titleEn: 'Burst Water Main & Roadway Sinkhole',
    titleAr: 'انفجار خط مياه رئيسي وهبوط أرضي',
    briefingEn:
      'A pressurized cast-iron water main ruptured beneath Atlantic Avenue, undermining the asphalt. Grab safety cones, establish a 25-foot collapse setback, and trigger NYC DEP emergency valve shutoff.',
    briefingAr:
      'انفجر خط مياه رئيسي تحت شارع أتلانتيك في بروكلين مما تسبب في هبوط الأسفلت. التقط الأقماع، أمّن مسافة 8 أمتار حول الهبوط، وأبلغ هيئة المياه لإغلاق الصمام.',
    toolType: 'cones',
    toolLabelEn: 'Heavy Street Barricades',
    toolLabelAr: 'حواجز طريق عاكسة',
    toolPos: [6.6, 5.0],
    hazardPos: [-1.2, -1.5],
    stationPos: [7.4, -5.6],
    playerStart: [0.8, 7.4],
    hazardLabelEn: 'Water Main Geyser & Sinkhole',
    hazardLabelAr: 'انفجار خط مياه وهبوط أسفلتي',
    stationLabelEn: 'DEP Emergency Valve Dispatch',
    stationLabelAr: 'محطة بلاغ طوارئ DEP',
    step1HintEn: 'Collect the Heavy Street Barricades from the east sidewalk.',
    step1HintAr: 'التقط حواجز الطريق من الرصيف الشرقي.',
    step2HintEn: 'Set the collapse perimeter safely back from the cracked asphalt.',
    step2HintAr: 'ضع الحواجز على مسافة آمنة بعيداً عن تشقق الأسفلت.',
    step3HintEn: 'Use the DEP Dispatch Terminal to request emergency main shutoff.',
    step3HintAr: 'استخدم محطة DEP لطلب إغلاق صمام المياه الرئيسي.',
    hazardDecision: {
      speakerEn: 'Brooklyn Pedestrian Crowd',
      speakerAr: 'مجموعة من المارة في بروكلين',
      questionEn:
        'Curiosity seekers are standing on dry-looking asphalt just 3 feet from the rushing water geyser to film videos. What is the hidden danger?',
      questionAr:
        'يقف فضوليون على أسفلت يبدو جافاً على بُعد متر واحد من نافورة المياه لتصوير فيديو. ما الخطر الخفي؟',
      choices: [
        {
          id: 'correct_undermined',
          labelEn: 'Subsurface soil has already washed away—the dry crust can collapse without warning. Push crowd 25ft back onto solid sidewalk.',
          labelAr: 'التربة تحت الأسفلت جرفتها المياه وقد ينهار فجأة! أبعد الجميع 8 أمتار نحو الرصيف الصلب.',
          isCorrect: true,
          feedbackEn:
            'Right! Pressurized mains carve hollow voids far wider than the visible surface crack.',
          feedbackAr:
            'صحيح! المياه المضغوطة تحفر تجاويف واسعة تحت الأسفلت قبل انهياره.',
        },
        {
          id: 'wrong_stand_edge',
          labelEn: 'Let them stay as long as their shoes stay dry.',
          labelAr: 'اتركهم يصورون طالما أن أحذيتهم لا تبتل.',
          isCorrect: false,
          feedbackEn:
            'Dangerous assumption! Dry surface pavement over a washed-out void collapses suddenly.',
          feedbackAr:
            'افتراض خطير! الطبقة السطحية الجافة فوق التجويف المائي تنهار فجأة.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'DEP Water Operations Desk',
      speakerAr: 'غرفة عمليات مياه نيويورك',
      questionEn:
        'Which details help DEP isolate the ruptured main fastest?',
      questionAr: 'ما التفاصيل التي تساعد فرق DEP على إغلاق الخط المكسور بأسرع وقت؟',
      choices: [
        {
          id: 'correct_dep_valve',
          labelEn: 'Exact intersection, active roadway buckling/sinkhole warning, and nearby basement flood risk.',
          labelAr: 'التقاطع الدقيق، تحذير هبوط الأسفلت، ومخاطر تسرب المياه للأقبية المجاورة.',
          isCorrect: true,
          feedbackEn:
            'Dispatched! DEP valve crews and DOT roadway engineers are rolling to Atlantic Ave.',
          feedbackAr:
            'تم الإرسال! فرق إغلاق الصمامات وهندسة الطرق في طريقها للموقع.',
        },
        {
          id: 'wrong_wait_morning',
          labelEn: 'Wait until morning rush hour to see if the water stops on its own.',
          labelAr: 'انتظر حتى الصباح لترى إن كانت المياه ستتوقف وحدها.',
          isCorrect: false,
          feedbackEn:
            'Water mains never self-seal; delay causes massive sinkholes and subway flooding.',
          feedbackAr:
            'خطوط المياه لا تُغلق تلقائياً؛ التأخير يسبب انهيارات واسعة وغرق الأنفاق.',
        },
      ],
    },
    debriefEn:
      'Sinkhole Zone Protected! Your 25-foot setback kept pedestrians safe while DEP shut down the ruptured main.',
    debriefAr:
      'تم تأمين منطقة الهبوط! مسافة الأمان حمت المارة حتى أغلقت فرق المياه الخط.',
  },
  {
    id: 9,
    borough: 'brooklyn',
    boroughLabelEn: 'Brooklyn',
    boroughLabelAr: 'بروكلين',
    badgeMissionId: 3,
    agency: 'NYC DPR',
    sceneTheme: 'brooklyn_park',
    streetLabel: 'Prospect Park West & 9th St',
    titleEn: 'Storm-Damaged Park Tree & Playground',
    titleAr: 'فرع شجرة متصدع فوق ملعب حديقة',
    briefingEn:
      'High gusts cracked a massive oak limb right over a Brooklyn playground swing set. Pick up caution perimeter tape, clear families from the drop zone, and log a NYC Parks (DPR) Priority 1 Tree Emergency.',
    briefingAr:
      'تسببت الرياح القوية في تصدّع فرع شجرة ضخم فوق أرجوحة أطفال في حديقة بروكلين. التقط شريط التحذير، أخلِ العائلات من نطاق السقوط، وأبلغ هيئة الحدائق.',
    toolType: 'tape',
    toolLabelEn: 'Caution Perimeter Tape',
    toolLabelAr: 'شريط تحذير أصفر',
    toolPos: [-6.5, 4.2],
    hazardPos: [2.6, -1.6],
    stationPos: [-7.2, -5.6],
    playerStart: [-0.8, 7.2],
    hazardLabelEn: 'Splintered Oak Limb Over Swings',
    hazardLabelAr: 'فرع شجرة متصدع فوق الألعاب',
    stationLabelEn: 'NYC Parks (DPR) 311 Post',
    stationLabelAr: 'نقطة بلاغ هيئة الحدائق',
    step1HintEn: 'Grab the yellow Caution Perimeter Tape near the park bench.',
    step1HintAr: 'التقط شريط التحذير الأصفر قرب مقعد الحديقة.',
    step2HintEn: 'Cordon off the playground swing drop zone beneath the cracked oak limb.',
    step2HintAr: 'طوّق منطقة الأرجوحة أسفل الفرع المتصدع.',
    step3HintEn: 'Log a Priority 1 Park Tree Hazard at the DPR 311 Post.',
    step3HintAr: 'سجل بلاغ خطر شجرة عاجل لدى نقطة هيئة الحدائق.',
    hazardDecision: {
      speakerEn: 'Playground Parent',
      speakerAr: 'أحد أولياء الأمور بالحديقة',
      questionEn:
        'A parent offers to tug the hanging branch down with a jump rope so kids can keep playing. What do you advise?',
      questionAr:
        'يعرض أحد الآباء سحب الفرع المعلق بحبل لإسقاطه حتى يواصل الأطفال اللعب. بم تنصحه؟',
      choices: [
        {
          id: 'correct_cordon',
          labelEn: 'Never pull a hanging limb! Tensioned wood snaps unpredictably. Tape off 1.5x the branch height and move families clear.',
          labelAr: 'ممنوع سحب الفرع المتصدع! الخشب المشدود يسقط بشكل غير متوقع. طوّق المساحة بالكامل وأبعد العائلات.',
          isCorrect: true,
          feedbackEn:
            'Textbook forestry safety! Trained DPR arborists use bucket trucks and rigging to remove hangers safely.',
          feedbackAr:
            'إجراء سليم! إزالة الفروع الضخمة تتطلب معدات متخصصة من فرق الحدائق.',
        },
        {
          id: 'wrong_tug',
          labelEn: 'Help pull the hanging limb down together with the rope.',
          labelAr: 'ساعده في سحب الفرع للأسفل بالحبل.',
          isCorrect: false,
          feedbackEn:
            'Severe injury risk! Overhead limbs weigh hundreds of pounds and kick back when freed.',
          feedbackAr:
            'خطر إصابة بالغة! الفروع العلوية تزن مئات الكيلوغرامات وترتد بعنف.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC Parks Forestry Dispatch',
      speakerAr: 'وحدة التشجير بهيئة الحدائق',
      questionEn:
        'What classifies this tree report as DPR Priority 1 Emergency?',
      questionAr: 'ما الذي يجعل هذا البلاغ ضمن الأولوية القصوى لهيئة الحدائق؟',
      choices: [
        {
          id: 'correct_dpr_p1',
          labelEn: 'Active hanging limb directly over an occupied public playground (tag park entrance & nearest lamppost number).',
          labelAr: 'فرع معلق آيل للسقوط مباشرة فوق منطقة ألعاب أطفال (مع رقم أقرب عمود إنارة ومدخل الحديقة).',
          isCorrect: true,
          feedbackEn:
            'Brooklyn Chapter Complete! Lamppost IDs let DPR Forestry pinpoint exact park trees immediately.',
          feedbackAr:
            'اكتمل فصل بروكلين! رقم عمود الإنارة يساعد فرق الحدائق في الوصول الفوري للشجرة.',
        },
        {
          id: 'wrong_leaf',
          labelEn: 'Log it as seasonal fallen leaf cleanup.',
          labelAr: 'تسجيله كطلب تنظيف أوراق شجر موسمي.',
          isCorrect: false,
          feedbackEn:
            'Incorrect! A cracked overhead limb is a life-safety forestry hazard.',
          feedbackAr:
            'خطأ! الفرع المتصدع فوق الملعب خطر جسيم وليس مجرد أوراق شجر.',
        },
      ],
    },
    debriefEn:
      'Brooklyn Chapter Mastered! You cleared the playground drop zone and pinpointed the oak tree using park lamppost coordinates.',
    debriefAr:
      'أتقنت فصل بروكلين! أمنت منطقة الألعاب وبلغت بدقة عن الشجرة الخطرة.',
  },

  // ================= BOROUGH 4: THE BRONX (Levels 10-12) =================
  {
    id: 10,
    borough: 'bronx',
    boroughLabelEn: 'The Bronx',
    boroughLabelAr: 'برونكس',
    badgeMissionId: 4,
    agency: 'NYC HPD / FDNY',
    sceneTheme: 'bronx_heat',
    streetLabel: 'Grand Concourse & E 161st St',
    titleEn: 'Winter Heat Outage & Space Heater Safety',
    titleAr: 'انقطاع التدفئة وسلامة المدافئ الكهربائية',
    briefingEn:
      'During a Bronx cold snap, a residential building dropped below NYC’s legal 68°F daytime heat standard. Grab the infrared thermometer, prevent unsafe space heater/oven practices, and file an HPD Heat 311 violation.',
    briefingAr:
      'انقطعت التدفئة في مبنى سكني ببرونكس أثناء موجة برد قارس. التقط مقياس الحرارة، وجّه السكان للسلامة من حرائق المدافئ والأفران، وسجل مخالفة تدفئة لـ HPD.',
    toolType: 'thermometer',
    toolLabelEn: 'Digital Heat Thermometer',
    toolLabelAr: 'مقياس حرارة رقمي',
    toolPos: [-6.4, 4.6],
    hazardPos: [2.8, -1.5],
    stationPos: [7.2, -5.6],
    playerStart: [-1.0, 7.2],
    hazardLabelEn: 'Unsafe Space Heater Setup',
    hazardLabelAr: 'مدفأة كهربائية قريبة من الستائر',
    stationLabelEn: 'HPD 311 Tenant Rights Kiosk',
    stationLabelAr: 'نقطة بلاغ HPD للتدفئة',
    step1HintEn: 'Pick up the Digital Heat Thermometer on the west curb.',
    step1HintAr: 'التقط مقياس الحرارة الرقمي من الرصيف الغربي.',
    step2HintEn: 'Inspect the apartment entrance where a space heater sits near fabric curtains.',
    step2HintAr: 'افحص مدخل الشقة حيث وُضعت مدفأة قرب الستائر.',
    step3HintEn: 'File the verified HPD Heat & Hot Water 311 complaint at the kiosk.',
    step3HintAr: 'سجل بلاغ انقطاع التدفئة لدى نقطة HPD.',
    hazardDecision: {
      speakerEn: 'Grand Concourse Tenant',
      speakerAr: 'ساكن في شارع غراند كونكورس',
      questionEn:
        'A tenant plugged a space heater into a power strip next to curtains and asks if turning on the gas oven door helps warm the apartment. What is safe?',
      questionAr:
        'وصّل أحد السكان مدفأة كهربائية بمشترك قرب الستائر ويسأل عن فتح فرن الغاز للتدفئة. ما الإجراء الآمن؟',
      choices: [
        {
          id: 'correct_3ft_wall',
          labelEn: 'Plug heater directly into wall outlet, keep 3 feet clear of fabrics, and NEVER use a gas stove/oven for heat (CO & fire risk).',
          labelAr: 'وصّل المدفأة مباشرة بمقبس الحائط مع مسافة متر عن الستائر، وممنوع تماماً استخدام فرن الغاز للتدفئة.',
          isCorrect: true,
          feedbackEn:
            'Vital FDNY guidance! Power strips overheat and gas ovens emit deadly carbon monoxide.',
          feedbackAr:
            'توجيه منقذ للحياة! المشتركات تذوب من الحمل العالي وأفران الغاز تنتج أول أكسيد الكربون القاتل.',
        },
        {
          id: 'wrong_oven',
          labelEn: 'Crack the gas oven open slightly—it warms the kitchen fast.',
          labelAr: 'افتح باب فرن الغاز قليلاً لتدفئة المطبخ بسرعة.',
          isCorrect: false,
          feedbackEn:
            'Deadly mistake! Using ovens for heat causes lethal carbon monoxide buildup and apartment fires.',
          feedbackAr:
            'خطأ قاتل! استخدام الفرن للتدفئة يسبب التسمم بأول أكسيد الكربون والحرائق.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'NYC HPD Heat Season Enforcement',
      speakerAr: 'رقابة التدفئة بهيئة الإسكان HPD',
      questionEn:
        'Indoor temp reads 54°F at 2 PM while outdoor temp is 31°F. What NYC Heat Season action applies?',
      questionAr:
        'الحرارة الداخلية 54°F نهاراً والخارجية 31°F. ما إجراء موسم التدفئة في نيويورك؟',
      choices: [
        {
          id: 'correct_hpd_311',
          labelEn: 'Log an HPD Heat & Hot Water 311 complaint (legal minimum is 68°F daytime) and encourage neighbors to file so HPD escalates.',
          labelAr: 'تسجيل بلاغ HPD للتدفئة (الحد القانوني 68°F نهاراً) وتوثيق الشكاوى المتعددة لتسريع التفتيش.',
          isCorrect: true,
          feedbackEn:
            'Correct! Multiple verified building complaints fast-track HPD emergency inspectors and repairs.',
          feedbackAr:
            'صحيح! البلاغات الموثقة تسرّع إرسال مفتشي الإسكان وإلزام المالك بالإصلاح.',
        },
        {
          id: 'wrong_no_rule',
          labelEn: 'Do nothing because landlords only provide heat below 0°F.',
          labelAr: 'لا تفعل شيئاً لأن التدفئة غير إلزامية.',
          isCorrect: false,
          feedbackEn:
            'False! From Oct 1 to May 31, NYC landlords must keep indoor heat at least 68°F during the day when outside is under 55°F.',
          feedbackAr:
            'غير صحيح! قانون نيويورك يُلزم بتوفير تدفئة لا تقل عن 68°F نهاراً خلال موسم الشتاء.',
        },
      ],
    },
    debriefEn:
      'Tenant Safety Secured! You prevented a heater/CO tragedy and logged an enforceable HPD Heat Season inspection.',
    debriefAr:
      'تمت حماية السكان! منعت خطر الحريق والتسمم وفعّلت تفتيش هيئة الإسكان.',
  },
  {
    id: 11,
    borough: 'bronx',
    boroughLabelEn: 'The Bronx',
    boroughLabelAr: 'برونكس',
    badgeMissionId: 4,
    agency: 'FDNY / HPD',
    sceneTheme: 'bronx_co',
    streetLabel: 'Fordham Rd & Jerome Ave',
    titleEn: 'Carbon Monoxide Alarm Evacuation',
    titleAr: 'إنذار أول أكسيد الكربون وإخلاء المبنى',
    briefingEn:
      'A 4-beep Carbon Monoxide detector is blaring in a Fordham Road lobby while residents complain of sudden headaches and dizziness. Grab the megaphone, evacuate everyone to fresh air, and call FDNY 911.',
    briefingAr:
      'يدوي إنذار أول أكسيد الكربون في بهو مبنى ببرونكس مع شعور السكان بالصداع والدوار. التقط مكبر الصوت، أخلِ الجميع للهواء الطلق فوراً، واستدعِ الإطفاء.',
    toolType: 'megaphone',
    toolLabelEn: 'Emergency Megaphone',
    toolLabelAr: 'مكبر صوت طوارئ',
    toolPos: [6.4, 4.6],
    hazardPos: [-2.6, -1.6],
    stationPos: [-7.4, -5.6],
    playerStart: [0.6, 7.2],
    hazardLabelEn: 'Active 4-Beep CO Alarm Zone',
    hazardLabelAr: 'منطقة إنذار أول أكسيد الكربون',
    stationLabelEn: 'Fresh-Air 911 Staging Point',
    stationLabelAr: 'نقطة تجمع الهواء الطلق 911',
    step1HintEn: 'Pick up the Emergency Megaphone on the east sidewalk.',
    step1HintAr: 'التقط مكبر الصوت من الرصيف الشرقي.',
    step2HintEn: 'Approach the lobby entrance to direct dizzy residents outside immediately.',
    step2HintAr: 'اقترب من مدخل البهو لتوجيه السكان للخروج للهواء الطلق فوراً.',
    step3HintEn: 'Report symptoms and building floor count to FDNY at the outdoor 911 staging point.',
    step3HintAr: 'أبلغ الإطفاء بالأعراض وعدد السكان من نقطة التجمع الخارجية.',
    hazardDecision: {
      speakerEn: 'Building Superintendent',
      speakerAr: 'مشرف المبنى',
      questionEn:
        'Someone says "I don’t smell smoke or gas—maybe the CO alarm battery is just acting up, let’s unplug it." What do you do?',
      questionAr:
        'يقول أحدهم: "لا توجد رائحة دخان أو غاز، ربما البطارية تالفة، دعنا نفصل الجهاز". ماذا تفعل؟',
      choices: [
        {
          id: 'correct_evacuate_co',
          labelEn: 'Carbon monoxide is invisible and odorless! Treat every alarm + headache symptoms as lethal—evacuate all floors to fresh air now.',
          labelAr: 'أول أكسيد الكربون عديم اللون والرائحة! تعامل مع الإنذار والصداع كخطر قاتل وأخلِ الجميع للهواء الطلق فوراً.',
          isCorrect: true,
          feedbackEn:
            'Correct! CO gives zero smell warning; headaches and nausea mean toxic exposure is already occurring.',
          feedbackAr:
            'صحيح تماماً! أول أكسيد الكربون لا رائحة له، والصداع يعني بدء التسمم بالفعل.',
        },
        {
          id: 'wrong_unplug',
          labelEn: 'Remove the battery so tenants can go back to sleep.',
          labelAr: 'انزع البطارية حتى يعود السكان للنوم.',
          isCorrect: false,
          feedbackEn:
            'Fatal error! Silencing a CO alarm during a boiler leak leads to unconsciousness and death.',
          feedbackAr:
            'خطأ قاتل! إسكات إنذار CO أثناء تسرب المرجل يؤدي لفقدان الوعي والوفاة.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'FDNY HazMat Dispatcher',
      speakerAr: 'موجّه وحدة المواد الخطرة بالإطفاء',
      questionEn:
        'Residents are safe outdoors. When may anyone re-enter the apartment building?',
      questionAr: 'أصبح السكان بأمان في الخارج. متى يُسمح بالعودة لدخول المبنى؟',
      choices: [
        {
          id: 'correct_fdny_clear',
          labelEn: 'Only after FDNY tests every floor with calibrated CO meters and declares zero ppm clearance.',
          labelAr: 'فقط بعد فحص فرق FDNY لجميع الطوابق بأجهزة قياس معايرة وإعلان خلو المبنى تماماً من الغاز.',
          isCorrect: true,
          feedbackEn:
            'Confirmed! Never re-enter until FDNY vents the boiler source and confirms safe readings.',
          feedbackAr:
            'مؤكد! يمنع الدخول حتى تهوية مصدر التسرب وتأكيد القراءات الآمنة من الإطفاء.',
        },
        {
          id: 'wrong_5min',
          labelEn: 'After waiting 5 minutes once the alarm gets quieter.',
          labelAr: 'بعد الانتظار 5 دقائق فقط.',
          isCorrect: false,
          feedbackEn:
            'Unsafe! Faulty boilers continuously pump CO until shut off and cleared by FDNY.',
          feedbackAr:
            'غير آمن! المراجل المعطلة تستمر في ضخ الغاز حتى إيقافها وتطهير المكان.',
        },
      ],
    },
    debriefEn:
      'Zero Casualties! Your rapid fresh-air evacuation saved residents from a silent boiler CO leak.',
    debriefAr:
      'صفر إصابات! الإخلاء السريع للهواء الطلق أنقذ السكان من التسمم الصامت.',
  },
  {
    id: 12,
    borough: 'bronx',
    boroughLabelEn: 'The Bronx',
    boroughLabelAr: 'برونكس',
    badgeMissionId: 4,
    agency: 'NYC 311 Command',
    sceneTheme: 'bronx_finale',
    streetLabel: 'E 149th St & Third Ave (The Hub)',
    titleEn: 'City Pulse Finale: Multi-Hazard Triage & 200m Merger',
    titleAr: 'المهمة النهائية: فرز الأزمات ودمج بلاغات 200 متر',
    briefingEn:
      'Graduation Exam at The Hub! A storm triggered a live sparking streetlight, a leaking hydrant, and 4 duplicate citizen reports within 140 meters. Equip the City Pulse Field Tablet, triage life-safety first, and merge duplicates to earn Commander status.',
    briefingAr:
      'الاختبار النهائي! تسببت عاصفة في عمود إنارة مكهرب، تسرب صنبور حريق، و4 بلاغات مكررة ضمن 140 متراً. استخدم جهاز سيتي بالس، رتّب أولوية إنقاذ الأرواح أولاً، وادمج البلاغات المكررة.',
    toolType: 'tablet',
    toolLabelEn: 'City Pulse Command Tablet',
    toolLabelAr: 'جهاز قيادة سيتي بالس',
    toolPos: [-6.4, 4.6],
    hazardPos: [2.4, -1.4],
    stationPos: [7.2, -5.6],
    playerStart: [-0.4, 7.4],
    hazardLabelEn: 'Multi-Hazard Intersection Hub',
    hazardLabelAr: 'تقاطع متعدد المخاطر',
    stationLabelEn: 'City Pulse 311 Command Hub',
    stationLabelAr: 'مركز قيادة سيتي بالس 311',
    step1HintEn: 'Equip the City Pulse Command Tablet on the west plaza.',
    step1HintAr: 'التقط جهاز قيادة سيتي بالس من الساحة الغربية.',
    step2HintEn: 'Enter the Multi-Hazard Intersection to perform life-safety triage.',
    step2HintAr: 'اقترب من التقاطع متعدد المخاطر لفرز أولويات السلامة.',
    step3HintEn: 'Execute the 200m Duplicate Merger at the Command Hub to graduate!',
    step3HintAr: 'نفّذ دمج البلاغات المكررة ضمن 200 متر في مركز القيادة للتخرج!',
    hazardDecision: {
      speakerEn: 'City Pulse Incident Commander',
      speakerAr: 'قائد عمليات سيتي بالس',
      questionEn:
        'Three incidents occur simultaneously at The Hub: (A) Live sparking streetlight wire over a crosswalk, (B) Overflowing litter basket, (C) Leaking hydrant. Which gets Priority 1 immediate action?',
      questionAr:
        'ثلاثة حوادث متزامنة: (أ) سلك عمود إنارة مكهرب فوق ممر مشاة، (ب) سلة مهملات ممتلئة، (ج) صنبور مياه متسرب. أيها الأولوية القصوى رقم 1؟',
      choices: [
        {
          id: 'correct_triage_wire',
          labelEn: '(A) Isolate the live sparking wire 35ft back & call 911/ConEd FIRST, then dispatch DEP for the hydrant, and DSNY last.',
          labelAr: '(أ) عزل السلك المكهرب وإبلاغ 911/ConEd أولاً، ثم DEP للصنبور، ثم DSNY للمخلفات أخيراً.',
          isCorrect: true,
          feedbackEn:
            'Commander-level triage! Immediate electrocution hazards always override property or sanitation issues.',
          feedbackAr:
            'فرز قيادي ممتاز! مخاطر الصعق الكهربائي لها الأولوية المطلقة دائماً.',
        },
        {
          id: 'wrong_triage_trash',
          labelEn: '(B) Clear the overflowing litter basket first so the plaza looks tidy.',
          labelAr: '(ب) تنظيف سلة المهملات أولاً لتحسين مظهر الساحة.',
          isCorrect: false,
          feedbackEn:
            'Wrong priority! Always neutralize active life-safety hazards before routine sanitation.',
          feedbackAr:
            'أولوية خاطئة! يجب تحييد المخاطر المهددة للحياة قبل أي أعمال نظافة روتينية.',
        },
      ],
    },
    dispatchDecision: {
      speakerEn: 'City Pulse Geospatial Merger Engine',
      speakerAr: 'محرك الدمج الجغرافي سيتي بالس',
      questionEn:
        'Four citizens submit separate reports for the same sparking streetlight within 140 meters. How should City Pulse route them?',
      questionAr:
        'أرسل 4 مواطنين بلاغات منفصلة لنفس عمود الإنارة المكهرب ضمن نطاق 140 متراً. كيف يوجهها النظام؟',
      choices: [
        {
          id: 'correct_merge_200m',
          labelEn: 'Consolidate all 4 inside the 200m radius into ONE high-priority master case (+4 endorsements) so crews aren’t duplicated.',
          labelAr: 'دمج البلاغات الأربعة ضمن نطاق 200 متر في بلاغ رئيسي عاجل واحد (+4 تأكيدات) لمنع ازدواجية الفرق.',
          isCorrect: true,
          feedbackEn:
            'GRADUATION COMPLETE! You mastered all 12 NYC 311 Field Academy levels across Queens, Manhattan, Brooklyn, and The Bronx!',
          feedbackAr:
            'تهانينا بالتخرج! أتممت جميع المستويات الـ 12 في أكاديمية سيتي بالس عبر أحياء نيويورك!',
        },
        {
          id: 'wrong_4_trucks',
          labelEn: 'Dispatch four separate emergency crews to the exact same pole, leaving other neighborhoods uncovered.',
          labelAr: 'إرسال أربع فرق طوارئ منفصلة لنفس العمود مما يحرم الأحياء الأخرى.',
          isCorrect: false,
          feedbackEn:
            'Inefficient dispatch! Duplicate crew deployments hurt citywide equity and slow response times elsewhere.',
          feedbackAr:
            'توزيع غير كفء! ازدواجية الفرق تبطئ الاستجابة في بقية أحياء المدينة.',
        },
      ],
    },
    debriefEn:
      'NYC 311 Field Commander Certified! You completed the 12-level multi-borough triage & 200m geospatial merger curriculum.',
    debriefAr:
      'شهادة قائد ميداني لـ NYC 311! أتقنت منهج الـ 12 مستوى ودمج البلاغات الجغرافي.',
  },
];
