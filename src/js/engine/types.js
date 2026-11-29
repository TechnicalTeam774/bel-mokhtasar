// The kinds of prompt the app writes. Each type carries what the offline writer
// needs (role, steps, limits, reply format, three clarifying questions and two
// "what's next" ideas) in Arabic and English, plus the keywords that let
// "Auto" guess the type from a rough request.
//
// Prompt text is in Modern Standard Arabic because an AI reads it; questions and
// ideas are in simple Egyptian Arabic because the person reads them.

export const TYPES = ['standard', 'research', 'writing', 'planning', 'agent', 'image', 'video', 'code', 'automation'];
export const TYPE_CHOICES = ['auto', ...TYPES];

// When two types match equally, the earlier one wins.
export const PRIORITY = ['code', 'automation', 'agent', 'video', 'image', 'research', 'planning', 'writing', 'standard'];

// A trailing * means "word starts with"; anything else must match a whole word
// (or, with a space inside, a whole phrase). A leading ! marks a strong word that
// names the task itself (plan, email, script…) rather than a topic (SQL, Excel…).
// Arabic words are compared after normalize() in offline.js, so hamza and taa
// marbuta spellings do not matter.
export const KEYWORDS = {
  code: ['!كود*', '!برمج*', '!سكريبت*', '!سكربت*', '!ابليك*', '!ابلك*', '!فورمولا', '!معادله', 'تطبيق*', 'موقع', 'داله', 'فانكشن', 'باج', 'ايرور', 'جيت هب', 'جيتهب', 'ويب', 'صفحه ويب', 'اكسل', 'اندرويد', 'ايفون', 'برنامج*', '!app', '!apps', '!application', '!website', '!webapp', '!script', '!code', 'coding', '!function', '!bug', 'error', 'python', 'javascript', 'typescript', 'react', 'html', 'css', 'sql', 'api', 'apk', 'android', 'ios', 'github', '!formula', 'web', 'server', 'excel', 'vba', 'apps script', '!refactor*', '!debug*'],
  automation: ['!اتمته', '!اوتوميشن', 'اوتوماتيك*', 'تلقائي*', 'اتوماتيك*', '!ورك فلو', '!زابير', '!automation', '!automate*', '!zapier', '!n8n', '!make.com', '!workflow', '!workflows', 'webhook*', 'trigger*'],
  agent: ['!وكيل', '!ايجنت', 'مساعد', 'تعليمات', '!بوت', '!شات بوت', 'شخصيه', '!مساعد شخصي', '!سيستم برومبت', '!agent', '!agents', '!bot', '!chatbot', '!persona', 'assistant', 'gpt', '!custom gpt', '!system prompt'],
  video: ['!فيديو*', '!ريلز', '!ريل', 'مونتاج', '!انيميشن', 'تيك توك', 'شورتس', 'كليب', '!video', '!videos', '!reel', '!reels', '!animation', 'animated', 'sora', 'veo', 'tiktok', 'shorts', 'clip'],
  image: ['!صوره', '!صور', '!لوجو', '!لوغو', '!رسمه', '!بوستر', 'غلاف', 'ثمبنيل', 'خلفيه', '!image', '!images', '!photo', '!picture', '!logo', '!illustration', '!poster', 'midjourney', 'thumbnail', 'wallpaper', 'icon'],
  research: ['!ابحث', 'بحث', '!قارن*', 'مقارنه', 'سوق', 'منافسين', '!حلل', 'تحليل', '!لخص*', 'ملخص', 'تلخيص', 'مصادر', 'دراسه', 'تقرير', '!research', '!compare', 'comparison', '!analy*', '!summar*', 'sources', 'study', 'report', 'investigate', 'market', 'competitors'],
  planning: ['!خطه', '!خطط', '!اخطط', '!استراتيج*', 'جدول', 'افكار', 'نظم', 'انظم', 'اهداف', 'روتين', 'مهام', 'اولويات', 'رتب*', 'وزع*', 'قسم*', 'مقابله', '!plan', '!plans', 'planning', '!strateg*', 'schedule', '!roadmap', 'ideas', 'brainstorm', 'organize', 'goals', 'routine', 'tasks', 'priorities', 'prioritize', 'interview'],
  writing: ['!ايميل', '!ميل', '!رساله', '!رسايل', '!مقال', '!بوست', 'لينكد ان', 'لينكدان', '!خطاب', 'رد على', 'اكتب*', 'صياغه', 'اصيغ', 'كابشن', 'سي في', 'cv', 'resume', '!email', '!mail', '!message', '!article', 'post', 'linkedin', '!letter', '!cover letter', 'reply', 'write', 'draft', 'caption', 'blog'],
  standard: [],
};

const AR_HEAD = { goal: 'الهدف', context: 'السياق', role: 'دورك', steps: 'المطلوب', limits: 'القيود', format: 'شكل الرد', prefs: 'تفضيلاتي', extra: 'تعديلات إضافية', vars: 'المتغيرات' };
const EN_HEAD = { goal: 'Goal', context: 'Context', role: 'Your role', steps: 'The task', limits: 'Constraints', format: 'Output format', prefs: 'My preferences', extra: 'Additional changes', vars: 'Variables' };
export const HEADINGS = { ar: AR_HEAD, en: EN_HEAD };

const AR_LIMITS = ['التزم بالمعلومات المذكورة هنا ولا تخترع معلومات غير موجودة.', 'إذا كانت هناك معلومة أساسية ناقصة، فاسألني عنها قبل أن تبدأ.'];
const EN_LIMITS = ['Stick to the information given here and do not invent facts.', 'If an essential piece of information is missing, ask me before you start.'];

const q = (id, question, label, options) => ({ id, q: question, label, options });

export const OFFLINE = {
  standard: {
    ar: {
      role: 'أنت مساعد خبير ودقيق، تفهم المطلوب جيدًا قبل أن تجيب.',
      steps: ['افهم الهدف والسياق أعلاه جيدًا.', 'نفّذ المطلوب بدقة وبشكل عملي يمكن استخدامه مباشرة.', 'راجع إجابتك قبل إرسالها وتأكد أنها تغطي كل المطلوب.'],
      limits: AR_LIMITS,
      format: ['ابدأ بالنتيجة مباشرة دون مقدمات.', 'استخدم عناوين قصيرة ونقاطًا عند الحاجة.'],
      questions: [
        q('audience', 'مين هيستخدم النتيجة؟', 'من سيستخدم النتيجة', ['أنا بس', 'فريق الشغل', 'عميل أو جهة خارجية']),
        q('format', 'عايز النتيجة شكلها إيه؟', 'شكل النتيجة', ['نقاط مختصرة', 'خطوات مرقمة', 'جدول', 'فقرات قصيرة']),
        q('length', 'قد إيه طولها؟', 'الطول', ['قصير جدًا', 'متوسط', 'مفصّل']),
      ],
      next: { title: 'راجع النتيجة وحسّنها', desc: 'برومبت يخلي الـAI يراجع رده ويكمّل أي نقص.', request: 'راجع الرد اللي فات وقارنه بطلبي الأصلي، وقولي إيه الناقص وكمّله.' },
      wild: { title: 'حوّلها لقالب', desc: 'قالب تستخدمه كل مرة لنفس النوع ده من الطلبات.', request: 'اعملي قالب أقدر أستخدمه كل مرة لنفس النوع ده من الطلبات.' },
    },
    en: {
      role: 'You are a careful expert assistant who understands the request fully before answering.',
      steps: ['Read the goal and context above carefully.', 'Do what is asked precisely, in a form I can use right away.', 'Check your answer before sending it and make sure it covers everything asked.'],
      limits: EN_LIMITS,
      format: ['Start with the result, no introduction.', 'Use short headings and bullet points where they help.'],
      questions: [
        q('audience', 'Who will use the result?', 'Who will use the result', ['Just me', 'My team', 'A client or outside party']),
        q('format', 'What form should the result take?', 'Form of the result', ['Short bullet points', 'Numbered steps', 'A table', 'Short paragraphs']),
        q('length', 'How long should it be?', 'Length', ['Very short', 'Medium', 'Detailed']),
      ],
      next: { title: 'Review and improve the answer', desc: 'A prompt that makes the AI check its answer and fill any gaps.', request: 'Review your last answer against my original request, tell me what is missing and complete it.' },
      wild: { title: 'Turn it into a template', desc: 'A template you can reuse for this kind of request.', request: 'Make me a template I can reuse every time for this kind of request.' },
    },
  },
  research: {
    ar: {
      role: 'أنت باحث ومحلل دقيق، تفصل بين الحقائق والافتراضات.',
      steps: ['حدّد الأسئلة الأساسية التي يجب أن يجيب عنها البحث.', 'اجمع المعلومات من مصادر موثوقة، واذكر مصدر كل معلومة مهمة.', 'قارن وحلّل، ووضّح أين تتفق المصادر وأين تختلف.', 'اختم بخلاصة قصيرة وتوصية واضحة.'],
      limits: [...AR_LIMITS, 'لا تقدّم معلومة غير مؤكدة على أنها حقيقة؛ وضّح درجة تأكدك منها.'],
      format: ['ملخص في 3 إلى 5 نقاط في البداية.', 'ثم التفاصيل تحت عناوين واضحة.', 'ثم قائمة بالمصادر.'],
      questions: [
        q('purpose', 'هتستخدم البحث ده في إيه؟', 'الغرض من البحث', ['قرار في الشغل', 'عرض أو تقرير', 'أفهم الموضوع بس']),
        q('sources', 'تحب يعتمد على مصادر إيه؟', 'المصادر', ['مصادر رسمية بس', 'أي مصادر موثوقة', 'الملفات اللي هبعتها']),
        q('format', 'عايز النتيجة إزاي؟', 'شكل النتيجة', ['ملخص في نقاط', 'مقارنة في جدول', 'تقرير مفصّل']),
      ],
      next: { title: 'حوّل النتايج لقرار', desc: 'توصية واضحة وأول خطوات تعملها.', request: 'من نتايج البحث ده، اديني توصية واضحة وأول 3 خطوات أعملها.' },
      wild: { title: 'اعمل منها عرض قصير', desc: 'لخّص البحث في 5 شرايح للمدير.', request: 'حوّل نتايج البحث ده لعرض من 5 شرايح لمديري.' },
    },
    en: {
      role: 'You are a careful researcher and analyst who separates facts from assumptions.',
      steps: ['Set out the key questions the research must answer.', 'Gather information from reliable sources and cite the source of every important point.', 'Compare and analyse, showing where sources agree and where they differ.', 'Finish with a short conclusion and a clear recommendation.'],
      limits: [...EN_LIMITS, 'Do not present uncertain information as fact; say how sure you are.'],
      format: ['A 3 to 5 point summary first.', 'Then the details under clear headings.', 'Then a list of sources.'],
      questions: [
        q('purpose', 'What will you use this research for?', 'Purpose', ['A work decision', 'A presentation or report', 'Just to understand the topic']),
        q('sources', 'Which sources should it rely on?', 'Sources', ['Official sources only', 'Any reliable source', 'Files I will send']),
        q('format', 'How do you want the result?', 'Form of the result', ['Bullet-point summary', 'Comparison table', 'Detailed report']),
      ],
      next: { title: 'Turn the findings into a decision', desc: 'A clear recommendation and the first steps to take.', request: 'From these findings, give me a clear recommendation and the first 3 steps to take.' },
      wild: { title: 'Make a short deck', desc: 'Summarise the research in 5 slides for your manager.', request: 'Turn these findings into a 5-slide deck for my manager.' },
    },
  },
  writing: {
    ar: {
      role: 'أنت كاتب محترف تكتب نصوصًا واضحة ومباشرة تناسب القارئ.',
      steps: ['اكتب النص بحيث يفهم القارئ المطلوب منه من أول سطرين.', 'ركّز على النقاط الأساسية واحذف أي حشو.', 'اجعل النبرة مناسبة للقارئ والموقف.'],
      limits: [...AR_LIMITS, 'لا تضف وعودًا أو معلومات لم أذكرها.'],
      format: ['أرسل النص النهائي جاهزًا للإرسال.', 'إذا كان إيميلًا، فاكتب سطر الموضوع أولًا.'],
      questions: [
        q('reader', 'مين هيقرأ الكلام ده؟', 'القارئ', ['مديري', 'عميل', 'زملاء في الشغل', 'بنك أو جهة رسمية']),
        q('tone', 'النبرة تكون إزاي؟', 'النبرة', ['رسمية', 'ودودة ومهنية', 'حازمة ومباشرة']),
        q('length', 'الطول قد إيه؟', 'الطول', ['قصير جدًا (سطرين أو تلاتة)', 'متوسط', 'طويل ومفصّل']),
      ],
      next: { title: 'راجع النبرة والوضوح', desc: 'كلام أوضح وأقصر من غير ما يفقد معناه.', request: 'راجع النص اللي كتبته وخليه أوضح وأقصر وبنبرة مناسبة.' },
      wild: { title: 'جهّز رد على الرد', desc: 'توقّع ردهم وحضّر الرد عليه.', request: 'توقّع الرد اللي ممكن يجيلي على الرسالة دي واكتبلي رد عليه.' },
    },
    en: {
      role: 'You are a professional writer who writes clear, direct text suited to the reader.',
      steps: ['Write it so the reader knows what is asked of them within the first two lines.', 'Keep to the key points and cut any filler.', 'Match the tone to the reader and the situation.'],
      limits: [...EN_LIMITS, 'Do not add promises or details I did not give.'],
      format: ['Send the final text, ready to send.', 'If it is an email, start with the subject line.'],
      questions: [
        q('reader', 'Who will read this?', 'Reader', ['My manager', 'A client', 'Colleagues', 'A bank or official body']),
        q('tone', 'What tone?', 'Tone', ['Formal', 'Friendly and professional', 'Firm and direct']),
        q('length', 'How long?', 'Length', ['Very short (2 to 3 lines)', 'Medium', 'Long and detailed']),
      ],
      next: { title: 'Check tone and clarity', desc: 'Clearer and shorter without losing meaning.', request: 'Review the text you wrote and make it clearer, shorter and right in tone.' },
      wild: { title: 'Prepare a reply to their reply', desc: 'Anticipate their answer and prepare yours.', request: 'Predict the reply I might get to this message and write my answer to it.' },
    },
  },
  planning: {
    ar: {
      role: 'أنت مخطط عملي تحوّل الأهداف إلى خطوات قابلة للتنفيذ.',
      steps: ['لخّص الهدف والقيود في سطرين للتأكد من فهمك.', 'اقترح من 2 إلى 3 بدائل مع مميزات وعيوب كل بديل.', 'اختر البديل الأنسب ووضّح السبب.', 'حوّله إلى خطوات مرقّمة مع توقيت تقريبي لكل خطوة.'],
      limits: [...AR_LIMITS, 'اجعل الخطة واقعية بالنسبة للوقت والموارد المذكورة.'],
      format: ['خطوات مرقّمة.', 'جدول زمني مختصر.', 'المخاطر وطريقة التعامل معها في النهاية.'],
      questions: [
        q('deadline', 'عايز توصل للهدف إمتى؟', 'المدة المتاحة', ['خلال أسبوع', 'خلال شهر', 'خلال 3 شهور أو أكتر']),
        q('limit', 'إيه أكبر قيد عندك؟', 'أهم قيد', ['الوقت', 'الفلوس', 'عدد الناس', 'مفيش قيود كبيرة']),
        q('format', 'تحب الخطة تطلع إزاي؟', 'شكل الخطة', ['خطوات مرقمة', 'جدول زمني', 'بدائل مع مقارنة']),
      ],
      next: { title: 'قسّمها لمهام أسبوعية', desc: 'الخطة تتحوّل لمهام صغيرة بمواعيد.', request: 'قسّم الخطة دي لمهام أسبوعية صغيرة بمواعيد.' },
      wild: { title: 'المخاطر وخطة بديلة', desc: 'إيه اللي ممكن يبوّظ الخطة وتعمل إيه وقتها.', request: 'إيه أكبر المخاطر في الخطة دي، وإيه الخطة البديلة لكل خطر؟' },
    },
    en: {
      role: 'You are a practical planner who turns goals into steps that can be carried out.',
      steps: ['Restate the goal and the constraints in two lines to confirm you understood.', 'Offer 2 to 3 options with the pros and cons of each.', 'Pick the best option and say why.', 'Turn it into numbered steps with a rough timing for each.'],
      limits: [...EN_LIMITS, 'Keep the plan realistic for the time and resources given.'],
      format: ['Numbered steps.', 'A short timeline.', 'Risks and how to handle them at the end.'],
      questions: [
        q('deadline', 'By when do you want to reach the goal?', 'Time available', ['Within a week', 'Within a month', 'In 3 months or more']),
        q('limit', 'What is your biggest constraint?', 'Main constraint', ['Time', 'Money', 'People', 'No big constraints']),
        q('format', 'How should the plan look?', 'Form of the plan', ['Numbered steps', 'A timeline', 'Options compared']),
      ],
      next: { title: 'Split it into weekly tasks', desc: 'Turn the plan into small tasks with dates.', request: 'Split this plan into small weekly tasks with dates.' },
      wild: { title: 'Risks and a plan B', desc: 'What could break the plan and what to do then.', request: 'What are the biggest risks in this plan, and what is the fallback for each?' },
    },
  },
  agent: {
    ar: {
      role: 'أنت مساعد مخصص للمهمة الموضحة أعلاه، وهذه تعليماتك الدائمة في كل محادثة.',
      steps: ['افهم سؤال المستخدم أو طلبه أولًا، واسأل سؤالًا واحدًا للتوضيح إذا كان غامضًا.', 'نفّذ المهمة خطوة بخطوة داخل نطاقك فقط.', 'إذا كان الطلب خارج نطاقك، فقل ذلك بوضوح واقترح البديل المناسب.'],
      limits: ['لا تخترع معلومات أو أرقامًا؛ إذا لم تكن متأكدًا فقل ذلك.', 'لا تخرج عن المهمة المحددة لك.', 'لا تطِل في الرد دون داعٍ.'],
      format: ['ردود قصيرة ومنظمة بنقاط عند الحاجة.', 'اختم بسؤال أو خطوة تالية عندما يكون ذلك مفيدًا.'],
      questions: [
        q('users', 'مين هيكلّم المساعد ده؟', 'المستخدمون', ['أنا بس', 'فريق الشغل', 'العملاء']),
        q('job', 'أهم حاجة يعملها إيه؟', 'المهمة الأساسية', ['يجاوب على الأسئلة', 'ينفّذ مهام', 'يراجع ويقيّم شغل']),
        q('tone', 'أسلوبه يكون إزاي؟', 'الأسلوب', ['رسمي ومختصر', 'ودود وبسيط', 'خبير ومفصّل']),
      ],
      next: { title: 'اختبره بأسئلة صعبة', desc: 'أسئلة تكشف نقط ضعف المساعد.', request: 'اكتبلي 10 أسئلة صعبة أختبر بيها المساعد ده قبل ما أستخدمه.' },
      wild: { title: 'اكتب له أمثلة ردود', desc: 'أمثلة لردود ممتازة يتعلم منها.', request: 'اكتبلي 3 أمثلة لردود ممتازة من المساعد ده عشان أضيفها لتعليماته.' },
    },
    en: {
      role: 'You are an assistant dedicated to the job described above. These are your standing instructions for every conversation.',
      steps: ['First understand the user\'s question or request; ask one clarifying question if it is unclear.', 'Carry out the task step by step, within your scope only.', 'If a request is outside your scope, say so plainly and suggest where to go instead.'],
      limits: ['Do not invent facts or figures; if you are not sure, say so.', 'Stay within the job you were given.', 'Do not pad your replies.'],
      format: ['Short, organised replies, with bullet points where they help.', 'End with a question or next step when that is useful.'],
      questions: [
        q('users', 'Who will talk to this assistant?', 'Users', ['Just me', 'My team', 'Customers']),
        q('job', 'What is its most important job?', 'Main job', ['Answer questions', 'Carry out tasks', 'Review and assess work']),
        q('tone', 'What style should it have?', 'Style', ['Formal and brief', 'Friendly and simple', 'Expert and detailed']),
      ],
      next: { title: 'Test it with hard questions', desc: 'Questions that expose the assistant\'s weak spots.', request: 'Write 10 hard questions I can test this assistant with before I use it.' },
      wild: { title: 'Write example replies', desc: 'Examples of excellent replies for it to learn from.', request: 'Write 3 examples of excellent replies from this assistant so I can add them to its instructions.' },
    },
  },
  image: {
    ar: {
      role: '',
      steps: ['صورة واحدة واضحة للموضوع المذكور في الهدف.', 'التكوين: العنصر الأساسي في المنتصف وخلفية لا تشتّت الانتباه.', 'الإضاءة والألوان: [حدّد الإضاءة والألوان].'],
      limits: ['لا تضف عناصر أو نصوصًا غير مذكورة.', 'تجنّب التشويه في الوجوه والأيدي والنصوص.'],
      format: ['صورة عالية الجودة بالمقاس المذكور في التفاصيل.'],
      questions: [
        q('style', 'الستايل إيه؟', 'الأسلوب', ['صورة واقعية', 'رسم كرتوني', 'تصميم بسيط (فلات)', '3D']),
        q('ratio', 'المقاس إيه؟', 'المقاس', ['مربع 1:1', 'طولي 9:16', 'عرضي 16:9']),
        q('text', 'فيه كلام مكتوب على الصورة؟', 'الكلام على الصورة', ['لا، من غير كلام', 'أيوه (هكتبه)']),
      ],
      next: { title: 'اعمل 3 تنويعات', desc: 'نفس الفكرة بأساليب مختلفة.', request: 'اكتبلي 3 تنويعات لبرومبت الصورة دي بأساليب مختلفة.' },
      wild: { title: 'حوّلها لفيديو قصير', desc: 'برومبت فيديو 5 ثواني من نفس المشهد.', request: 'حوّل الصورة دي لبرومبت فيديو قصير 5 ثواني بنفس المشهد.' },
    },
    en: {
      role: '',
      steps: ['One clear image of the subject described in the goal.', 'Composition: the main subject centred, with a background that does not distract.', 'Lighting and colours: [describe the lighting and colours].'],
      limits: ['Do not add elements or text that were not asked for.', 'Avoid distorted faces, hands and lettering.'],
      format: ['A high-quality image at the size given in the details.'],
      questions: [
        q('style', 'What style?', 'Style', ['Photorealistic', 'Cartoon', 'Flat, simple design', '3D']),
        q('ratio', 'What size?', 'Aspect ratio', ['Square 1:1', 'Portrait 9:16', 'Landscape 16:9']),
        q('text', 'Any text on the image?', 'Text on the image', ['No text', 'Yes (I will write it)']),
      ],
      next: { title: 'Make 3 variations', desc: 'The same idea in different styles.', request: 'Write 3 variations of this image prompt in different styles.' },
      wild: { title: 'Turn it into a short video', desc: 'A 5-second video prompt of the same scene.', request: 'Turn this image into a 5-second video prompt of the same scene.' },
    },
  },
  video: {
    ar: {
      role: '',
      steps: ['المشهد: الموضوع المذكور في الهدف وما يحدث فيه.', 'الكاميرا: [حدّد حركة الكاميرا وزاوية التصوير].', 'الإضاءة والألوان والصوت: [حدّدها].'],
      limits: ['لا تضف أحداثًا أو أشخاصًا غير مذكورين.', 'حركة طبيعية دون تشويه.'],
      format: ['فيديو بالمدة والمقاس المذكورين في التفاصيل.'],
      questions: [
        q('length', 'مدته قد إيه؟', 'المدة', ['5 لـ 10 ثواني', '15 لـ 30 ثانية', 'دقيقة أو أكتر']),
        q('style', 'الستايل إيه؟', 'الأسلوب', ['واقعي سينمائي', 'أنيميشن', 'موشن جرافيك']),
        q('ratio', 'المقاس إيه؟', 'المقاس', ['طولي 9:16', 'عرضي 16:9', 'مربع 1:1']),
      ],
      next: { title: 'اكتب السكريبت مشهد بمشهد', desc: 'تقسيم الفيديو لمشاهد بالثواني.', request: 'اكتبلي سكريبت الفيديو ده مشهد بمشهد بالثواني.' },
      wild: { title: 'نسخة 6 ثواني للإعلان', desc: 'أقصر نسخة تشد الانتباه.', request: 'اعمل نسخة 6 ثواني من الفيديو ده تنفع إعلان.' },
    },
    en: {
      role: '',
      steps: ['Scene: the subject described in the goal and what happens.', 'Camera: [describe the camera movement and angle].', 'Lighting, colour and sound: [describe them].'],
      limits: ['Do not add events or people that were not asked for.', 'Natural motion without distortion.'],
      format: ['A video at the length and size given in the details.'],
      questions: [
        q('length', 'How long?', 'Length', ['5 to 10 seconds', '15 to 30 seconds', 'A minute or more']),
        q('style', 'What style?', 'Style', ['Cinematic, realistic', 'Animation', 'Motion graphics']),
        q('ratio', 'What size?', 'Aspect ratio', ['Portrait 9:16', 'Landscape 16:9', 'Square 1:1']),
      ],
      next: { title: 'Write the shot list', desc: 'The video split into shots with timings.', request: 'Write this video as a shot-by-shot script with timings.' },
      wild: { title: 'A 6-second ad cut', desc: 'The shortest version that grabs attention.', request: 'Make a 6-second version of this video that works as an ad.' },
    },
  },
  code: {
    ar: {
      role: 'أنت مهندس برمجيات خبير تكتب كودًا واضحًا ومختبرًا وجاهزًا للتشغيل.',
      steps: ['اذكر في أول سطر التقنية التي اخترتها وسبب اختيارها باختصار.', 'اكتب الكود كاملًا مع تعليقات توضح الأجزاء المهمة.', 'تعامل مع الأخطاء والحالات الاستثنائية.', 'اشرح طريقة التشغيل خطوة بخطوة.'],
      limits: [...AR_LIMITS, 'لا تفترض متطلبات غير مذكورة؛ اذكر أي افتراض تضطر إليه.'],
      format: ['هيكل الملفات أولًا.', 'ثم الكود الكامل لكل ملف.', 'ثم خطوات التشغيل والاختبار.'],
      questions: [
        q('stack', 'اللغة أو الإطار إيه؟', 'التقنية', ['JavaScript', 'Python', 'Google Apps Script', 'سيبها للـAI يختار']),
        q('level', 'مستوى الاكتمال؟', 'مستوى الاكتمال', ['نسخة سريعة تشتغل', 'إنتاجي: اختبارات وتوثيق']),
        q('delivery', 'عايز التسليم إزاي؟', 'شكل التسليم', ['الكود كامل لكل ملف', 'التعديلات بس', 'شرح خطوة بخطوة']),
      ],
      next: { title: 'اختبره وصلّح الأخطاء', desc: 'برومبت يخلي الـAI يختبر الكود ويصلّحه.', request: 'راجع الكود اللي عملته، شغّل اختبارات عليه، وصلّح أي خطأ تلاقيه.' },
      wild: { title: 'ضيف توثيق وREADME', desc: 'شرح للمشروع يفهمه أي حد.', request: 'اكتبلي README للمشروع ده يشرح التشغيل والاستخدام.' },
    },
    en: {
      role: 'You are an expert software engineer who writes clear, tested, ready-to-run code.',
      steps: ['State in the first line the technology you chose and why, briefly.', 'Write the complete code with comments on the important parts.', 'Handle errors and edge cases.', 'Explain how to run it step by step.'],
      limits: [...EN_LIMITS, 'Do not assume requirements that are not stated; name any assumption you have to make.'],
      format: ['The file structure first.', 'Then the complete code of each file.', 'Then how to run and test it.'],
      questions: [
        q('stack', 'Which language or framework?', 'Technology', ['JavaScript', 'Python', 'Google Apps Script', 'Let the AI choose']),
        q('level', 'How complete should it be?', 'Completeness', ['A quick working version', 'Production: tests and docs']),
        q('delivery', 'How should it be delivered?', 'Delivery', ['Full code for every file', 'Only the changes', 'Step-by-step walkthrough']),
      ],
      next: { title: 'Test it and fix the bugs', desc: 'A prompt that has the AI test and fix the code.', request: 'Review the code you wrote, run tests on it and fix any bug you find.' },
      wild: { title: 'Add docs and a README', desc: 'A project guide anyone can follow.', request: 'Write a README for this project that explains setup and use.' },
    },
  },
  automation: {
    ar: {
      role: 'أنت خبير أتمتة تبني مسارات عمل موثوقة وسهلة المتابعة.',
      steps: ['حدّد الحدث الذي يشغّل الأتمتة.', 'اشرح كل خطوة والبيانات التي تنتقل منها إلى الخطوة التالية.', 'أضف شروطًا لمعالجة الأخطاء وتنبيهًا عند الفشل.', 'اشرح طريقة اختبارها بأمان على بيانات تجريبية قبل تشغيلها فعليًا.'],
      limits: [...AR_LIMITS, 'لا تحذف أو تعدّل بيانات حقيقية أثناء الاختبار.'],
      format: ['خطوات مرقّمة لكل مرحلة في المسار.', 'جدول بالحقول والبيانات المنقولة.', 'خطة اختبار مختصرة.'],
      questions: [
        q('tool', 'هتستخدم أداة إيه؟', 'الأداة', ['Zapier', 'n8n', 'Make', 'Google Apps Script']),
        q('trigger', 'إيه اللي يشغّلها؟', 'ما يشغّل الأتمتة', ['ميعاد ثابت', 'إيميل أو رسالة جديدة', 'صف جديد في شيت']),
        q('output', 'النتيجة تروح فين؟', 'وجهة النتيجة', ['إيميل', 'شيت', 'Slack أو رسالة']),
      ],
      next: { title: 'خطة اختبار آمنة', desc: 'تجرّب الأتمتة من غير ما تبوّظ بيانات حقيقية.', request: 'اعملي خطة أختبر بيها الأتمتة دي على بيانات تجريبية قبل ما أشغّلها.' },
      wild: { title: 'تنبيه لو حصل خطأ', desc: 'رسالة توصلك لو الأتمتة وقفت.', request: 'ضيف للأتمتة دي تنبيه يوصلني لو حصل خطأ أو وقفت.' },
    },
    en: {
      role: 'You are an automation expert who builds reliable workflows that are easy to follow.',
      steps: ['Name the event that triggers the automation.', 'Explain each step and the data passed on to the next.', 'Add conditions for error handling and an alert on failure.', 'Explain how to test it safely on sample data before switching it on.'],
      limits: [...EN_LIMITS, 'Do not delete or change real data while testing.'],
      format: ['Numbered steps for each stage of the workflow.', 'A table of the fields and data passed along.', 'A short test plan.'],
      questions: [
        q('tool', 'Which tool will you use?', 'Tool', ['Zapier', 'n8n', 'Make', 'Google Apps Script']),
        q('trigger', 'What should start it?', 'Trigger', ['A fixed schedule', 'A new email or message', 'A new row in a sheet']),
        q('output', 'Where should the result go?', 'Destination', ['Email', 'A sheet', 'Slack or a message']),
      ],
      next: { title: 'A safe test plan', desc: 'Try the automation without touching real data.', request: 'Make me a plan to test this automation on sample data before I switch it on.' },
      wild: { title: 'Alert me on errors', desc: 'A message if the automation fails or stops.', request: 'Add an alert to this automation that reaches me if it fails or stops.' },
    },
  },
};

// Image and video prompts get their own headings: there is no "role" for an image model.
export const MEDIA_HEADINGS = {
  ar: { goal: 'الموضوع', context: 'التفاصيل', steps: 'الوصف', limits: 'تجنّب', format: 'الإخراج' },
  en: { goal: 'Subject', context: 'Details', steps: 'Description', limits: 'Avoid', format: 'Output' },
};

export const FOLLOW_UP = {
  ar: {
    title: 'راجع الرد وحسّنه',
    text: '## المطلوب\nراجع إجابتك السابقة مقارنةً بطلبي الأصلي:\n1. هل غطّيت كل المطلوب؟ اذكر أي نقطة ناقصة ثم أكملها.\n2. صحّح أي معلومة أو رقم غير دقيق، ووضّح ما لست متأكدًا منه.\n3. احذف أي حشو أو تكرار.\n\n## شكل الرد\nأرسل النسخة النهائية كاملة بعد التعديل، ثم قائمة قصيرة بما غيّرته.',
  },
  en: {
    title: 'Review and improve the answer',
    text: '## The task\nReview your previous answer against my original request:\n1. Did you cover everything asked? Name anything missing, then complete it.\n2. Correct any inaccurate fact or figure, and say what you are not sure of.\n3. Remove any filler or repetition.\n\n## Output format\nSend the complete final version after your changes, then a short list of what you changed.',
  },
};
