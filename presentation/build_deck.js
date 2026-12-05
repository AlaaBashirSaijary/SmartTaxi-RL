// Simple, sequential Arabic deck: every slide ends by asking the question the next slide answers.
const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");
const SK = fs.readdirSync("/root/.claude/skills/synced").map(d => `/root/.claude/skills/synced/${d}/pptx`).find(p => fs.existsSync(p + "/scripts/apply_theme.js"));
const { applyTheme } = require(SK + "/scripts/apply_theme.js");
const RES = path.resolve(__dirname, "../results");
const TRACE = JSON.parse(fs.readFileSync(path.join(RES, "trace.json"), "utf8"));
const QROW = [36.87, 55.44, 62.28, 81.73, 43.79, 52.96]; // trained Q row of the state in slide 7 (from results/q_table.npz)
const AR_ACT = ["أعلى", "أسفل", "يمين", "يسار", "التقاط", "إنزال"];

const THEME = {
  name: "SmartTaxi", headFontFace: "Arial", bodyFontFace: "Arial",
  colors: { dk1: "1B2430", lt1: "FFFFFF", dk2: "0F2A3A", lt2: "F1F3F6",
    accent1: "1F6F8B", accent2: "F2B705", accent3: "E8743B", accent4: "2EA05A",
    accent5: "8A8F98", accent6: "C9D3DD", hlink: "1F6F8B", folHlink: "8A8F98" },
};
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: "Arial", bodyFontFace: "Arial" };
pres.title = "SmartTaxi RL";
const W = 13.33;
const APP_URL = "https://smarttaxi-rl-avulkggyepknmbbvnlk3rx.streamlit.app"; // live Streamlit app (verify the exact address in your Streamlit dashboard)

pres.defineSlideMaster({ title: "CONTENT", background: { color: "FFFFFF" }, objects: [],
  slideNumber: { x: 0.5, y: 7.05, w: 0.6, h: 0.3, fontSize: 11, color: "8A8F98" } });
pres.defineSlideMaster({ title: "DARK", background: { color: "0F2A3A" } });

const rtl = (o = {}) => Object.assign({ isTextBox: true, rtlMode: true, align: "right", valign: "top", margin: 0, fontSize: 18, color: "1B2430" }, o);
const ltr = (o = {}) => Object.assign({ isTextBox: true, rtlMode: false, align: "left", valign: "middle", margin: 0, fontSize: 18, color: "1B2430" }, o);
const hdr = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: "0F2A3A" }, align: "center", fontSize: 15 } });
const cell = (t, o = {}) => ({ text: String(t), options: Object.assign({ align: "center", fontSize: 15, fontFace: "Arial" }, o) });

function title(s, text, dark = false) {
  s.addText(text, rtl({ x: 0.6, y: 0.4, w: W - 1.2, h: 0.9, fontSize: 34, bold: true, valign: "middle", color: dark ? "FFFFFF" : "0F2A3A", objectName: "Title" }));
}
function card(s, x, y, w, h, fill = "F1F3F6", name = "Card") {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, fill: { color: fill }, line: { color: fill, width: 0 }, rectRadius: 0.12, objectName: name });
}
function badge(s, n, x, y, d = 0.6, fill = "F2B705", color = "0F2A3A") {
  s.addShape(pres.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: "Badge" });
  s.addText(String(n), { x, y, w: d, h: d, align: "center", valign: "middle", bold: true, fontSize: 20, color, margin: 0, isTextBox: true, objectName: "BadgeText" });
}
// the chain: every slide closes with the question the next slide answers
function next(s, q) {
  card(s, 0.6, 6.45, W - 1.2, 0.55, "E4EEF2", "NextStrip");
  s.addText([{ text: "السؤال التالي:  ", options: { bold: true, color: "1F6F8B" } }, { text: q, options: { color: "0F2A3A" } }],
    rtl({ x: 0.85, y: 6.45, w: W - 1.7, h: 0.55, fontSize: 18, valign: "middle" }));
}
const img = (s, f, x, y, w, h) => s.addImage({ path: path.join(RES, f), x, y, w, h });
const content = (t) => { const s = pres.addSlide({ masterName: "CONTENT" }); title(s, t); return s; };

// 1 ── Title
s = pres.addSlide({ masterName: "DARK" });
s.addImage({ path: path.join(__dirname, "cover.png"), x: 0.6, y: 0.55, w: 5.9, h: 6.35, altText: "خريطة المدينة ومسار السيارة بعد التعلّم" });
card(s, 9.35, 0.7, 3.4, 0.5, "F2B705", "TopicChip");
s.addText("التعلّم المعزّز  ·  Q-Learning", rtl({ x: 9.35, y: 0.7, w: 3.4, h: 0.5, fontSize: 16, bold: true, align: "center", valign: "middle", color: "0F2A3A" }));
s.addText("SmartTaxi RL", ltr({ x: 6.9, y: 1.4, w: 5.85, h: 1.2, fontSize: 54, bold: true, color: "F2B705", align: "right" }));
s.addText("كيف تتعلّم سيارة أجرة القيادة وحدها؟", rtl({ x: 6.9, y: 2.7, w: 5.85, h: 1.2, fontSize: 30, color: "FFFFFF", bold: true }));
card(s, 6.9, 4.05, 5.85, 1.5, "16384D", "AuthorCard");
s.addText([
  { text: "إعداد الطالبة:  ", options: { color: "C9D3DD" } }, { text: "ألاء", options: { bold: true, color: "FFFFFF", breakLine: true } },
  { text: "بإشراف الدكتورة:  ", options: { color: "C9D3DD" } }, { text: "ديمة بياعة", options: { bold: true, color: "FFFFFF" } },
], rtl({ x: 7.1, y: 4.05, w: 5.45, h: 1.5, fontSize: 24, valign: "middle", paraSpaceAfter: 6 }));
card(s, 6.9, 5.8, 5.85, 1.1, "FFFFFF", "LinkCard");
s.addText("افتح المشروع على الإنترنت", rtl({ x: 7.1, y: 5.85, w: 5.45, h: 0.5, fontSize: 20, bold: true, valign: "middle", hyperlink: { url: APP_URL, tooltip: "فتح تطبيق SmartTaxi RL" } }));
s.addText(APP_URL.replace("https://", ""), ltr({ x: 7.1, y: 6.35, w: 5.45, h: 0.45, fontSize: 14, align: "right", hyperlink: { url: APP_URL, tooltip: "فتح تطبيق SmartTaxi RL" } }));
s.addNotes("افتتاح: اسمي ألاء، والمشروع بإشراف الدكتورة ديمة بياعة. الصورة هي خريطة المدينة الحقيقية في المشروع ومسار سيارة بعد التعلّم. الرابط يفتح تطبيق الويب للتجربة المباشرة.");

// 2 ── Story
s = content("القصة: سيارة أجرة لا تعرف الطريق");
img(s, "game_screenshot.png", 0.6, 1.55, 6.9, 4.6);
s.addText([
  { text: "تريد أن توصّل راكبًا إلى وجهته", options: { bullet: true, breakLine: true, paraSpaceAfter: 18 } },
  { text: "لا أحد يخبرها أين تذهب", options: { bullet: true, breakLine: true, paraSpaceAfter: 18 } },
  { text: "ولا تعرف أين العوائق", options: { bullet: true, breakLine: true, paraSpaceAfter: 18 } },
  { text: "فتتعلّم من التجربة فقط", options: { bullet: true, bold: true, color: "1F6F8B" } },
], rtl({ x: 7.9, y: 1.8, w: 4.85, h: 4.2, fontSize: 24 }));
next(s, "كيف تتعلّم من التجربة؟");
s.addNotes("هذه لقطة من اللعبة: P الأخضر راكب، D الأزرق وجهة، المستطيل الأصفر هو السيارة، والمربعات الداكنة عوائق.");

// 3 ── Idea
s = content("الفكرة: جرّب، شاهد النتيجة، تذكّر");
const circ = [["جرّب", "تختار حركة", "1F6F8B", 11.1], ["نتيجة", "تأخذ نقاطًا أو تخسرها", "E8743B", 6.65], ["تذكّر", "تحفظ ما نفع في ذاكرتها", "2EA05A", 2.2]];
circ.forEach(c => {
  s.addShape(pres.ShapeType.ellipse, { x: c[3] - 1.2, y: 1.7, w: 2.4, h: 2.4, fill: { color: c[2] }, line: { color: c[2], width: 0 }, objectName: "Circle" });
  s.addText(c[0], { x: c[3] - 1.2, y: 1.7, w: 2.4, h: 2.4, align: "center", valign: "middle", bold: true, fontSize: 30, color: "FFFFFF", margin: 0, isTextBox: true, rtlMode: true });
  s.addText(c[1], rtl({ x: c[3] - 1.7, y: 4.3, w: 3.4, h: 0.5, fontSize: 20, align: "center", bold: true }));
});
[[9.75, 1.9], [5.3, 1.9]].forEach(a => s.addShape(pres.ShapeType.line, { x: a[0] - a[1], y: 2.9, w: a[1], h: 0, flipH: true, line: { color: "8A8F98", width: 4, endArrowType: "triangle" }, objectName: "Arrow" }));
card(s, 0.6, 5.2, W - 1.2, 1.0, "F1F3F6", "RepeatCard");
s.addText("نكرّر ذلك آلاف المرات حتى تصبح سائقة ماهرة", rtl({ x: 0.6, y: 5.2, w: W - 1.2, h: 1.0, fontSize: 24, bold: true, align: "center", valign: "middle", color: "0F2A3A" }));
next(s, "ما نوع البيئة التي تتحرك فيها السيارة؟");
s.addNotes("هذه هي كل فكرة التعلم المعزّز: تجربة، ثم نتيجة، ثم تعديل الذاكرة. الباقي تفاصيل لكل خطوة من هذه الثلاث.");

// 3b ── Environment type
s = content("ما نوع بيئتنا؟");
const envRows = [
  ["مراقَبة كليًا أم جزئيًا؟", "Fully / Partially observable", "كليًا: يرى الوكيل كل شيء (الشطرنج). جزئيًا: يُخفى جزء (البوكر، أو سيارة حقيقية بمستشعرات)", "كليًا", "تعرف السيارة الحالة كاملة: مكانها والراكب والوجهة وهل ركب"],
  ["حتمية أم عشوائية؟", "Deterministic / Stochastic", "حتمية: نفس الفعل ينتج نفس النتيجة دائمًا (الشطرنج). عشوائية: النتيجة تتغير (رمي النرد)", "حتمية", "فعل يمين ينقل خلية واحدة دائمًا (العشوائية فقط في اختيار المهمة)"],
  ["منفصلة أم مستمرة؟", "Discrete / Continuous", "منفصلة: حالات وأفعال عددها محدود (لوحة). مستمرة: قيم متصلة (قيادة حقيقية: سرعة وزاوية)", "منفصلة", "3200 حالة و6 أفعال فقط"],
  ["تتابعية أم لحظية؟", "Sequential / Episodic", "تتابعية: القرار يؤثر فيما بعده (القيادة). لحظية: كل قرار مستقل (تصنيف صورة)", "تتابعية", "كل حركة تغيّر المسافة المتبقية للهدف"],
];
const th = (txt) => ({ text: txt, options: { bold: true, color: "FFFFFF", fill: { color: "0F2A3A" }, align: "center", fontSize: 15 } });
const rowCells = envRows.map(r => [
  { text: [{ text: r[0], options: { bold: true, fontSize: 15, breakLine: true } }, { text: r[1], options: { fontSize: 11, color: "6B7280" } }], options: { align: "right", valign: "middle", rtlMode: true } },
  { text: r[2], options: { align: "right", valign: "middle", fontSize: 14, rtlMode: true } },
  { text: [{ text: "✔ " + r[3], options: { bold: true, fontSize: 16, color: "1F6F8B", breakLine: true } }, { text: r[4], options: { fontSize: 12 } }], options: { align: "right", valign: "middle", fill: { color: "E3F4EA" }, rtlMode: true } },
]);
s.addTable([[th("الخاصية"), th("الفرق بين النوعين"), th("لعبتنا")]].concat(rowCells).map(r => r.slice().reverse()),
  { x: 0.6, y: 1.4, w: 12.1, colW: [4.0, 5.6, 2.5], rowH: [0.45, 0.85, 0.85, 0.85, 0.85], border: { type: "solid", color: "C9D3DD", pt: 1 }, margin: [0.05, 0.12, 0.05, 0.12], objectName: "EnvTable" });
card(s, 0.6, 5.35, 12.1, 0.95, "0F2A3A", "EnvSummary");
s.addText([
  { text: "الخلاصة: مراقَبة كليًا، حتمية، منفصلة، تتابعية", options: { bold: true, fontSize: 20, color: "F2B705", breakLine: true } },
  { text: "وأيضًا ثابتة وبوكيل واحد، وهي من أبسط أنواع البيئات، ولذلك يكفي التعلّم الجدولي البسيط", options: { fontSize: 15, color: "FFFFFF" } },
], rtl({ x: 0.85, y: 5.35, w: 11.6, h: 0.95, valign: "middle" }));
next(s, "كيف نصف المسألة رسميًا؟");
s.addNotes("نصنّف بيئتنا بالخصائص المعروفة. مراقَبة كليًا: الحالة (x, y, p, d, b) تعطي السيارة كل ما تحتاجه. حتمية: نفس الفعل في نفس الحالة يعطي دائمًا نفس الحالة التالية والمكافأة، والعشوائية الوحيدة في اختيار مكان السيارة والراكب والوجهة عند بداية كل حلقة. منفصلة: 3200 حالة و6 أفعال. تتابعية: القرار يؤثر على الخطوات التالية. وأيضًا ثابتة (العوائق لا تتحرك) وبوكيل واحد. تنبيه: مراقَبة كليًا لا تعني أن الوكيل يعرف قواعد اللعبة، فهو يرى الحالة لكنه لا يعرف نتائج أفعاله مسبقًا ويتعلمها بالتجربة. وكلمة episodic في تصنيف البيئات تعني أن القرارات مستقلة عن بعضها، وهي غير كلمة الحلقة episode في التعلم المعزّز.");

// 4b ── MDP model
s = content("نموذج المسألة: عملية قرار ماركوف (MDP)");
const mdpRows = [
  ["S", "الحالات", "3200 حالة: (x, y, p, d, b)"],
  ["A", "الأفعال", "6 أفعال: 4 حركات والتقاط وإنزال"],
  ["T(s, a, s′)", "الانتقال", "حتمي: احتمال 1 للحالة التالية"],
  ["R", "المكافأة", "من +100 (توصيل) إلى −20 (اصطدام)"],
  ["γ", "الخصم", "0.95"],
];
const mth = (txt) => ({ text: txt, options: { bold: true, color: "FFFFFF", fill: { color: "0F2A3A" }, align: "center", fontSize: 15 } });
const mdpCells = mdpRows.map(r => [
  { text: r[0], options: { align: "center", valign: "middle", bold: true, fontSize: 17, color: "1F6F8B", fontFace: "Cambria" } },
  { text: r[1], options: { align: "right", valign: "middle", bold: true, fontSize: 15, rtlMode: true } },
  { text: r[2], options: { align: "right", valign: "middle", fontSize: 14, rtlMode: true } },
]);
s.addTable([[mth("الرمز"), mth("المعنى"), mth("في مشروعنا")]].concat(mdpCells).map(r => r.slice().reverse()),
  { x: 5.4, y: 1.4, w: 7.35, colW: [4.0, 1.75, 1.6], rowH: [0.45, 0.55, 0.55, 0.55, 0.55, 0.55], border: { type: "solid", color: "C9D3DD", pt: 1 }, margin: [0.03, 0.1, 0.03, 0.1], objectName: "MdpTable" });
card(s, 0.6, 1.4, 4.6, 3.2, "F1F3F6", "LearnerCard");
s.addText("الوكيل المتعلّم: أربعة عناصر", rtl({ x: 0.75, y: 1.5, w: 4.3, h: 0.45, fontSize: 17, bold: true, color: "1F6F8B" }));
s.addText([
  { text: "العنصر المتعلّم: قاعدة التحديث", options: { breakLine: true, paraSpaceAfter: 8 } },
  { text: "عنصر الأداء: اختيار أعلى درجة", options: { breakLine: true, paraSpaceAfter: 8 } },
  { text: "الناقد: دالة المكافأة", options: { breakLine: true, paraSpaceAfter: 8 } },
  { text: "مولّد المسائل: الاستكشاف العشوائي", options: {} },
], rtl({ x: 0.75, y: 2.0, w: 4.3, h: 2.5, fontSize: 16 }));
card(s, 0.6, 4.85, 12.15, 1.3, "0F2A3A", "MarkovCard");
s.addText([
  { text: "خاصية ماركوف", options: { bold: true, fontSize: 20, color: "F2B705", breakLine: true } },
  { text: "الحالة التالية تعتمد على الحالة والفعل الحاليين فقط، ولا تحتاج السيارة إلى تاريخ الحركات السابقة", options: { fontSize: 17, color: "FFFFFF" } },
], rtl({ x: 0.85, y: 4.85, w: 11.7, h: 1.3, valign: "middle" }));
next(s, "ماذا ترى السيارة قبل أن تقرّر؟");
s.addNotes("هذه هي الصياغة الرسمية للمسألة كما في المحاضرات: خماسية S وA وT وR وγ. الحالات 3200، والأفعال 6، والانتقال حتمي أي احتماله 1، والمكافآت كما رأينا، وγ تساوي 0.95. خاصية ماركوف: الحالة التي نستخدمها تحتوي كل ما يلزم للقرار، فلا حاجة للتاريخ. وعلى اليسار: السيارة وكيل متعلّم بالعناصر الأربعة: العنصر المتعلّم هو قاعدة تحديث Q، وعنصر الأداء هو اختيار أعلى درجة، والناقد هو المكافأة، ومولّد المسائل هو الاستكشاف عبر ε.");

// 4 ── State
s = content("ماذا ترى السيارة؟ هذه هي «الحالة»");
const st = [["x", "مكان السيارة (عمود)", "1"], ["y", "مكان السيارة (صف)", "0"], ["p", "الراكب المنتظر", "P0"], ["d", "الوجهة المطلوبة", "D0"], ["b", "هل الراكب معها؟", "لا"]];
st.forEach((c, i) => {
  const x = 10.4 - i * 2.45;
  card(s, x, 1.55, 2.3, 2.7, "F1F3F6", "StateCard");
  s.addText(c[0], ltr({ x, y: 1.65, w: 2.3, h: 0.8, fontSize: 36, bold: true, align: "center", color: "1F6F8B", fontFace: "Cambria" }));
  s.addText(c[1], rtl({ x: x + 0.12, y: 2.5, w: 2.06, h: 0.9, fontSize: 17, bold: true, align: "center" }));
  s.addText([{ text: "مثال: ", options: { color: "6B7280" } }, { text: c[2], options: { bold: true, color: "E8743B" } }], rtl({ x: x + 0.12, y: 3.5, w: 2.06, h: 0.5, fontSize: 20, align: "center" }));
});
s.addText("كل تركيبة من هذه الخمس معلومات اسمها حالة، وعددها الممكن:", rtl({ x: 0.6, y: 4.55, w: W - 1.2, h: 0.5, fontSize: 20 }));
s.addText("10 × 10 × 4 × 4 × 2  =  3200", ltr({ x: 0.6, y: 5.1, w: W - 1.2, h: 0.9, fontSize: 44, bold: true, align: "center", color: "0F2A3A" }));
next(s, "وماذا تستطيع أن تفعل في كل حالة؟");
s.addNotes("المدينة 10 في 10 خلايا، 4 أماكن للركاب، 4 وجهات، والراكب إما معها أو لا. المهم: الحالة تلخص كل ما يلزم لاتخاذ القرار.");

// 5 ── Actions
s = content("ماذا تفعل؟ ستة أفعال فقط");
AR_ACT.forEach((a, i) => {
  const x = 10.8 - i * 2.03;
  card(s, x, 1.55, 1.9, 1.2, i < 4 ? "1F6F8B" : "E8743B", "ActionCard");
  s.addText([{ text: a, options: { bold: true, fontSize: 24, breakLine: true } }, { text: i < 4 ? "حركة" : "خدمة", options: { fontSize: 15 } }], { x, y: 1.55, w: 1.9, h: 1.2, align: "center", valign: "middle", color: "FFFFFF", isTextBox: true, margin: 0, rtlMode: true });
});
card(s, 6.8, 3.05, 5.95, 1.55, "F1F3F6", "MoveCard");
s.addText("الحركة: خلية واحدة في الاتجاه المختار", rtl({ x: 7.0, y: 3.15, w: 5.55, h: 0.5, fontSize: 19, bold: true, color: "1F6F8B" }));
s.addText("مثال: «يمين» تنقلها من (4,5) إلى (5,5)", rtl({ x: 7.0, y: 3.75, w: 5.55, h: 0.7, fontSize: 18 }));
card(s, 0.6, 3.05, 5.95, 1.55, "F1F3F6", "WallCard");
s.addText("العائق: تبقى مكانها وتخسر نقاطًا", rtl({ x: 0.8, y: 3.15, w: 5.55, h: 0.5, fontSize: 19, bold: true, color: "E8743B" }));
s.addText("إذا كانت الخلية القادمة جدارًا أو خارج الخريطة", rtl({ x: 0.8, y: 3.75, w: 5.55, h: 0.7, fontSize: 18 }));
card(s, 0.6, 4.85, W - 1.2, 1.3, "E4EEF2", "PickCard");
s.addText("التقاط وإنزال ينجحان فقط في المكان الصحيح: الالتقاط عند الراكب، والإنزال عند الوجهة", rtl({ x: 0.85, y: 4.85, w: W - 1.7, h: 1.3, fontSize: 20, bold: true, valign: "middle", color: "0F2A3A" }));
next(s, "كيف تعرف السيارة أن فعلها كان جيدًا؟");
s.addNotes("لا توجد سرعة أو اتجاه للسيارة: كل فعل يحرّكها خلية واحدة فقط. هذا يبقي المسألة بسيطة وقابلة للحساب.");

// 6 ── Rewards
s = content("كيف تعرف؟ بالنقاط (المكافآت)");
const big = [["+100", "توصيل الراكب للوجهة", "2EA05A"], ["−1", "كل خطوة تمر", "8A8F98"], ["−20", "الاصطدام بعائق", "E8743B"]];
big.forEach((b, i) => {
  const x = 8.85 - i * 4.1;
  card(s, x, 1.55, 3.9, 2.3, "F1F3F6", "RewardCard");
  s.addText(b[0], ltr({ x, y: 1.65, w: 3.9, h: 1.3, fontSize: 60, bold: true, align: "center", color: b[2] }));
  s.addText(b[1], rtl({ x: x + 0.1, y: 3.0, w: 3.7, h: 0.6, fontSize: 21, bold: true, align: "center" }));
});
const small = [["+15", "التقاط الراكب الصحيح", "2EA05A"], ["−10", "التقاط أو إنزال خاطئ", "E8743B"], ["−15", "انتهاء الوقت دون توصيل", "E8743B"]];
small.forEach((b, i) => {
  const x = 8.85 - i * 4.1;
  card(s, x, 4.1, 3.9, 1.8, "F1F3F6", "RewardCard");
  s.addText(b[0], ltr({ x, y: 4.15, w: 3.9, h: 0.95, fontSize: 40, bold: true, align: "center", color: b[2] }));
  s.addText(b[1], rtl({ x: x + 0.1, y: 5.1, w: 3.7, h: 0.6, fontSize: 18, align: "center" }));
});
next(s, "أين تحفظ السيارة ما تتعلّمه؟");
s.addNotes("خسارة نقطة في كل خطوة تجعلها تفضّل الطريق الأقصر. الاصطدام والأخطاء تكلّف أكثر.");

// 7 ── Q table
s = content("الذاكرة: جدول Q يعطي «درجة» لكل فعل");
const qMax = QROW.indexOf(Math.max(...QROW));
const qRows = [
  [cell("قبل التدريب", { bold: true })].concat(AR_ACT.map(() => cell("0.0", { color: "8A8F98" }))),
  [cell("بعد التدريب", { bold: true })].concat(QROW.map((v, i) => cell(v.toFixed(1), i === qMax ? { bold: true, fill: { color: "F2B705" } } : {}))),
];
s.addTable([[hdr("")].concat(AR_ACT.slice().map(hdr)), ...qRows].map(r => r.slice().reverse()),
  { x: 0.6, y: 1.6, w: W - 1.2, colW: [1.6, 1.6, 1.6, 1.6, 1.6, 1.6, 2.5], rowH: 0.65, border: { type: "solid", color: "C9D3DD", pt: 1 }, objectName: "QTable" });
s.addText("الصف = حالة واحدة (مثلًا: السيارة عند (1,0) والراكب عند P0 والوجهة D0)", rtl({ x: 0.6, y: 3.7, w: W - 1.2, h: 0.5, fontSize: 18 }));
s.addText("العمود = فعل، والرقم = درجته", rtl({ x: 0.6, y: 4.2, w: W - 1.2, h: 0.5, fontSize: 18 }));
card(s, 0.6, 4.85, W - 1.2, 1.35, "E4EEF2", "RuleCard");
s.addText("القاعدة: تختار السيارة الفعل صاحب أعلى درجة. هنا هو «يسار» لأن الراكب على يسارها", rtl({ x: 0.85, y: 4.85, w: W - 1.7, h: 1.35, fontSize: 21, bold: true, valign: "middle", color: "0F2A3A" }));
next(s, "كيف تتغيّر هذه الأرقام؟ هذا هو التعلّم");
s.addNotes("الجدول يبدأ كله أصفارًا، والتدريب يملؤه بأرقام تعني: كم أتوقع أن أجمع من نقاط إن فعلت هذا الفعل هنا. الأرقام في الصف الثاني حقيقية من التدريب.");

// 8 ── Learning rule
s = content("كيف تتعلّم؟ ثلاث خطوات بعد كل حركة");
const steps = [["1", "تنفّذ الفعل وتأخذ المكافأة r"], ["2", "تحسب الهدف: المكافأة الآن + أفضل درجة في المكان الجديد"], ["3", "تقرّب درجتها القديمة من الهدف بخطوة صغيرة"]];
steps.forEach((t, i) => { const y = 1.55 + i * 1.0; badge(s, t[0], 12.15, y + 0.1); card(s, 6.0, y, 6.0, 0.8, "F1F3F6", "StepCard"); s.addText(t[1], rtl({ x: 6.15, y, w: 5.7, h: 0.8, fontSize: 17, valign: "middle", bold: true })); });
card(s, 0.6, 1.55, 5.1, 2.8, "0F2A3A", "FormulaCard");
s.addText([{ text: "target = r + γ × max Q(next)", options: { breakLine: true } }, { text: " ", options: { breakLine: true, fontSize: 10 } }, { text: "Q  ←  Q + α × ( target − Q )", options: {} }], ltr({ x: 0.75, y: 1.6, w: 4.8, h: 2.7, fontSize: 21, bold: true, color: "F2B705", fontFace: "Arial" }));
card(s, 6.0, 4.6, 6.0, 1.6, "F1F3F6", "AlphaCard");
s.addText("α (ألفا): حجم الخطوة، قيمتها 0.1", rtl({ x: 6.15, y: 4.7, w: 5.7, h: 0.7, fontSize: 19, bold: true, color: "1F6F8B", valign: "middle" }));
s.addText("γ (غاما): أهمية المستقبل، قيمتها 0.95", rtl({ x: 6.15, y: 5.4, w: 5.7, h: 0.7, fontSize: 19, bold: true, color: "E8743B", valign: "middle" }));
card(s, 0.6, 4.6, 5.1, 1.6, "F1F3F6", "WordsCard");
s.addText("بالكلمات: لا نقفز إلى الهدف، بل نتحرّك نحوه قليلًا في كل مرة", rtl({ x: 0.75, y: 4.6, w: 4.8, h: 1.6, fontSize: 18, valign: "middle" }));
next(s, "لنجرّب هذه الخطوات بأرقام حقيقية");
s.addNotes("target تعني ما يجب أن تكون عليه الدرجة حسب ما رأينا للتو. نقترب منه بنسبة صغيرة α حتى لا نتأثر بتجربة واحدة محظوظة أو سيئة.");

// 9 ── Numeric example (explicit substitution)
s = content("مثال بالأرقام: كيف نعوّض في المعادلة؟");
const chips = [
  ["r = 14", "المكافأة: 15 للالتقاط ناقص 1 للخطوة"],
  ["max Q(next) = 20", "أفضل درجة في المكان التالي (رقم افتراضي للتوضيح، وفي التدريب تُقرأ من الجدول)"],
  ["γ = 0.95", "أهمية المستقبل"],
  ["α = 0.1", "حجم الخطوة"],
];
chips.forEach((c, i) => {
  const x = i % 2 === 0 ? 4.4 : 0.6, y = i < 2 ? 1.45 : 2.45;
  card(s, x, y, 3.6, 0.9, "F1F3F6", "ChipCard");
  s.addText(c[0], ltr({ x: x + 0.1, y: y + 0.03, w: 3.4, h: 0.35, fontSize: 18, bold: true, color: "1F6F8B", align: "right" }));
  s.addText(c[1], rtl({ x: x + 0.1, y: y + 0.38, w: 3.4, h: 0.5, fontSize: 12, color: "1B2430" }));
});
s.addText("الخطوة 1: نحسب الهدف", rtl({ x: 0.6, y: 3.45, w: 7.4, h: 0.4, fontSize: 17, bold: true }));
s.addText("target = r + γ × max Q(next) = 14 + 0.95 × 20 = 33", ltr({ x: 0.6, y: 3.85, w: 7.4, h: 0.5, fontSize: 20, bold: true, color: "E8743B", align: "center" }));
s.addText("الخطوة 2: نعوّض بالقيمة القديمة في كل مرة، ونضرب الفرق في 0.1", rtl({ x: 0.6, y: 4.45, w: 7.4, h: 0.4, fontSize: 16, bold: true }));
const subs = ["Q = 0 + 0.1 × (33 − 0) = 3.30", "Q = 3.30 + 0.1 × (33 − 3.30) = 6.27", "Q = 6.27 + 0.1 × (33 − 6.27) = 8.94"];
subs.forEach((l, i) => {
  const y = 4.9 + i * 0.5;
  card(s, 0.6, y, 7.4, 0.44, "E4EEF2", "SubCard");
  s.addText(l, ltr({ x: 0.7, y, w: 7.2, h: 0.44, fontSize: 17, bold: true, color: "0F2A3A", align: "center" }));
});
s.addImage({ path: path.join(__dirname, "chart_q_example.png"), x: 8.3, y: 1.5, w: 4.45, h: 3.2, altText: "Q تقترب من الهدف 33 مع كل تحديث" });
s.addText("المرة 1، المرة 2، المرة 3: كل سطر يستخدم نتيجة السطر الذي قبله كقيمة قديمة", rtl({ x: 8.3, y: 4.85, w: 4.45, h: 1.3, fontSize: 15 }));
next(s, "من أين تأتي أرقام المسار الكامل في الجدول التالي؟");
s.addNotes("نقرأ السطور من اليمين: الهدف يُحسب مرة واحدة هنا لأن الحالة التالية ثابتة في هذا المثال. في المرة الأولى القيمة القديمة 0 فنضيف 0.1 من الفرق 33، أي 3.30. في الثانية القيمة القديمة صارت 3.30 فالفرق 29.70 ونضيف 2.97. في الثالثة الفرق 26.73 ونضيف 2.673 فنصل 8.943 ونقرّب إلى 8.94. الرقمان 14 و20: الأول مكافأة الالتقاط الصافية (15 ناقص 1)، والثاني افتراضي للتوضيح، وفي التدريب الحقيقي نقرأ أفضل قيمة تالية من الجدول نفسه.");

// 10 ── Where the path numbers come from
s = content("من أين جاءت أرقام جدول المسار؟ الحساب بالتعويض");
const calc = [
  { x: 6.8, y: 1.45, title: "المرة 1، الخطوة 7 (إنزال)", note: "المكافأة 99، والحالة نهائية فلا حد مستقبلي", lines: ["Q = 0 + 0.1 × (99 − 0) = 9.9"], col: "2EA05A" },
  { x: 0.6, y: 1.45, title: "المرة 1، الخطوة 2 (التقاط)", note: "المكافأة 14، وأفضل قيمة تالية ما زالت 0", lines: ["Q = 0 + 0.1 × (14 + 0.95 × 0 − 0) = 1.4"], col: "1F6F8B" },
  { x: 6.8, y: 3.85, title: "المرة 1، الخطوة 6 (يمين)", note: "المكافأة −1، وأفضل قيمة تالية ما زالت 0", lines: ["Q = 0 + 0.1 × (−1 + 0.95 × 0 − 0) = −0.1"], col: "8A8F98" },
  { x: 0.6, y: 3.85, title: "المرة 2، الخطوة 6 (يمين)", note: "أفضل قيمة تالية صارت 9.9 بعد المرة الأولى", lines: ["target = −1 + 0.95 × 9.9 = 8.405", "Q = −0.1 + 0.1 × (8.405 − (−0.1)) = 0.75"], col: "E8743B" },
];
calc.forEach(c => {
  card(s, c.x, c.y, 5.95, 2.25, "F1F3F6", "CalcCard");
  s.addText(c.title, rtl({ x: c.x + 0.15, y: c.y + 0.1, w: 5.65, h: 0.45, fontSize: 18, bold: true, color: c.col }));
  s.addText(c.note, rtl({ x: c.x + 0.15, y: c.y + 0.58, w: 5.65, h: 0.45, fontSize: 14 }));
  c.lines.forEach((l, i) => s.addText(l, ltr({ x: c.x + 0.15, y: c.y + 1.1 + i * 0.5, w: 5.65, h: 0.5, fontSize: 16, bold: true, color: "0F2A3A", align: "right" })));
});
next(s, "كيف يبدو الجدول كله بعد تكرار المسار عدة مرات؟");
s.addNotes("هذه أربع عمليات حسابية فقط من الجدول التالي. الإنزال: مكافأته 99 وهو نهاية الحلقة، فالهدف 99 والقيمة القديمة 0 فتصبح 9.9. الالتقاط: مكافأته 14 وأفضل قيمة تالية صفر في أول مرة فتصبح 1.4. خطوة عادية: مكافأتها ناقص واحد فتصبح ناقص 0.1. وفي المرة الثانية، الخطوة 6 ترى أن الحالة التالية صارت قيمتها 9.9، فالهدف = −1 + 0.95 × 9.9 = 8.405 والقيمة تصبح 0.75. هكذا وصلت المكافأة من الإنزال إلى الخطوة التي قبله.");

// 11 ── Backward propagation
s = content("الجدول كله بعد تكرار المسار");
const snapKeys = ["1", "3", "10", "50"];
const lastRow = TRACE.steps.length - 1;
const bpRows = TRACE.steps.map((t, i) => [cell(`${t.step}: ${AR_ACT[t.action]}`, { bold: true })]
  .concat(snapKeys.map(k => cell(TRACE.snapshots[k][i].toFixed(1), i === lastRow && k === "1" ? { fill: { color: "F2B705" }, bold: true } : {})))
  .concat([cell(t.q_chosen.toFixed(1), { color: "1F6F8B", bold: true })]));
s.addTable([[hdr("الخطوة"), hdr("بعد 1"), hdr("بعد 3"), hdr("بعد 10"), hdr("بعد 50"), hdr("بعد التدريب")]].concat(bpRows).map(r => r.slice().reverse()),
  { x: 4.9, y: 1.55, w: 7.85, colW: [1.4, 1.3, 1.2, 1.2, 1.2, 1.55], rowH: 0.52, border: { type: "solid", color: "C9D3DD", pt: 1 }, objectName: "PropagationTable" });
card(s, 0.6, 1.55, 4.0, 4.2, "F1F3F6", "WhyCard");
s.addText([
  { text: "نمرّر المسار نفسه من جدول أصفار", options: { breakLine: true, bold: true, color: "1F6F8B", paraSpaceAfter: 12 } },
  { text: "المرة 1: الإنزال فقط يعرف أن هناك مكافأة", options: { breakLine: true, paraSpaceAfter: 12 } },
  { text: "كل مرة تتقدّم المعلومة خطوة إلى الخلف", options: { breakLine: true, paraSpaceAfter: 12 } },
  { text: "بعد آلاف الحلقات تعرف كل خطوة قيمتها", options: {} },
], rtl({ x: 0.75, y: 1.75, w: 3.7, h: 3.9, fontSize: 20 }));
s.addText("كل عمود = عدد مرات تمرير المسار كله. المربع الأصفر هو 9.9 من الحساب في الشريحة السابقة", rtl({ x: 4.9, y: 5.75, w: 7.85, h: 0.6, fontSize: 14, color: "6B7280" }));
next(s, "هل تكرّر السيارة نفس الأفعال دائمًا؟");
s.addNotes("هذه الشريحة هي قلب الخوارزمية: لا يوجد من يخبر السيارة بقيمة الخطوة الأولى، لكن المكافأة النهائية تنتشر للخلف بفضل جزء المستقبل في المعادلة.");

// 11 ── Exploration
s = content("هل تجرّب أم تستفيد مما تعلّمت؟ (ε)");
s.addImage({ path: path.join(__dirname, "chart_epsilon.png"), x: 0.6, y: 1.45, w: 6.3, h: 3.4, altText: "تناقص قيمة epsilon مع حلقات التدريب" });
card(s, 7.2, 1.55, 5.55, 1.5, "F1F3F6", "TryCard");
s.addText("تجرّب: تختار فعلًا عشوائيًا لتكتشف طرقًا جديدة", rtl({ x: 7.4, y: 1.55, w: 5.15, h: 1.5, fontSize: 19, bold: true, valign: "middle", color: "E8743B" }));
card(s, 7.2, 3.25, 5.55, 1.5, "F1F3F6", "UseCard");
s.addText("تستفيد: تختار الفعل صاحب أعلى درجة", rtl({ x: 7.4, y: 3.25, w: 5.15, h: 1.5, fontSize: 19, bold: true, valign: "middle", color: "2EA05A" }));
[["100%", "تجريب في البداية"], ["37%", "بعد 1000 حلقة"], ["5%", "بعد 3000 حلقة وما بعدها"]].forEach((t, i) => {
  const x = 8.85 - i * 4.1;
  card(s, x, 5.0, 3.9, 1.3, "E4EEF2", "EpsStat");
  s.addText(t[0], ltr({ x: x + 2.2, y: 5.0, w: 1.6, h: 1.3, fontSize: 32, bold: true, color: "1F6F8B", align: "center" }));
  s.addText(t[1], rtl({ x: x + 0.1, y: 5.0, w: 2.1, h: 1.3, fontSize: 16, valign: "middle", bold: true }));
});
next(s, "كيف يجتمع كل ذلك في تدريب واحد؟");
s.addNotes("ε هي احتمال التجريب. نخفّضها بعد كل حلقة بضربها في 0.999 حتى تصل إلى 0.05. في الاسترجاع: التجريب في البداية ثم الاعتماد على الذاكرة.");

// 12 ── Training loop
s = content("التدريب: نكرّر الخطوات 30000 مرة");
const loop = ["نبدأ مهمة جديدة: راكب ووجهة عشوائيان", "السيارة تختار فعلًا: تجريب أو أعلى درجة", "تنفّذه وتأخذ المكافأة", "نحدّث درجة هذا الفعل في الجدول", "نكرّر حتى التوصيل، ثم نبدأ مهمة جديدة"];
loop.forEach((t, i) => { const y = 1.55 + i * 0.95; badge(s, i + 1, 12.15, y + 0.1); card(s, 6.5, y, 5.5, 0.8, "F1F3F6", "LoopCard"); s.addText(t, rtl({ x: 6.65, y, w: 5.2, h: 0.8, fontSize: 17, valign: "middle", bold: true })); });
img(s, "training_success.png", 0.6, 1.6, 5.6, 3.2);
s.addText("نسبة النجاح (الأزرق) ترتفع كلما قلّ التجريب (البرتقالي)", rtl({ x: 0.6, y: 4.9, w: 5.6, h: 0.6, fontSize: 16 }));
card(s, 0.6, 5.55, 5.6, 0.75, "E4EEF2", "TryLinkCard");
s.addText("جرّب التدريب بنفسك على الإنترنت", rtl({ x: 0.8, y: 5.55, w: 5.2, h: 0.75, fontSize: 18, bold: true, valign: "middle", hyperlink: { url: APP_URL, tooltip: "فتح التطبيق" } }));
next(s, "هل نجحت السيارة فعلًا في التعلّم؟");
s.addNotes("30000 حلقة تستغرق نحو نصف دقيقة على الجهاز الذي جرّبناه. بعد حوالي 3000 حلقة يصل التجريب إلى الحد الأدنى ويبدأ النجاح بالاستقرار.");

// 13 ── Results
s = content("النتيجة: قبل التعلّم وبعده");
const panels = [
  { x: 6.85, name: "سيارة عشوائية", fill: "F1F3F6", txt: "1B2430", num: "8A8F98", rows: [["0.8%", "نسبة النجاح"], ["149.6", "عدد الخطوات"], ["23.2", "مرات الاصطدام"]] },
  { x: 0.6, name: "بعد التعلّم", fill: "1F6F8B", txt: "FFFFFF", num: "F2B705", rows: [["100%", "نسبة النجاح"], ["20.8", "عدد الخطوات"], ["0", "مرات الاصطدام"]] },
];
panels.forEach(p => {
  card(s, p.x, 1.55, 5.9, 4.35, p.fill, "ResultPanel");
  s.addText(p.name, rtl({ x: p.x + 0.2, y: 1.65, w: 5.5, h: 0.7, fontSize: 26, bold: true, color: p.txt, valign: "middle" }));
  p.rows.forEach((r, i) => {
    const y = 2.45 + i * 1.1;
    s.addText(r[0], ltr({ x: p.x + 0.3, y, w: 2.5, h: 1.0, fontSize: 44, bold: true, color: p.num }));
    s.addText(r[1], rtl({ x: p.x + 2.9, y, w: 2.8, h: 1.0, fontSize: 22, color: p.txt, valign: "middle" }));
  });
});
s.addText("اختبار على 500 مهمة بنفس الظروف لكلتا السيارتين", rtl({ x: 0.6, y: 5.98, w: W - 1.2, h: 0.35, fontSize: 14, color: "6B7280" }));
next(s, "كيف نتأكد أن الجدول قريب من الحل الأمثل؟");
s.addNotes("السيارة العشوائية تنجح في أقل من واحد في المئة. بعد 10 آلاف حلقة فقط كانت النسبة 95.6 في المئة، وبعد 30 ألفًا 100 في المئة.");

// 13b ── Q-Learning vs Value / Policy Iteration
s = content("Q-Learning مقابل Value / Policy Iteration");
const viRows = [
  ["Value Iteration", "نعم: النموذج كاملًا (T وR)", "تكرّر تحديث بيلمان على قيم الحالات حتى التقارب", "استعملناها للتحقق فقط"],
  ["Policy Iteration", "نعم: النموذج كاملًا (T وR)", "تقيّم سياسة ثم تحسّنها بالتناوب", "غير مستخدمة"],
  ["Q-Learning", "لا: تتعلّم من العينات", "تحدّث Q بعد كل خطوة بالفرق الزمني", "هي طريقتنا"],
];
const vth = (txt) => ({ text: txt, options: { bold: true, color: "FFFFFF", fill: { color: "0F2A3A" }, align: "center", fontSize: 15 } });
const viCells = viRows.map((r, i) => [
  { text: r[0], options: { align: "right", valign: "middle", bold: true, fontSize: 15, rtlMode: true, ...(i === 2 ? { fill: { color: "E3F4EA" } } : {}) } },
  { text: r[1], options: { align: "right", valign: "middle", fontSize: 14, rtlMode: true, ...(i === 2 ? { fill: { color: "E3F4EA" } } : {}) } },
  { text: r[2], options: { align: "right", valign: "middle", fontSize: 14, rtlMode: true, ...(i === 2 ? { fill: { color: "E3F4EA" } } : {}) } },
  { text: r[3], options: { align: "right", valign: "middle", fontSize: 14, bold: i === 2, rtlMode: true, ...(i === 2 ? { fill: { color: "E3F4EA" } } : {}) } },
]);
s.addTable([[vth("الطريقة"), vth("هل تحتاج نموذج البيئة؟"), vth("كيف تعمل"), vth("في مشروعنا")]].concat(viCells).map(r => r.slice().reverse()),
  { x: 0.6, y: 1.4, w: 12.15, colW: [2.2, 4.2, 3.3, 2.45], rowH: [0.45, 0.7, 0.7, 0.7], border: { type: "solid", color: "C9D3DD", pt: 1 }, margin: [0.03, 0.1, 0.03, 0.1], objectName: "ViTable" });
s.addText("اختبار: حسبنا الحل الأمثل بـ Value Iteration بالنموذج الحقيقي وقارنّاه بما تعلّمته السيارة", rtl({ x: 0.6, y: 4.1, w: 12.15, h: 0.45, fontSize: 17, bold: true }));
const viStats = [["87.080", "قيمة الالتقاط في حالة البداية: Value Iteration والجدول المتعلَّم متطابقان"], ["20.54  |  20.76", "متوسط خطوات الحل الأمثل مقابل السيارة المتعلّمة"], ["98.6%", "من أفعال السيارة مثلى في الحالات التي زارتها"]];
viStats.forEach((v, i) => {
  const x = 8.85 - i * 4.1;
  card(s, x, 4.65, 3.9, 1.6, "F1F3F6", "ViStat");
  s.addText(v[0], ltr({ x, y: 4.7, w: 3.9, h: 0.75, fontSize: 30, bold: true, color: "1F6F8B", align: "center" }));
  s.addText(v[1], rtl({ x: x + 0.15, y: 5.45, w: 3.6, h: 0.75, fontSize: 13, align: "center" }));
});
next(s, "ماذا تعلّمنا؟");
s.addNotes("في المحاضرات: Value Iteration وPolicy Iteration تحتاجان نموذج البيئة كاملًا، أي T وR، فهما تخطيط وليستا تعلّمًا. Q-Learning لا يعرف T ولا R ويتعلّم من العينات. بما أن لدينا محاكاة، استطعنا حساب الحل الأمثل بـ Value Iteration (تقاربت بعد 36 تكرارًا) ومقارنته بجدول Q الذي تعلّمته السيارة. النتيجة: قيمة الالتقاط في حالة البداية متطابقة 87.080، ومتوسط الخطوات 20.76 مقابل 20.54 للأمثل، وفي 89.6% من المهام طول المسار مساوٍ للأمثل، والفعل المختار أمثل في 98.6% من الحالات التي زارتها السيارة. للأمانة العلمية: على كل الحالات الصالحة النسبة 81.4% لأن الحالات النادرة لم تُتعلَّم تمامًا. الكود: experiments/value_iteration.py.");

// 14 ── Conclusion
s = pres.addSlide({ masterName: "DARK" }); title(s, "الخلاصة", true);
const sum = ["الحالة هي ما تراه السيارة (3200 حالة)", "الأفعال والمكافآت: ماذا تفعل وكيف تُقيَّم", "جدول Q يحفظ درجة كل فعل في كل حالة", "التعلّم: تحريك الدرجة نحو الهدف بعد كل حركة", "بعض التجريب أولًا ثم الاستفادة (ε)"];
sum.forEach((t, i) => { const y = 1.55 + i * 0.85; badge(s, i + 1, 12.1, y + 0.05, 0.6); s.addText(t, rtl({ x: 0.8, y, w: 11.0, h: 0.7, fontSize: 24, color: "FFFFFF", valign: "middle" })); });
s.addText("محاكاة بسيطة: خريطة ثابتة وعوائق ثابتة، وليست قيادة حقيقية", rtl({ x: 0.8, y: 5.85, w: 11.7, h: 0.45, fontSize: 18, color: "C9D3DD" }));
card(s, 0.8, 6.4, 11.7, 0.7, "FFFFFF", "FinalLinkCard");
s.addText("جرّب المشروع بنفسك على الإنترنت", rtl({ x: 7.0, y: 6.4, w: 5.3, h: 0.7, fontSize: 18, bold: true, valign: "middle", hyperlink: { url: APP_URL, tooltip: "فتح التطبيق" } }));
s.addText(APP_URL.replace("https://", ""), ltr({ x: 1.0, y: 6.4, w: 5.8, h: 0.7, fontSize: 13, align: "left", hyperlink: { url: APP_URL, tooltip: "فتح التطبيق" } }));
s.addNotes("نعيد القصة بجمل قصيرة. ثم نذكر الحدود: النتائج في بيئة محاكاة مبسّطة.");

(async () => {
  const f = path.join(__dirname, "SmartTaxi_RL_Presentation.pptx");
  await pres.writeFile({ fileName: f });
  await applyTheme(f, THEME);
  console.log("written", f);
})();
