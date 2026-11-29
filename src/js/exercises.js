// Exercise bank and session building. Every item has an Arabic and an English
// version; facts used for scoring (numbers, IDs) are language-neutral unless an
// item gives one list per language. tests/unit/exercises.test.js checks that
// every model answer keeps its own facts and scores well.

export const TYPES = ['gap', 'structure', 'correct', 'shorten', 'speak'];

export const ELEMENT_KEYS = ['goal', 'context', 'source', 'format', 'limits'];

// The five request templates the app teaches; inserted into text boxes on demand.
export const TEMPLATES = {
  ar: {
    email: 'إيميل\nلمين؟ \nعايز منه إيه؟ \nالحقايق المؤكدة؟ \nفي مرفق؟ \nطوله قد إيه؟ ',
    diff: 'فرق\nالملفات إيه؟ \nالفرق كام وفين؟ \nالمفروض يطلع كام؟ \nاتأكدت من إيه؟ \nعايز إيه في الآخر؟ ',
    tool: 'أداة\nالحاجة إيه؟ \nجديدة ولا تعديل ولا مشكلة؟ \nبيحصل إيه دلوقتي؟ \nعايزه يحصل إيه؟ \nمين هيستخدمها؟ \nممنوع إيه؟ ',
    explain: 'اشرح\nالموضوع إيه؟ \nفاهم لحد فين؟ \nعايزه عشان إيه؟ ',
    request: 'طلب\nعايز إيه؟ \nمن إيه؟ \nشكله إيه وطوله قد إيه؟ \nممنوع إيه؟ ',
  },
  en: {
    email: 'Email\nTo: \nAsk: \nConfirmed facts: \nAttachment: \nLength and tone: ',
    diff: 'Difference\nFiles: \nGap (amount, where): \nShould be: \nAlready checked: \nFinal output: ',
    tool: 'Tool\nWhat: \nNew, change or fix: \nWhat happens now: \nWhat should happen: \nWho uses it: \nNot allowed: ',
    explain: 'Explain\nTopic: \nI understand so far: \nI need it to: ',
    request: 'Request\nWant: \nFrom: \nShape and length: \nAvoid: ',
  },
};

export const BANK = [
  // Spot what is missing
  { id: 'g1', type: 'gap', answer: 'context',
    ar: { text: 'اكتبلي إيميل رسمي لفريق التسويات في البنك، في 4 سطور، ومتذكرش أسماء عملاء.', why: 'الشكل والطول والممنوع واضحين، بس مفيش ولا كلمة عن موضوع الإيميل: أنهي تحويل؟ كام؟ وعايز منهم إيه؟' },
    en: { text: "Write a formal email to the bank's settlement team, 4 lines, and don't mention any client names.", why: 'Format, length and limits are clear, but nothing says what the email is about: which transfer, how much, and what you need from them.' } },
  { id: 'g2', type: 'gap', answer: 'source',
    ar: { text: 'طلّعلي الفروقات بين البنك والسيستم في جدول من 3 أعمدة، ومتغيّرش أي رقم.', why: 'عايز مقارنة، بس من أنهي ملفات؟ لازم ترفق الستيتمنت وملف السيستم، أو تقول هما فين.' },
    en: { text: "List the differences between the bank and our system in a 3-column table, and don't change any figure.", why: 'You want a comparison, but from which files? Attach the statement and the system export, or say where they are.' } },
  { id: 'g3', type: 'gap', answer: 'goal',
    ar: { text: 'بخصوص التسوية اللي اتأخرت امبارح للميرشنت، المبلغ 45 ألف، والبنك قال المشكلة عندهم.', why: 'فيه سياق كويس، بس مفيش طلب: عايز إيميل؟ ملخص؟ ولا تعرف تعمل إيه؟' },
    en: { text: "About yesterday's delayed settlement for the merchant: the amount is 45k and the bank says the issue is on their side.", why: 'Good context, but no request: do you want an email, a summary, or advice on what to do next?' } },
  { id: 'g4', type: 'gap', answer: 'format',
    ar: { text: 'رد على الميرشنت اللي بيسأل ليه التسوية اتأخرت يومين بسبب الإجازة الرسمية.', why: 'الرد ده إيميل ولا رسالة واتساب؟ وطوله قد إيه؟ من غير الشكل هيطلعلك رد مش على مقاسك.' },
    en: { text: 'Reply to the merchant asking why the settlement was two days late because of the public holiday.', why: "Is this an email or a chat message, and how long? Without the format you'll get a reply that doesn't fit." } },
  { id: 'g5', type: 'gap', answer: 'limits',
    ar: { text: 'ابعت للعميل إيميل قصير ورسمي فيه تفاصيل الفرق كلها من الملف المرفق.', why: 'الملف فيه بيانات داخلية. لازم تقول إيه اللي ميطلعش للعميل، زي ملاحظات الفريق أو بيانات ميرشنت تاني.' },
    en: { text: 'Send the client a short formal email with all the difference details from the attached file.', why: "The file holds internal data. Say what must not reach the client, such as team notes or other merchants' data." } },
  { id: 'g6', type: 'gap', answer: 'goal',
    ar: { text: 'عندي ملف الترانزاكشنز بتاع شهر 10 وملف الستيتمنت من البنك.', why: 'قلت عندك إيه، بس ما قلتش عايز إيه: مقارنة؟ ملخص؟ ولا تطلّع المتأخر بس؟' },
    en: { text: 'I have the October transactions file and the bank statement file.', why: 'You said what you have, not what you want: a comparison, a summary, or just the late items?' } },
  { id: 'g7', type: 'gap', answer: 'context',
    ar: { text: 'اعمل أداة تحسب العمولة لكل ميرشنت من ملف الترانزاكشنز المرفق، والنتيجة في شيت.', why: 'العمولة بكام؟ نسبة ثابتة ولا بتختلف حسب الميرشنت؟ وفيه ضريبة عليها؟ من غير القواعد دي الحسبة هتطلع غلط.' },
    en: { text: "Build a tool that calculates each merchant's commission from the attached transactions file, with the result in a sheet.", why: 'What rate? Flat or per merchant? Is there VAT on it? Without these rules the numbers will be wrong.' } },
  { id: 'g8', type: 'gap', answer: 'source',
    ar: { text: 'لخّصلي اللي اتقال في اجتماع النهارده في 5 نقط للمدير.', why: 'Claude ماكانش في الاجتماع. لازم تبعت النوتس أو التسجيل، أو تكتب أهم اللي اتقال.' },
    en: { text: "Summarise what was said in today's meeting in 5 bullet points for my manager.", why: "Claude wasn't in the meeting. Paste the notes or the transcript, or write the key points yourself." } },
  { id: 'g9', type: 'gap', answer: 'format',
    ar: { text: 'اشرحلي الفرق بين الـPF والـPSP عشان أشرحه لفريق السيلز.', why: 'الهدف واضح، بس عايز الشرح في كام سطر؟ بمثال؟ ولا نقط تبعتها للفريق على طول؟' },
    en: { text: 'Explain the difference between PF and PSP so I can explain it to the sales team.', why: 'The goal is clear, but how long should it be? With an example? Or bullet points you can forward as they are?' } },
  { id: 'g10', type: 'gap', answer: 'limits',
    ar: { text: 'نضّف ملف العملاء المرفق وشيل المكرر ورجّعهولي إكسل.', why: 'إيه اللي يعتبر مكرر؟ وممنوع يمسح إيه؟ من غير حدود ممكن يشيل بيانات مهمة.' },
    en: { text: 'Clean the attached client file, remove duplicates and send it back as Excel.', why: 'What counts as a duplicate, and what must it never delete? Without limits it may drop real data.' } },

  // Turn a rambling request into a structured one
  { id: 's1', type: 'structure', require: ['goal', 'context', 'format'], keyFacts: ['31892', '12,450', '24'],
    ar: { messy: 'بص يعني عايز أبعت حاجة كده للبنك، الميرشنت اللي الـMID بتاعه 31892، فيه فرق تقريبًا 12,450 جنيه من يوم 24 أغسطس، عايزهم يراجعوا يعني ويأكدوا، ومش عايز الإيميل يطول',
      model: 'إيميل\nلمين؟ فريق التسويات في البنك\nعايز منه إيه؟ يراجعوا الفرق ويأكدوا التسوية\nالحقايق المؤكدة؟ MID-31892، فرق 12,450 جنيه من 24 أغسطس\nطوله قد إيه؟ قصير ورسمي' },
    en: { messy: "So, like, I want to send something to the bank, the merchant with MID 31892, there's a difference of about 12,450 EGP since 24 August, I want them to check and confirm, and I don't want a long email",
      model: "Email\nTo: the bank's settlement team\nAsk: review the difference and confirm the settlement\nConfirmed facts: MID-31892, a 12,450 EGP difference since 24 August\nLength and tone: short and formal" } },
  { id: 's2', type: 'structure', require: ['goal', 'context', 'limits'], keyFacts: { ar: ['شهر', 'موبايل'], en: ['month', 'phone'] },
    ar: { messy: 'عايز أعمل حاجة اللي هي تحسبلي المصاريف كل شهر وأشوفها من الموبايل، وفيها الجمعية والكريدت كارد، ومش عايز حد يشوفها غيري ولا عايز أعمل حساب',
      model: 'أداة\nالحاجة إيه؟ تطبيق مصاريف على الموبايل\nجديدة ولا تعديل ولا مشكلة؟ جديدة\nعايزه يحصل إيه؟ أسجّل المصاريف وأشوف إجمالي كل شهر، ومعاهم الجمعية والكريدت كارد\nممنوع إيه؟ من غير حسابات، والبيانات على الموبايل بس' },
    en: { messy: "I want to make something, like, that works out my expenses every month and I can see it on my phone, with my savings club and credit card, and I don't want anyone else to see it or to make an account",
      model: 'Tool\nWhat: an expenses app on my phone\nNew, change or fix: new\nWhat should happen: log expenses and see each month\'s total, including the savings club and the credit card\nNot allowed: no accounts, and the data stays on the phone only' } },
  { id: 's3', type: 'structure', require: ['goal', 'context', 'format'], keyFacts: ['value date'],
    ar: { messy: 'أنا مش فاهم حوار الـvalue date ده خالص، الناس بتقول التحويل وصل بس الفلوس مش في الرصيد، عايز أفهمه عشان أشرحه للميرشنت في رسالة بسيطة',
      model: 'اشرح\nالموضوع إيه؟ يعني إيه Value Date\nفاهم لحد فين؟ إن التحويل بيوصل بس الرصيد بيتأخر\nعايزه عشان إيه؟ أشرحه للميرشنت في رسالة بسيطة بمثال' },
    en: { messy: "I don't get this value date thing at all, people say the transfer arrived but the money isn't in the balance, I want to understand it so I can explain it to the merchant in a simple message",
      model: 'Explain\nTopic: what Value Date means\nI understand so far: the transfer arrives but the balance updates later\nI need it to: explain it to the merchant in a simple message with an example' } },
  { id: 's4', type: 'structure', require: ['goal', 'context', 'source'], keyFacts: ['3,200', '15'],
    ar: { messy: 'الستيتمنت بتاع بنك مصر مش راكب على ملف السيستم، الفرق 3,200 جنيه يوم 15 نوفمبر، أنا راجعت الريفاندات خلاص، عايز أعرف السبب وأبعت للبنك',
      model: 'فرق\nالملفات إيه؟ ستيتمنت بنك مصر وملف السيستم، مرفقين\nالفرق كام وفين؟ 3,200 جنيه يوم 15 نوفمبر\nاتأكدت من إيه؟ الريفاندات\nعايز إيه في الآخر؟ السبب، وبعدها إيميل قصير للبنك' },
    en: { messy: "The Banque Misr statement doesn't match our system file, the difference is 3,200 EGP on 15 November, I already checked refunds, I want to know why and then email the bank",
      model: 'Difference\nFiles: the Banque Misr statement and our system export, attached\nGap (amount, where): 3,200 EGP on 15 November\nAlready checked: refunds\nFinal output: the cause, then a short email to the bank' } },
  { id: 's5', type: 'structure', require: ['goal', 'context', 'format'], keyFacts: ['30', '12'],
    ar: { messy: 'عايز أشتري لابتوب بـ30 ألف، أدفع كاش ولا أقسّط على 12 شهر بفايدة، عايز رأي سريع مش محاضرة',
      model: 'طلب\nعايز إيه؟ أقرر أدفع كاش ولا أقسّط لابتوب بـ30 ألف\nمن إيه؟ التقسيط على 12 شهر وعليه فايدة\nشكله إيه وطوله قد إيه؟ اختيار واحد بالسبب في 3 سطور\nممنوع إيه؟ من غير محاضرة' },
    en: { messy: 'I want to buy a 30k laptop, pay cash or 12 monthly installments with interest, I want a quick opinion not a lecture',
      model: 'Request\nWant: decide between paying cash or installments for a 30k laptop\nFrom: 12 monthly installments with interest\nShape and length: one recommendation with the reason in 3 lines\nAvoid: no lecture' } },
  { id: 's6', type: 'structure', require: ['goal', 'context', 'format'], keyFacts: { ar: ['بكره'], en: ['tomorrow'] },
    ar: { messy: 'عايز أقول للفريق إن ريبورت الريكونسيليشن هيتأخر لبكره عشان البنك لسه مبعتش الستيتمنت، ومش عايز حد يقلق يعني، وخليها رسالة سلاك قصيرة',
      model: 'إيميل\nلمين؟ الفريق على سلاك\nعايز منه إيه؟ يعرفوا إن ريبورت الريكونسيليشن هيتأخر لبكره\nالحقايق المؤكدة؟ البنك لسه مبعتش الستيتمنت\nطوله قد إيه؟ رسالة سلاك قصيرة وهادية' },
    en: { messy: "I want to tell the team the reconciliation report will be late until tomorrow because the bank hasn't sent the statement yet, and I don't want anyone to worry, keep it a short Slack message",
      model: "Email\nTo: the team on Slack\nAsk: know that the reconciliation report moves to tomorrow\nConfirmed facts: the bank hasn't sent the statement yet\nLength and tone: a short, calm Slack message" } },

  // Correct a mistake precisely
  { id: 'c1', type: 'correct', must: [['42,500'], ['اجمالي', 'الاجمالي', '45,200', 'total']],
    ar: { scenario: 'طلبت من Claude يجمع التسويات، فكتب: «إجمالي التسويات 45,200 جنيه». الإجمالي الصح 42,500.', model: 'الإجمالي غلط: الصح 42,500 مش 45,200. راجع الجمع تاني.' },
    en: { scenario: 'You asked Claude to total the settlements and it wrote: "Total settlements: 45,200 EGP". The correct total is 42,500.', model: "The total is wrong: it's 42,500, not 45,200. Please recheck the sum." } },
  { id: 'c2', type: 'correct', must: [['اكد', 'confirm'], ['شيل', 'امسح', 'بدل', 'غير', 'remove', 'delete', 'replace', 'change']],
    ar: { scenario: 'Claude كتبلك الإيميل وقال فيه إن البنك «أكّد» التسوية، والبنك ما أكّدش حاجة لسه.', model: 'شيل كلمة «أكّد» من السطر التاني: البنك لسه ما ردّش، اكتب إننا مستنيين تأكيدهم.' },
    en: { scenario: 'Claude wrote the email saying the bank "confirmed" the settlement, but the bank has not confirmed anything yet.', model: 'Remove "confirmed" from the second line: the bank hasn\'t replied yet, say we are awaiting their confirmation.' } },
  { id: 'c3', type: 'correct', must: [['5', 'خمس', 'five'], ['نقط', 'نقاط', 'نقطه', 'bullet', 'point']],
    ar: { scenario: 'طلبت ملخص في 5 نقط، وClaude كتب 3 فقرات طويلة.', model: 'عايز الملخص 5 نقط بس، كل نقطة في سطر، من غير فقرات.' },
    en: { scenario: 'You asked for a 5-bullet summary and Claude wrote 3 long paragraphs.', model: 'I need exactly 5 bullet points, one line each, no paragraphs.' } },
  { id: 'c4', type: 'correct', must: [['14'], ['عموله', 'commission']],
    ar: { scenario: 'Claude حسب الضريبة 14% على المبلغ كله، والصح إنها 14% على العمولة بس.', model: 'الضريبة غلط: احسب 14% على العمولة بس، مش على المبلغ كله.' },
    en: { scenario: 'Claude applied 14% VAT to the whole amount; it should be 14% on the commission only.', model: 'VAT is wrong: apply 14% to the commission only, not to the full amount.' } },
  { id: 'c5', type: 'correct', must: [['احدث', 'newest', 'latest', 'descending'], ['رتب', 'ترتيب', 'sort', 'order']],
    ar: { scenario: 'Claude عمل الجدول بس رتّب التواريخ من الأقدم للأحدث، وانت عايز الأحدث الأول.', model: 'رتّب الجدول بالتاريخ من الأحدث للأقدم.' },
    en: { scenario: 'Claude built the table but sorted the dates oldest first; you want the newest first.', model: 'Sort the table by date, newest first.' } },

  // Say the same thing in fewer words
  { id: 'h1', type: 'shorten', maxWords: 35, keyFacts: ['51070', '11', '288'],
    ar: { long: 'بص يا سيدي، أنا عندي مشكلة كده في الشغل، فيه ميرشنت اسمه مش فاكره بس الـMID بتاعه 51070، وبقاله تلات أيام بيسأل على تسوية يوم 11 نوفمبر، والمبلغ تقريبًا 288 ألف، وأنا اتكلمت مع البنك وقالولي هيردوا، وأنا عايز أبعتله رسالة أطمّنه فيها إن الموضوع ماشي، بس من غير ما أوعده بميعاد، وتكون قصيرة يعني ومحترمة، وشكرًا',
      model: 'رسالة قصيرة ومحترمة لميرشنت MID-51070: تسوية 11 نوفمبر، حوالي 288 ألف، بنتابعها مع البنك. طمّنه من غير ما توعده بميعاد.' },
    en: { long: "So, I have this issue at work, there's a merchant, I don't remember the name but the MID is 51070, and for three days he's been asking about the 11 November settlement, the amount is roughly 288k, and I talked to the bank and they said they'll get back to me, and I want to send him a message to reassure him that it's in progress, but without promising a date, and it should be short and polite, thanks",
      model: 'Short polite message to merchant MID-51070: the 11 November settlement, about 288k, is being followed up with the bank. Reassure him without promising a date.' } },
  { id: 'h2', type: 'shorten', maxWords: 30, keyFacts: { ar: ['اكل', 'مواصلات', 'فواتير', 'جمعيه', 'ملاحظات'], en: ['food', 'transport', 'bills', 'savings', 'notes'] },
    ar: { long: 'عايزك تعملي يعني جدول، الجدول ده يبقى فيه المصاريف بتاعتي، وأنا عايز أحط فيه الأكل والمواصلات والفواتير والجمعية، وكل شهر يبقى لوحده، وفي الآخر يجمعلي كل حاجة، وياريت يبقى فيه عمود للملاحظات، والجدول يكون سهل يعني عشان أنا مش شاطر أوي في الإكسل',
      model: 'اعملي جدول مصاريف بسيط: شيت لكل شهر، أعمدة للأكل والمواصلات والفواتير والجمعية والملاحظات، وإجمالي تلقائي في الآخر.' },
    en: { long: "I want you to make me, like, a table, the table should have my expenses, and I want to put food and transport and bills and the savings club in it, and each month on its own, and at the end it adds everything up, and hopefully there's a column for notes, and the table should be easy because I'm not very good at Excel",
      model: 'Make a simple expenses sheet: one tab per month, columns for food, transport, bills, savings club and notes, with an automatic total at the end.' } },
  { id: 'h3', type: 'shorten', maxWords: 30, keyFacts: ['value date', 'transaction date'],
    ar: { long: 'أنا كنت عايز أسألك سؤال، هو يعني موضوع الـValue Date ده، أنا فاهم إن الـTransaction Date هو يوم العملية، بس الـValue Date ده إيه بالظبط، وليه البنك بيستخدمه، وده بيأثر على الرصيد إزاي، ولو ممكن تشرحهولي بمثال بسيط يكون أحسن، عشان أنا هشرحه لزميل جديد عندنا في الفريق',
      model: 'اشرحلي Value Date بمثال بسيط: أنا فاهم Transaction Date، وعايز الفرق وتأثيره على الرصيد عشان أشرحه لزميل جديد.' },
    en: { long: "I wanted to ask you a question, it's about this Value Date thing, I understand the Transaction Date is the day of the operation, but what exactly is the Value Date, and why does the bank use it, and how does it affect the balance, and if you could explain it with a simple example that would be better, because I'll explain it to a new colleague on our team",
      model: 'Explain Value Date with a simple example: I know Transaction Date; I need the difference and its effect on the balance to teach a new colleague.' } },
  { id: 'h4', type: 'shorten', maxWords: 40, keyFacts: ['31892', '2025', '2026'],
    ar: { long: 'عايز أبعت إيميل لفريق الداتا، أطلب منهم ستيتمنت الميرشنت MID-31892، من أول يناير 2025 لآخر أكتوبر 2026، ويبقى إكسل وPDF، وأهم حاجة يبقى فيه عمود الرصيد قبل وبعد كل عملية، لأن الميرشنت عايزه للأوديت، وعايزه النهارده لو ينفع، بس لو مش هينفع يقولولي إيه الممكن',
      model: 'إيميل لفريق الداتا: ستيتمنت MID-31892 من يناير 2025 لأكتوبر 2026، إكسل وPDF، فيه الرصيد قبل وبعد كل عملية، للأوديت. النهارده لو ينفع، وإلا يقولوا الممكن.' },
    en: { long: "I want to email the data team asking for the statement of merchant MID-31892, from January 2025 to the end of October 2026, as Excel and PDF, and most importantly with the balance before and after each transaction, because the merchant needs it for an audit, and I want it today if possible, but if not they should tell me what's realistic",
      model: 'Email the data team: MID-31892 statement, Jan 2025 to Oct 2026, Excel and PDF, with the balance before and after each transaction, for an audit. Today if possible, otherwise a realistic date.' } },

  // Speak a request out loud
  { id: 'p1', type: 'speak', seconds: 45,
    ar: { scenario: 'اطلب من Claude إيميل للبنك تسأل فيه عن تسوية متأخرة. قول المبلغ والتاريخ والطول اللي عايزه.', hint: 'ابدأ كده: عايز إيميل لـ…' },
    en: { scenario: 'Ask Claude for an email to the bank about a delayed settlement. Say the amount, the date and the length you want.', hint: 'Start with: I need an email to…' } },
  { id: 'p2', type: 'speak', seconds: 45,
    ar: { scenario: 'اشرح لـClaude مشكلة في تطبيق على موبايلك: بيحصل إيه، والمفروض يحصل إيه.', hint: 'قول اسم الشاشة والزرار.' },
    en: { scenario: 'Describe a problem in an app on your phone to Claude: what happens, and what should happen.', hint: 'Name the screen and the button.' } },
  { id: 'p3', type: 'speak', seconds: 45,
    ar: { scenario: 'اطلب ملخص لاجتماع، وقول هتبعته لمين وفي كام نقطة.', hint: 'قول عدد النقط.' },
    en: { scenario: 'Ask for a meeting summary, and say who it is for and how many points.', hint: 'Say the number of points.' } },
  { id: 'p4', type: 'speak', seconds: 45,
    ar: { scenario: 'اطلب رأي في قرار بين اختيارين، وقول أهم معلومة والحاجة اللي مينفعش تتغير.', hint: 'خليها في 3 جمل.' },
    en: { scenario: 'Ask for advice on a choice between two options; give the key fact and what cannot change.', hint: 'Keep it to 3 sentences.' } },
  { id: 'p5', type: 'speak', seconds: 45,
    ar: { scenario: 'اطلب شرح لمصطلح مش فاهمه، وقول انت فاهم لحد فين وعايزه عشان إيه.', hint: 'اذكر المصطلح في أول جملة.' },
    en: { scenario: 'Ask for an explanation of a term you do not understand; say what you know and why you need it.', hint: 'Name the term in your first sentence.' } },
  { id: 'p6', type: 'speak', seconds: 45,
    ar: { scenario: 'اطلب من Claude يراجع شغلك، شيت أو إيميل، وقول بالظبط يركّز على إيه.', hint: 'حدّد حاجتين بس.' },
    en: { scenario: 'Ask Claude to review your work, a sheet or an email, and say exactly what to focus on.', hint: 'Pick two things only.' } },
];

export function byId(id) {
  return BANK.find((x) => x.id === id) || null;
}

export function itemsOf(type) {
  return BANK.filter((x) => x.type === type);
}

// Small deterministic PRNG so a given seed always gives the same order (tests, daily pick).
export function seeded(seed) {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (const ch of String(str)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Items done least recently come first, so a short session rarely repeats what was just practised.
export function buildSession(type, { size = 5, recentIds = [], rand = Math.random } = {}) {
  const pool = shuffle(itemsOf(type), rand);
  const recent = new Set(recentIds);
  const fresh = pool.filter((x) => !recent.has(x.id));
  const seen = pool.filter((x) => recent.has(x.id));
  return [...fresh, ...seen].slice(0, Math.min(size, pool.length));
}

export function dailyPick(dateKey) {
  const rand = seeded(hashString(dateKey));
  const type = TYPES[Math.floor(rand() * TYPES.length)];
  return { type, size: 3 };
}
