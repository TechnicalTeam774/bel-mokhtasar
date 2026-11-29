// Ready-made starting points for the Home screen. Tapping one puts its rough
// request in the box (with [brackets] to fill) and sets the type; the person
// edits it and sends it like any other request.

export const CATEGORIES = ['picks', 'finance', 'emails', 'code', 'planning', 'research', 'career', 'media'];

const item = (id, cat, type, ar, en) => ({ id, cat, type, ar, en });

export const DISCOVER = [
  item('recon-gap', 'finance', 'writing',
    { title: 'فرق في التسوية مع البنك', desc: 'إيميل للبنك فيه الفرق وسببه والمطلوب منهم.', lazy: 'عايز إيميل للبنك عن فرق في التسوية بتاريخ [التاريخ]، المبلغ [المبلغ] على MID [رقم الـMID]، عايزهم يراجعوا ويأكدوا.' },
    { title: 'Settlement gap with the bank', desc: 'An email to the bank with the gap, its cause and what you need.', lazy: 'I need an email to the bank about a settlement difference on [date], amount [amount] on MID [MID], asking them to review and confirm.' }),
  item('recon-summary', 'finance', 'research',
    { title: 'ملخص تسويات الأسبوع', desc: 'من شيت التسويات لملخص فيه الفروق والمتأخر.', lazy: 'لخّصلي تسويات الأسبوع من الشيت اللي هبعته: الإجمالي، الفروق، المتأخر، وأهم 3 حاجات محتاجة متابعة.' },
    { title: "This week's settlements in brief", desc: 'From the settlement sheet to a summary of gaps and delays.', lazy: "Summarise this week's settlements from the sheet I will send: totals, differences, late items, and the top 3 things to follow up." }),
  item('declines', 'finance', 'research',
    { title: 'تحليل معاملات مرفوضة', desc: 'أسباب الرفض الأكثر تكرارًا وإزاي تقل.', lazy: 'حلل ملف المعاملات المرفوضة ده وقولي أكتر أسباب الرفض، ونسبتها، واقتراحات تقللها.' },
    { title: 'Analyse declined transactions', desc: 'The most common decline reasons and how to reduce them.', lazy: 'Analyse this file of declined transactions: the top decline reasons, their share, and ideas to reduce them.' }),
  item('payout-report', 'finance', 'writing',
    { title: 'تقرير الـpayouts اليومي', desc: 'رسالة قصيرة للفريق بحالة الدفعات.', lazy: 'اكتب رسالة قصيرة للفريق بحالة الـpayouts النهارده: اللي اتدفع [العدد والمبلغ]، المتأخر [العدد]، وسبب التأخير.' },
    { title: 'Daily payouts update', desc: 'A short message to the team on payout status.', lazy: "Write a short message to the team on today's payouts: paid [count and amount], delayed [count], and why." }),
  item('statement-request', 'finance', 'writing',
    { title: 'طلب كشف حساب', desc: 'طلب رسمي ومحدد لكشف حساب من البنك.', lazy: 'اكتب إيميل رسمي للبنك أطلب كشف حساب [رقم الحساب] من [تاريخ] لـ [تاريخ] بصيغة Excel.' },
    { title: 'Request a bank statement', desc: 'A precise, formal statement request.', lazy: 'Write a formal email asking the bank for the statement of account [account] from [date] to [date] in Excel format.' }),

  item('follow-up', 'emails', 'writing',
    { title: 'متابعة لطلب متأخر', desc: 'تذكير مهذب بس واضح بالمطلوب والميعاد.', lazy: 'اكتب إيميل متابعة لـ [مين] على طلب [إيه] اتبعت من [إمتى] ولسه مفيش رد، بنبرة مهذبة وحازمة.' },
    { title: 'Chase an overdue request', desc: 'A polite but clear reminder with a deadline.', lazy: 'Write a follow-up email to [who] about [what], sent on [when] with no reply yet; polite but firm.' }),
  item('angry-client', 'emails', 'writing',
    { title: 'رد على عميل متضايق', desc: 'رد هادي يعترف بالمشكلة ويقول الخطوة الجاية.', lazy: 'عميل بعت شكوى إن [المشكلة]. اكتبلي رد هادي يعتذر من غير ما يعترف بحاجة مش أكيدة، ويقول هنعمل إيه وإمتى.' },
    { title: 'Reply to an upset client', desc: 'A calm reply that owns the issue and gives the next step.', lazy: 'A client complained that [issue]. Write a calm reply that apologises without admitting anything unconfirmed and says what we will do and when.' }),
  item('approval', 'emails', 'writing',
    { title: 'طلب موافقة من المدير', desc: 'المطلوب والسبب والمخاطرة في سطور قليلة.', lazy: 'عايز أطلب موافقة مديري على [إيه]. اكتب إيميل قصير فيه المطلوب، ليه، والتكلفة أو المخاطرة.' },
    { title: 'Ask your manager for approval', desc: 'The ask, the reason and the risk in a few lines.', lazy: 'I need my manager to approve [what]. Write a short email with the ask, why, and the cost or risk.' }),
  item('delay-apology', 'emails', 'writing',
    { title: 'اعتذار عن تأخير', desc: 'اعتذار قصير بالسبب والميعاد الجديد.', lazy: 'اكتب اعتذار قصير لـ [مين] عن تأخير [إيه] بسبب [السبب]، والميعاد الجديد [التاريخ].' },
    { title: 'Apologise for a delay', desc: 'A short apology with the reason and a new date.', lazy: 'Write a short apology to [who] for the delay in [what] because of [reason], with the new date [date].' }),

  item('excel-compare', 'code', 'code',
    { title: 'فورمولا تقارن شيتين', desc: 'تطابق عمودين وتطلع المختلف.', lazy: 'عايز فورمولا Excel تقارن عمود [العمود] في شيت [الأول] بشيت [التاني] وتطلعلي القيم اللي مش موجودة في التاني.' },
    { title: 'Formula to compare two sheets', desc: 'Match two columns and list what differs.', lazy: 'I need an Excel formula that compares column [column] in sheet [first] with sheet [second] and lists values missing from the second.' }),
  item('apps-script-alert', 'code', 'automation',
    { title: 'سكريبت يبعت تنبيه', desc: 'Apps Script يبعت إيميل لما رقم يعدّي حد معين.', lazy: 'عايز Google Apps Script يبعتلي إيميل كل يوم الساعة [الساعة] لو أي قيمة في عمود [العمود] عدّت [الحد].' },
    { title: 'Script that sends an alert', desc: 'Apps Script that emails you when a value crosses a limit.', lazy: 'I need a Google Apps Script that emails me every day at [time] if any value in column [column] goes above [limit].' }),
  item('fix-bug', 'code', 'code',
    { title: 'صلّح خطأ في الكود', desc: 'وصف الخطأ والمتوقع وخطوات تكراره.', lazy: 'الكود ده بيطلع الخطأ [رسالة الخطأ] لما [إمتى]. المفروض يعمل [إيه]. صلّحه واشرحلي السبب.' },
    { title: 'Fix a bug', desc: 'The error, what should happen and how to reproduce it.', lazy: 'This code throws [error message] when [when]. It should [expected]. Fix it and explain the cause.' }),
  item('web-tool', 'code', 'code',
    { title: 'أداة ويب صغيرة', desc: 'صفحة واحدة تشتغل على الموبايل من غير سيرفر.', lazy: 'اعملي أداة ويب في صفحة واحدة تشتغل على الموبايل من غير سيرفر، بتعمل [إيه]، والبيانات تتحفظ على الجهاز.' },
    { title: 'A small web tool', desc: 'One page that works on a phone with no server.', lazy: 'Build me a one-page web tool that works on a phone with no server, that does [what], with data saved on the device.' }),

  item('week-plan', 'planning', 'planning',
    { title: 'خطة أسبوع شغل', desc: 'أولويات الأسبوع مقسمة على الأيام.', lazy: 'عندي الأسبوع ده [المهام]. رتبهالي حسب الأهمية ووزعها على الأيام من الأحد للخميس.' },
    { title: 'A work-week plan', desc: "The week's priorities spread across the days.", lazy: 'This week I have [tasks]. Rank them by importance and spread them across Sunday to Thursday.' }),
  item('learn-skill', 'planning', 'planning',
    { title: 'خطة أتعلم مهارة في شهر', desc: 'خطة يومية قصيرة بمصادر ومشاريع صغيرة.', lazy: 'عايز أتعلم [المهارة] في شهر، عندي [عدد] ساعة في اليوم. اعملي خطة أسبوعية بمصادر مجانية ومشروع صغير كل أسبوع.' },
    { title: 'Learn a skill in a month', desc: 'A short daily plan with resources and small projects.', lazy: 'I want to learn [skill] in a month with [number] hours a day. Make a weekly plan with free resources and a small project each week.' }),
  item('project-tasks', 'planning', 'planning',
    { title: 'قسّم مشروع لمهام', desc: 'من فكرة لقائمة مهام بمسؤول وميعاد.', lazy: 'عندي مشروع [المشروع] لازم يخلص [إمتى]. قسّمه لمهام صغيرة بترتيب التنفيذ وتقدير وقت لكل مهمة.' },
    { title: 'Break a project into tasks', desc: 'From an idea to a task list with owners and dates.', lazy: 'I have a project, [project], due [when]. Break it into small tasks in order, with a time estimate for each.' }),

  item('compare-tools', 'research', 'research',
    { title: 'قارن بين أداتين', desc: 'مقارنة في جدول وتوصية واضحة.', lazy: 'قارنلي بين [الأداة الأولى] و[الأداة التانية] من حيث السعر، السهولة، والمميزات اللي تهمني: [المميزات]، وقولي أنهي أنسب.' },
    { title: 'Compare two tools', desc: 'A comparison table and a clear recommendation.', lazy: 'Compare [tool one] and [tool two] on price, ease of use and the features I care about: [features], and tell me which fits best.' }),
  item('summarise-doc', 'research', 'research',
    { title: 'لخّص ملف أو تقرير', desc: 'أهم النقط والأرقام والمطلوب منك.', lazy: 'لخّصلي الملف ده في 5 نقط: أهم الأرقام، القرارات، والمطلوب مني بالظبط.' },
    { title: 'Summarise a file or report', desc: 'Key points, figures and what is needed from you.', lazy: 'Summarise this file in 5 points: the key figures, the decisions, and exactly what is needed from me.' }),
  item('market-scan', 'research', 'research',
    { title: 'مين المنافسين؟', desc: 'نظرة سريعة على السوق والمنافسين.', lazy: 'اعملي نظرة سريعة على سوق [المجال] في مصر: أهم 5 منافسين، أسعارهم، وإيه اللي مميز كل واحد.' },
    { title: 'Who are the competitors?', desc: 'A quick look at the market and competitors.', lazy: 'Give me a quick scan of the [industry] market: the top 5 competitors, their prices, and what sets each apart.' }),

  item('cv-tailor', 'career', 'writing',
    { title: 'ظبّط الـCV على وظيفة', desc: 'تعديل الـCV على إعلان وظيفة من غير مبالغة.', lazy: 'ظبطلي الـCV بتاعي على إعلان الوظيفة ده من غير ما تخترع خبرة: [الإعلان].' },
    { title: 'Tailor your CV to a job', desc: 'Adapt your CV to a job ad without inventing anything.', lazy: 'Tailor my CV to this job ad without inventing experience: [job ad].' }),
  item('linkedin-post', 'career', 'writing',
    { title: 'بوست LinkedIn عن إنجاز', desc: 'بوست قصير بالأرقام من غير مبالغة.', lazy: 'اكتب بوست LinkedIn قصير عن إني [الإنجاز]، فيه الرقم [الرقم] واللي اتعلمته، من غير مبالغة.' },
    { title: 'LinkedIn post about a win', desc: 'A short post with numbers, no bragging.', lazy: 'Write a short LinkedIn post about how I [achievement], with the number [figure] and what I learned, without bragging.' }),
  item('interview-prep', 'career', 'planning',
    { title: 'حضّرني لمقابلة شغل', desc: 'أسئلة متوقعة وإجابات من خبرتك.', lazy: 'عندي مقابلة لوظيفة [الوظيفة] في [الشركة]. اسألني أهم 10 أسئلة متوقعة وساعدني أجاوب من خبرتي.' },
    { title: 'Prepare me for an interview', desc: 'Likely questions and answers from your experience.', lazy: 'I have an interview for [role] at [company]. Ask me the 10 most likely questions and help me answer from my experience.' }),
  item('assistant', 'career', 'agent',
    { title: 'مساعد شخصي لشغلي', desc: 'تعليمات ثابتة لمساعد يفهم شغلك.', lazy: 'اعملي تعليمات لمساعد AI يساعدني في شغلي اليومي في [مجالك]: يرد بالعامية، مختصر، ويسألني لو فيه معلومة ناقصة.' },
    { title: 'A personal work assistant', desc: 'Standing instructions for an assistant that knows your job.', lazy: 'Write instructions for an AI assistant that helps with my daily work in [field]: brief, practical, and asks when information is missing.' }),

  item('social-image', 'media', 'image',
    { title: 'صورة لبوست سوشيال', desc: 'صورة بالستايل والمقاس المناسب للمنصة.', lazy: 'عايز صورة لبوست على [المنصة] عن [الموضوع]، ستايل بسيط وألوان [الألوان].' },
    { title: 'An image for a social post', desc: 'An image in the right style and size for the platform.', lazy: 'I want an image for a [platform] post about [topic], simple style, colours [colours].' }),
  item('promo-video', 'media', 'video',
    { title: 'فيديو قصير لإعلان', desc: 'مشاهد قصيرة تشد من أول ثانية.', lazy: 'اعمل فيديو قصير 15 ثانية لإعلان عن [المنتج]، طولي للموبايل، يشد من أول ثانية.' },
    { title: 'A short promo video', desc: 'Short shots that hook from the first second.', lazy: 'Make a 15-second vertical promo video for [product] that hooks from the first second.' }),
  item('logo', 'media', 'image',
    { title: 'لوجو بسيط', desc: 'فكرة لوجو نظيف بألوان محددة.', lazy: 'عايز لوجو بسيط لـ [الاسم]، فكرته [الفكرة]، ألوانه [الألوان]، يبان كويس صغير على الموبايل.' },
    { title: 'A simple logo', desc: 'A clean logo idea with set colours.', lazy: 'I want a simple logo for [name], idea [idea], colours [colours], that still reads well small on a phone.' }),
];

export const PICKS = ['recon-gap', 'follow-up', 'excel-compare', 'week-plan', 'summarise-doc', 'assistant', 'cv-tailor', 'social-image'];

export function discoverIn(cat) {
  if (cat === 'picks') return PICKS.map((id) => DISCOVER.find((x) => x.id === id)).filter(Boolean);
  return DISCOVER.filter((x) => x.cat === cat);
}
