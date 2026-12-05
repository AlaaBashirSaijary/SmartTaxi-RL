// Builds the detailed Arabic explanation (docx) of the SmartTaxi RL problem and the Q-Learning algorithm.
const fs = require("fs");
const path = require("path");
const D = require("docx");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, HeadingLevel, AlignmentType,
  LevelFormat, WidthType, ShadingType, BorderStyle, PageBreak, Footer, PageNumber, TableOfContents } = D;

const RES = path.resolve(__dirname, "../results");
const TRACE = JSON.parse(fs.readFileSync(path.join(RES, "trace.json"), "utf8"));
const SWEEP = JSON.parse(fs.readFileSync(path.join(RES, "sweep.json"), "utf8"));
const AR_ACT = ["أعلى", "أسفل", "يمين", "يسار", "التقاط", "إنزال"];
const FONT = "Arial";
const W = 9026; // content width in DXA (A4, 1-inch margins)

// ---------- helpers ----------
const run = (text, o = {}) => new TextRun(Object.assign({ text, font: FONT, rightToLeft: true, size: 24 }, o,
  o.bold ? { boldComplexScript: true } : {}));
const P = (children, o = {}) => new Paragraph(Object.assign({ bidirectional: true, spacing: { after: 140, line: 320 }, children }, o));
const p = (text, o = {}) => P([run(text, o.run)], o.para);
const rich = (parts, o = {}) => P(parts.map(x => typeof x === "string" ? run(x) : run(x[0], x[1])), o);
const h1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, bidirectional: true, children: [run(t, { bold: true, size: 34, color: "0F2A3A" })] });
const h2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, bidirectional: true, children: [run(t, { bold: true, size: 28, color: "1F6F8B" })] });
const bullets = (items) => items.map(t => new Paragraph({ numbering: { reference: "bul", level: 0 }, bidirectional: true, spacing: { after: 100, line: 320 },
  children: Array.isArray(t) ? t.map(x => typeof x === "string" ? run(x) : run(x[0], x[1])) : [run(t)] }));
let numInst = 0;
const nums = (items) => { const inst = numInst++; return items.map(t => new Paragraph({ numbering: { reference: "num", level: 0, instance: inst }, bidirectional: true, spacing: { after: 100, line: 320 }, children: [run(t)] })); };
// left-to-right formula line
const eq = (text, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 100, after: 160 },
  shading: { type: ShadingType.CLEAR, fill: "F1F3F6" },
  children: [new TextRun({ text, font: "Cambria", size: o.size || 26, bold: true, color: "0F2A3A" })] });
const code = (lines) => lines.map((l, i) => new Paragraph({ spacing: { after: 0, line: 260 }, shading: { type: ShadingType.CLEAR, fill: "F1F3F6" },
  children: [new TextRun({ text: l || " ", font: "Courier New", size: 20 })] }));
const callout = (text) => new Paragraph({ bidirectional: true, spacing: { before: 120, after: 180, line: 320 }, shading: { type: ShadingType.CLEAR, fill: "E4EEF2" },
  border: { top: { style: BorderStyle.SINGLE, size: 4, color: "E4EEF2", space: 6 }, bottom: { style: BorderStyle.SINGLE, size: 4, color: "E4EEF2", space: 6 } },
  children: [run(text, { bold: true, color: "0F2A3A" })] });
const cellP = (t, o = {}) => new Paragraph({ bidirectional: true, alignment: AlignmentType.CENTER, spacing: { after: 40, before: 40 },
  children: [run(String(t), Object.assign({ size: 22 }, o))] });
const ltrCell = (t, o = {}) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40, before: 40 },
  children: [new TextRun({ text: String(t), font: FONT, size: 22, ...o })] });
function table(headers, rows, widths, o = {}) {
  const total = widths.reduce((a, b) => a + b, 0);
  const border = { style: BorderStyle.SINGLE, size: 4, color: "C9D3DD" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const mk = (c, i, isHead, rowFill) => {
    const cellObj = (c && c.ltr) ? ltrCell(c.t, c.o || {}) : cellP(c && c.t !== undefined ? c.t : c, isHead ? { bold: true, color: "FFFFFF" } : (c && c.o) || {});
    return new TableCell({ width: { size: widths[i], type: WidthType.DXA }, borders,
      shading: { type: ShadingType.CLEAR, fill: isHead ? "0F2A3A" : (c && c.fill) || rowFill }, margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [cellObj] });
  };
  return new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: widths, visuallyRightToLeft: true,
    rows: [new TableRow({ tableHeader: true, children: headers.map((h, i) => mk(h, i, true, "0F2A3A")) })]
      .concat(rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => mk(c, i, false, ri % 2 ? "F7F8FA" : "FFFFFF")) }))) });
}
const spacer = () => new Paragraph({ spacing: { after: 120 }, children: [] });
function figure(file, widthPx, ratio, caption) {
  return [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
    children: [new ImageRun({ type: "png", data: fs.readFileSync(path.join(RES, file)), transformation: { width: widthPx, height: Math.round(widthPx / ratio) },
      altText: { title: caption, description: caption, name: file } })] }),
    new Paragraph({ bidirectional: true, alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [run(caption, { size: 20, color: "6B7280", italics: true })] })];
}

// ---------- content ----------
const body = [];
const add = (...x) => x.flat().forEach(e => body.push(e));

// Title block
add(new Paragraph({ bidirectional: true, spacing: { before: 600, after: 120 }, alignment: AlignmentType.START, children: [run("SmartTaxi RL", { bold: true, size: 60, color: "1F6F8B" })] }));
add(new Paragraph({ bidirectional: true, spacing: { after: 120 }, children: [run("شرح تفصيلي للمسألة ولخوارزمية Q-Learning", { bold: true, size: 40, color: "0F2A3A" })] }));
add(p("سيارة أجرة ذكية تتعلّم توصيل الركاب في مدينة شبكية باستخدام التعلّم المعزّز", { run: { size: 26, color: "6B7280" } }));
add(spacer());
add(h2("محتويات الملف"));
add(...bullets(["1. ملخص المشروع", "2. مفاهيم التعلّم المعزّز", "3. وصف المسألة", "4. التمثيل الرياضي للمسألة", "5. خوارزمية Q-Learning", "6. أمثلة محسوبة من التجارب", "7. التنفيذ البرمجي", "8. التجارب والنتائج", "9. القيود والعمل المستقبلي", "10. مسرد المصطلحات"]));
add(new Paragraph({ children: [new PageBreak()] }));

// 1
add(h1("1. ملخص المشروع"));
add(p("يشرح هذا الملف مشروع SmartTaxi RL بالتفصيل: ما المسألة التي نحلّها، وكيف حوّلناها إلى مسألة تعلّم معزّز، وكيف تعمل خوارزمية Q-Learning الجدولية خطوة بخطوة، مع أمثلة عددية مأخوذة من التجارب الفعلية على الكود المرفق."));
add(p("الفكرة العامة: سيارة أجرة تتحرك في مدينة 10×10 فيها عوائق ثابتة، وعليها أن تلتقط راكبًا من مكانه وتوصله إلى وجهته. لا نعطيها خريطة ولا مسارًا، وإنما نعطيها «مكافأة» رقمية بعد كل فعل، وهي تتعلّم وحدها أي الأفعال أفضل في أي وضع."));
add(p("أهم النتائج:", { run: { bold: true } }));
add(bullets([
  "فضاء الحالات 3200 حالة وستة أفعال، فجدول Q يحتوي 19200 قيمة فقط، وهذا يناسب الخوارزمية الجدولية دون شبكات عصبية.",
  "بعد 30000 حلقة تدريب نجحت السيارة في 100% من 500 مهمة اختبار، بمتوسط 20.8 خطوة وبلا أي اصطدام.",
  "السيارة العشوائية نجحت في 0.8% فقط (4 مهام من 500) وبمتوسط 149.6 خطوة (أي استنفدت الحد الأقصى تقريبًا).",
  "التدريب بعدد حلقات أقل (10000) أعطى نجاحًا 95.6% في الاختبار، فعدد الحلقات مهم لأن بعض الحالات تُزار نادرًا.",
]));

// 2
add(h1("2. مفاهيم التعلّم المعزّز"));
add(p("التعلّم المعزّز (Reinforcement Learning) أسلوب يتعلّم فيه وكيل (Agent) اتخاذ قرارات متتالية من خلال التفاعل مع بيئة (Environment)، ويحصل بعد كل قرار على مكافأة (Reward) رقمية. هدفه أن يجمع أكبر مجموع ممكن من المكافآت على المدى الطويل، لا أكبر مكافأة فورية فقط."));
add(table(["المفهوم", "معناه", "في مشروعنا"], [
  ["الوكيل", "من يتخذ القرار", "سيارة الأجرة"],
  ["البيئة", "العالم الذي يتفاعل معه الوكيل", "مدينة شبكية 10×10 بعوائق ثابتة"],
  [{ t: "الحالة (s)" }, "وصف كامل للوضع الحالي", { t: "(x, y, p, d, b)", ltr: true }],
  [{ t: "الفعل (a)" }, "ما يستطيع الوكيل أن يفعله", "ستة أفعال: أربع حركات والتقاط وإنزال"],
  [{ t: "المكافأة (r)" }, "رقم يقيّم نتيجة الفعل", "من +100 (توصيل) إلى −20 (اصطدام)"],
  ["السياسة", "قاعدة اختيار الفعل في كل حالة", "اختيار الفعل صاحب أكبر قيمة Q"],
  ["الحلقة", "محاولة واحدة من البداية إلى النهاية", "مهمة توصيل واحدة (حتى 150 خطوة)"],
  ["العائد", "مجموع المكافآت المستقبلية مع خصمها", "ما تحاول السيارة تعظيمه"],
], [1900, 3300, 3826]));
add(spacer());
add(h2("لماذا Q-Learning هنا؟"));
add(bullets([
  [["لا تحتاج نموذجًا للبيئة: ", { bold: true }], "الخوارزمية تتعلّم من التجربة مباشرة دون أن نعطيها قواعد الانتقال أو المكافأة (Model-free)."],
  [["تتعلّم السياسة المثلى حتى أثناء الاستكشاف: ", { bold: true }], "لأنها تحدّث قيمها بافتراض أن الخطوة التالية ستكون الأفضل (Off-policy)."],
  [["مناسبة للمسائل الصغيرة: ", { bold: true }], "عدد الحالات والأفعال محدود، فيكفي جدول بسيط (Tabular) ويسهل شرحه وتحليله."],
]));

// 3
add(h1("3. وصف المسألة"));
add(h2("3.1 المدينة"));
add(p("المدينة شبكة من 10×10 خلية. كل خلية إما طريق حرّ أو عائق. نستخدم الإحداثيات (x, y) حيث x رقم العمود ويزداد نحو اليمين، و y رقم الصف ويزداد نحو الأسفل، وكلاهما يبدأ من الصفر."));
add(...figure("game_screenshot.png", 440, 1.5, "الشكل 1: واجهة اللعبة. P الأخضر راكب، D الأزرق وجهة، المستطيل الأصفر السيارة، والمربعات الداكنة عوائق"));
add(table(["العنصر", "عدده", "المواقع (x, y)"], [
  ["العوائق الثابتة", "15", { t: "(2,1) (2,2) (2,3) (5,0) (5,1) (5,2) (7,4) (8,4) (1,6) (2,6) (3,6) (5,7) (5,8) (6,8) (8,7)", ltr: true, o: { size: 18 } }],
  ["نقاط الالتقاط P0–P3", "4", { t: "(0,0) (9,0) (0,9) (9,9)", ltr: true }],
  ["الوجهات D0–D3", "4", { t: "(4,0) (9,5) (3,9) (4,4)", ltr: true }],
], [2600, 1200, 5226]));
add(spacer());
add(p("عند تحميل الخريطة يتحقق الكود بخوارزمية البحث بالعرض (BFS) أن كل نقطتين من نقاط المهمة متصلتان بمسار، ولا توجد نقطة التقاط أو وجهة فوق عائق."));
add(h2("3.2 المهمة"));
add(nums([
  "تبدأ كل حلقة بتحديد موقع السيارة (خلية حرّة عشوائية) ونقطة التقاط عشوائية للراكب ووجهة عشوائية.",
  "تتجه السيارة إلى نقطة الراكب وتنفّذ فعل «التقاط».",
  "تتجه إلى الوجهة وتنفّذ فعل «إنزال».",
  "تنتهي الحلقة بالنجاح عند الإنزال الصحيح، أو بالفشل (انتهاء المهلة) بعد 150 خطوة.",
]));
add(h2("3.3 قواعد الحركة"));
add(table(["الرقم", "الفعل", "التغيّر في (x, y)", "ملاحظة"], [
  ["0", "أعلى", { t: "(0, −1)", ltr: true }, "خلية واحدة"],
  ["1", "أسفل", { t: "(0, +1)", ltr: true }, "خلية واحدة"],
  ["2", "يمين", { t: "(+1, 0)", ltr: true }, "خلية واحدة"],
  ["3", "يسار", { t: "(−1, 0)", ltr: true }, "خلية واحدة"],
  ["4", "التقاط", "لا حركة", "ينجح فقط إذا كانت السيارة عند الراكب ولم يركب بعد"],
  ["5", "إنزال", "لا حركة", "ينجح فقط إذا كان الراكب معها وهي عند الوجهة"],
], [900, 1500, 2300, 4326]));
add(spacer());
add(p("إذا كانت الخلية المقصودة عائقًا أو خارج الخريطة، تبقى السيارة في مكانها وتُعاقَب. لا توجد سرعة أو اتجاه للسيارة: كل فعل يحرّكها خلية واحدة فقط، وهذا ما يُبقي عدد الحالات صغيرًا."));

add(h2("3.4 تصنيف البيئة"));
add(p("تُصنَّف البيئات في الذكاء الاصطناعي بعدة خصائص. هذا تصنيف بيئتنا مع الفرق بين كل نوعين:"));
add(table(["الخاصية", "الفرق بين النوعين", "بيئتنا"], [
  ["مراقَبة كليًا أم جزئيًا", "كليًا: يرى الوكيل الحالة كاملة (الشطرنج). جزئيًا: يُخفى جزء منها (البوكر).", { t: "كليًا", o: { bold: true, color: "1F6F8B" } }],
  ["حتمية أم عشوائية", "حتمية: نفس الفعل ينتج نفس النتيجة. عشوائية: النتيجة تتغير (النرد).", { t: "حتمية", o: { bold: true, color: "1F6F8B" } }],
  ["منفصلة أم مستمرة", "منفصلة: عدد محدود من الحالات والأفعال. مستمرة: قيم متصلة (السرعة والزاوية).", { t: "منفصلة", o: { bold: true, color: "1F6F8B" } }],
  ["تتابعية أم لحظية", "تتابعية: القرار يؤثر فيما بعده. لحظية: كل قرار مستقل.", { t: "تتابعية", o: { bold: true, color: "1F6F8B" } }],
  ["ثابتة أم ديناميكية", "ثابتة: لا تتغير أثناء التفكير. ديناميكية: تتغير مع الزمن.", { t: "ثابتة", o: { bold: true, color: "1F6F8B" } }],
  ["وكيل واحد أم عدة", "وكيل وحيد أو عدة وكلاء يتفاعلون.", { t: "وكيل واحد", o: { bold: true, color: "1F6F8B" } }],
], [2400, 4700, 1926]));
add(spacer());
add(p("ملاحظة: «مراقَبة كليًا» لا تعني أن الوكيل يعرف قواعد البيئة. هو يرى الحالة كاملة، لكنه لا يعرف مسبقًا نتائج أفعاله، ويتعلمها بالتجربة (Model-free). وهذه من أبسط أنواع البيئات، ولذلك تكفي الخوارزمية الجدولية."));

// 4
add(h1("4. التمثيل الرياضي للمسألة"));
add(h2("4.1 فضاء الحالات"));
add(p("الحالة هي كل المعلومات التي يحتاجها الوكيل ليقرّر. نمثّلها بخمس قيم:"));
add(eq("s = ( x , y , p , d , b )"));
add(table(["الرمز", "المعنى", "المدى", "عدد القيم"], [
  [{ t: "x", ltr: true }, "عمود السيارة", { t: "0 … 9", ltr: true }, "10"],
  [{ t: "y", ltr: true }, "صف السيارة", { t: "0 … 9", ltr: true }, "10"],
  [{ t: "p", ltr: true }, "رقم نقطة التقاط الراكب", { t: "0 … 3", ltr: true }, "4"],
  [{ t: "d", ltr: true }, "رقم الوجهة", { t: "0 … 3", ltr: true }, "4"],
  [{ t: "b", ltr: true }, "هل الراكب داخل السيارة؟", { t: "0 أو 1", ltr: true }, "2"],
], [1200, 3800, 2300, 1726]));
add(spacer());
add(eq("|S| = 10 × 10 × 4 × 4 × 2 = 3200"));
add(p("لتخزين القيم في جدول، نحوّل كل حالة إلى رقم صحيح (فهرس الصف) بالصيغة:"));
add(eq("index = ( ( (x × 10 + y) × 4 + p ) × 4 + d ) × 2 + b"));
add(p("مثال: السيارة عند (3,5) والراكب عند P1 والوجهة D2 وهو ليس في السيارة:"));
add(eq("((35 × 4 + 1) × 4 + 2) × 2 + 0 = 1132"));
add(p("بعض الحالات لا تحدث فعليًا (مثل سيارة فوق عائق)، لكن وجودها في الجدول لا يضرّ لأنها لا تُزار."));
add(h2("4.1.1 صياغة MDP"));
add(p("بلغة المحاضرات، المسألة عملية قرار ماركوف معرَّفة بالخماسية (S, A, T, R, γ):"));
add(table(["الرمز", "المعنى", "في مشروعنا"], [
  [{ t: "S", ltr: true }, "مجموعة الحالات", "3200 حالة (x, y, p, d, b)"],
  [{ t: "A", ltr: true }, "مجموعة الأفعال", "6 أفعال: أربع حركات والتقاط وإنزال"],
  [{ t: "T(s,a,s′)", ltr: true }, "دالة الانتقال", "حتمية: احتمال 1 للحالة التالية"],
  [{ t: "R", ltr: true }, "دالة المكافأة", "من +100 إلى −20 (القسم 4.3)"],
  [{ t: "γ", ltr: true }, "معامل الخصم", { t: "0.95", ltr: true }],
], [1900, 2900, 4226]));
add(spacer());
add(p("خاصية ماركوف متحققة: الحالة تحتوي كل ما يلزم للقرار (مكان السيارة والراكب والوجهة وهل ركب)، فالحالة التالية تعتمد على الحالة والفعل الحاليين فقط. ويمكن وصف السيارة بأنها وكيل متعلّم: العنصر المتعلّم هو قاعدة تحديث Q، وعنصر الأداء هو اختيار أعلى قيمة، والناقد هو دالة المكافأة، ومولّد المسائل هو الاستكشاف بسياسة ε-greedy."));
add(h2("4.2 فضاء الأفعال ودالة الانتقال"));
add(p("لدينا ستة أفعال مرقّمة من 0 إلى 5 كما في الجدول السابق. الانتقال حتمي (Deterministic): نفس الفعل في نفس الحالة يعطي دائمًا نفس الحالة التالية، ما عدا اختيار المهمة العشوائية في بداية كل حلقة."));
add(h2("4.3 دالة المكافأة"));
add(p("المكافأة هي الوسيلة الوحيدة التي نخبر بها الوكيل بما نريد. في كل خطوة تُحسب المكافأة من مجموع عقوبة الخطوة ومكافأة الحدث الذي وقع:"));
add(table(["الحدث", "القيمة", "الغرض"], [
  ["كل خطوة", { t: "−1", ltr: true }, "تشجيع الطرق القصيرة"],
  ["التقاط الراكب من مكانه الصحيح", { t: "+15", ltr: true }, "إشارة وسيطة تدل على التقدّم"],
  ["إنزال الراكب عند وجهته الصحيحة", { t: "+100", ltr: true }, "الهدف النهائي"],
  ["التقاط أو إنزال في مكان خاطئ", { t: "−10", ltr: true }, "منع المحاولات العشوائية"],
  ["الاصطدام بعائق أو بحافة الخريطة", { t: "−20", ltr: true }, "تعلّم تجنّب الجدران"],
  ["انتهاء 150 خطوة دون توصيل", { t: "−15", ltr: true }, "عقوبة الفشل"],
], [4200, 1300, 3526]));
add(spacer());
add(p("القيمة الصافية في الخطوة تساوي عقوبة الخطوة زائد مكافأة الحدث، كما في الأمثلة التالية:"));
add(table(["الحدث", "الحساب", "المكافأة الصافية"], [
  ["التقاط صحيح", { t: "15 − 1", ltr: true }, { t: "14", ltr: true, o: { bold: true } }],
  ["إنزال صحيح", { t: "100 − 1", ltr: true }, { t: "99", ltr: true, o: { bold: true } }],
  ["اصطدام بعائق", { t: "−1 − 20", ltr: true }, { t: "−21", ltr: true, o: { bold: true } }],
], [3400, 2800, 2826]));
add(spacer());
add(p("هذه القيم اختيار تصميمي ابتدائي، وليست قيمًا مثبتة كأمثل."));
add(h2("4.4 نهاية الحلقة"));
add(bullets([
  [["انتهاء حقيقي (Terminated): ", { bold: true }], "عند الإنزال الصحيح. لا مستقبل بعده، فلا نضيف قيمة مستقبلية عند التحديث."],
  [["انتهاء بالمهلة (Truncated): ", { bold: true }], "بعد 150 خطوة. هذا قطع إداري وليس نهاية طبيعية للمهمة، فنستمر في حساب القيمة المستقبلية عند التحديث."],
]));

// 5
add(h1("5. خوارزمية Q-Learning"));
add(h2("5.1 الفكرة"));
add(p("نريد أن نعرف لكل زوج (حالة، فعل) رقمًا يقول: «كم أتوقع أن أجمع من المكافآت إذا نفّذت هذا الفعل في هذه الحالة ثم تصرّفت بأفضل طريقة بعدها؟». هذا الرقم هو قيمة Q، ونخزّنه في جدول. إذا عرفنا الجدول الصحيح، فالسياسة المثلى بسيطة: في كل حالة نختار الفعل صاحب أكبر قيمة."));
add(h2("5.2 تعريف قيمة Q"));
add(eq("Q(s, a) = E [ r1 + γ·r2 + γ²·r3 + ... ]"));
add(p("المقصود بالقيمة المتوقعة مجموع المكافآت المستقبلية مع خصم كل خطوة لاحقة بالمعامل γ (غاما) بين 0 و1. كلما كانت γ أقرب إلى 1 زاد اهتمام الوكيل بالمستقبل البعيد. وهذا التعريف يحقق علاقة بيلمان:"));
add(eq("Q*(s, a) = r + γ · max Q*(s', a')"));
add(p("أي أن قيمة الفعل تساوي المكافأة الفورية زائد قيمة أفضل فعل في الحالة التالية مخصومة. هذه العلاقة هي أساس التحديث."));
add(h2("5.3 قاعدة التحديث"));
add(p("بعد كل خطوة (s, a, r, s') نحدّث خانة واحدة فقط في الجدول:"));
add(eq("Q(s, a)  ←  Q(s, a) + α · [ r + γ · max Q(s', a') − Q(s, a) ]", { size: 28 }));
add(table(["الرمز", "الاسم", "المعنى", "قيمته في المشروع"], [
  [{ t: "Q(s, a)", ltr: true }, "القيمة الحالية", "تقدير الجدول الحالي لقيمة الفعل", "تبدأ من 0"],
  [{ t: "r", ltr: true }, "المكافأة", "ما حصلنا عليه فعلًا بعد الفعل", "حسب الجدول في 4.3"],
  [{ t: "max Q(s', a')", ltr: true }, "أفضل قيمة تالية", "أعلى درجة في صف الحالة التالية", "من الجدول"],
  [{ t: "γ", ltr: true }, "معامل الخصم", "وزن المستقبل مقابل الحاضر", "0.95"],
  [{ t: "α", ltr: true }, "معدل التعلّم", "حجم الخطوة نحو الهدف", "0.1"],
], [1900, 1900, 3200, 2026]));
add(spacer());
add(p("نقسّم القاعدة إلى ثلاث خطوات ذهنية:"));
add(eq("target = r + γ · max Q(s', a')"));
add(eq("TD error = target − Q(s, a)"));
add(nums([
  "الهدف (Target): المكافأة الآن زائد أفضل قيمة في الحالة التالية بعد خصمها. هذا ما نعتقد الآن أن الدرجة يجب أن تكون عليه.",
  "خطأ الفرق الزمني (TD error): الهدف ناقص الدرجة الحالية، وهو المسافة بين ما توقعناه وما رأيناه.",
  "التحديث: نحرّك الدرجة نسبة α من هذا الخطأ فقط، فلا نقفز إلى الهدف بقفزة واحدة.",
]));
add(callout("إذا كانت الحالة التالية نهائية (تم التوصيل) فنحذف الحد المستقبلي ويصبح الهدف r فقط."));
add(h2("5.4 الاستكشاف والاستغلال (ε-greedy)"));
add(p("لو اختارت السيارة دائمًا الفعل صاحب أكبر قيمة من البداية، فقد تتمسك بأول مسار وجدته ولا تكتشف أفضل منه. لذلك نستخدم سياسة ε-greedy:"));
add(bullets([
  "باحتمال ε: تختار فعلًا عشوائيًا (استكشاف).",
  "باحتمال 1 − ε: تختار الفعل صاحب أكبر Q، وعند التعادل تختار عشوائيًا بين المتعادلين (استغلال).",
]));
add(p("نبدأ بـ ε = 1 (استكشاف كامل) ونخفّضها بعد كل حلقة حتى حدّ أدنى:"));
add(eq("ε  ←  max( 0.05 , ε × 0.999 )"));
const epsRows = Object.entries(TRACE.epsilon).map(([n, e]) => [{ t: n, ltr: true }, { t: e, ltr: true }, e >= 0.99 ? "كل الأفعال عشوائية" : e <= 0.05 ? "5% تجريب و95% استفادة" : "مزيج بين الاثنين"]);
add(table(["رقم الحلقة", "قيمة ε", "السلوك"], epsRows, [2200, 2200, 4626]));
add(spacer());
add(h2("5.5 قيم المعاملات المستخدمة"));
add(table(["المعامل", "القيمة", "الوظيفة"], [
  ["معدل التعلّم α", { t: "0.1", ltr: true }, "مقدار تحديث القيمة في كل مرة"],
  ["معامل الخصم γ", { t: "0.95", ltr: true }, "أهمية المكافآت المستقبلية"],
  ["ε الابتدائية", { t: "1.0", ltr: true }, "استكشاف كامل في البداية"],
  ["ε الدنيا", { t: "0.05", ltr: true }, "حد أدنى من التجريب"],
  ["تناقص ε", { t: "0.999", ltr: true }, "معامل الضرب بعد كل حلقة"],
  ["عدد حلقات التدريب", { t: "30000", ltr: true }, "تكرار التجربة"],
  ["أقصى خطوات في الحلقة", { t: "150", ltr: true }, "حد المهلة"],
], [3200, 1800, 4026]));
add(spacer());
add(h2("5.6 الخوارزمية كاملة"));
add(...code([
  "initialize Q(s, a) = 0 for all states s and actions a",
  "for episode = 1 ... 30000:",
  "    s = env.reset()          # random task",
  "    repeat (at most 150 steps):",
  "        a = epsilon_greedy(Q[s], epsilon)",
  "        s', r, terminated, truncated = env.step(a)",
  "        target = r if terminated else r + gamma * max(Q[s'])",
  "        Q[s, a] = Q[s, a] + alpha * (target - Q[s, a])",
  "        s = s'",
  "    until terminated or truncated",
  "    epsilon = max(0.05, epsilon * 0.999)",
]));
add(spacer());
add(h2("5.7 لماذا تعمل؟"));
add(p("لا يوجد من يخبر الوكيل بقيمة الخطوات الأولى في الرحلة. تنتشر المعلومة من النهاية إلى البداية: الخطوة الأخيرة (الإنزال) تتلقى +99 مباشرة، فترتفع قيمتها. في مرة لاحقة، الخطوة التي قبلها ترى أن الحالة التالية صارت قيمتها عالية فترتفع قيمتها هي أيضًا، وهكذا حتى أول الرحلة. هذه الفكرة تسمى الاعتماد على التقدير التالي (Bootstrapping)، وتفسّر لماذا يحتاج التدريب إلى آلاف الحلقات."));
add(p("من الناحية النظرية، يتقارب Q-Learning الجدولي إلى القيم المثلى إذا زُرنا كل زوج (حالة، فعل) عددًا لا نهائيًا من المرات وتناقص معدل التعلّم بشروط معروفة. في تنفيذنا نستخدم α ثابتة وعدد حلقات محدودًا، فنحصل على تقريب عملي جيد وليس إثباتًا للتقارب."));

// 6
add(h1("6. أمثلة محسوبة من التجارب"));
add(h2("6.1 تحديث واحد بالأرقام"));
add(p("السيارة عند الراكب وتنفّذ «التقاط». المكافأة الصافية 14 (أي 15 ناقص 1). نفترض أن أفضل قيمة في الحالة التالية 20. إذن:"));
add(eq("target = 14 + 0.95 × 20 = 33"));
let q = 0; const ex = [];
for (let n = 1; n <= 5; n++) { const td = 33 - q, nq = q + 0.1 * td; ex.push([{ t: String(n), ltr: true }, { t: q.toFixed(2), ltr: true }, { t: td.toFixed(2), ltr: true }, { t: nq.toFixed(2), ltr: true, o: { bold: true, color: "1F6F8B" } }]); q = nq; }
add(table(["المرة", "Q قبل", "خطأ TD = 33 − Q", "Q بعد = Q + 0.1 × الخطأ"], ex, [1500, 2100, 2600, 2826]));
add(spacer());
add(p("نلاحظ أن الخطأ يتناقص في كل مرة، فتقترب Q من 33 تدريجيًا. وبعد n مرة تكون القيمة:"));
add(eq("Q(n) = 33 × (1 − 0.9^n)"));
add(h2("6.2 رحلة كاملة بعد التدريب"));
add(p("المهمة: الراكب عند P0 (0,0)، والوجهة D0 (4,0)، والسيارة تبدأ عند (1,0). الجدول التالي من جدول Q المدرَّب فعلًا (greedy بلا استكشاف):"));
const trRows = TRACE.steps.map(t => [{ t: String(t.step), ltr: true }, { t: `(${t.before[0]},${t.before[1]})`, ltr: true }, AR_ACT[t.action], { t: `(${t.after[0]},${t.after[1]})`, ltr: true }, { t: String(t.reward), ltr: true }, { t: t.q_chosen.toFixed(2), ltr: true, o: { bold: true, color: "1F6F8B" } }]);
add(table(["الخطوة", "الموقع قبل", "الفعل", "الموقع بعد", "المكافأة", "Q للفعل المختار"], trRows, [1000, 1600, 1500, 1600, 1300, 2026]));
add(spacer());
add(p("يمكن التحقق يدويًا أن الجدول وصل إلى القيم المنطقية. قيمة الإنزال 99 مباشرة، وكل خطوة قبلها تساوي −1 زائد 0.95 من قيمة التي بعدها:"));
add(eq("Q7 = 99"));
add(eq("Q6 = −1 + 0.95 × 99 = 93.05"));
add(eq("Q5 = −1 + 0.95 × 93.05 = 87.40"));
add(p("وقيمة الالتقاط في أول الرحلة (87.08) قريبة من القيمة النظرية لها:"));
add(eq("14 − (0.95 + 0.95² + 0.95³ + 0.95⁴) + 0.95⁵ × 99 ≈ 87.1", { size: 24 }));
add(h2("6.3 انتشار القيمة إلى الخلف"));
add(p("لنرى كيف تنتقل المكافأة من نهاية المسار إلى بدايته، أعدنا المسار نفسه (للتوضيح فقط) على جدول يبدأ من الأصفار، وحدّثنا الخطوات بالترتيب كما في حلقة حقيقية. القيم أدناه هي Q للفعل المنفّذ في كل خطوة بعد عدد المرات المبيّن:"));
const snap = Object.keys(TRACE.snapshots);
const bp = TRACE.steps.map((t, i) => [`${t.step}: ${AR_ACT[t.action]}`].concat(snap.map(k => ({ t: TRACE.snapshots[k][i].toFixed(1), ltr: true, o: (i === TRACE.steps.length - 1 && k === "1") ? { bold: true, color: "2EA05A" } : {} }))).concat([{ t: t.q_chosen.toFixed(1), ltr: true, o: { bold: true, color: "1F6F8B" } }]));
add(table(["الخطوة", ...snap.map(k => `بعد ${k}`), "بعد التدريب"], bp, [1700, 1100, 1100, 1100, 1100, 1100, 1826]));
add(spacer());
add(bullets([
  "المرة الأولى: فقط خطوة الإنزال تتغير بشكل كبير (9.9 = 0.1 × 99) لأن بقية الخطوات لا تعرف بعد شيئًا عن الحالة التالية.",
  "المرة الثانية: الخطوة السادسة ترى أن قيمة الحالة التالية صارت 9.9 فترتفع إلى 0.75.",
  "مع التكرار تصل المعلومة إلى الخطوة الأولى، وبعد 50 مرة تصبح القيم قريبة من قيم الجدول المدرّب.",
]));

add(h2("6.4 التحقق بـ Value Iteration"));
add(p("في المحاضرات تُحلّ عمليات قرار ماركوف بالتخطيط (Value Iteration وPolicy Iteration) حين يكون النموذج T وR معروفًا، بينما Q-Learning يتعلّم من العينات دون النموذج. ولأن لدينا محاكاة تعطي النموذج الحقيقي، استعملنا Value Iteration مرجعًا للتحقق من جدول Q المتعلَّم (الملف experiments/value_iteration.py). التحديث:"));
add(eq("V(k+1)(s) = max over a of [ R(s,a) + γ · V(k)(s′) ]"));
add(p("تقاربت الخوارزمية بعد 36 تكرارًا على 2720 حالة صالحة (الحالات التي لا تكون فيها السيارة فوق عائق). النتائج:"));
add(table(["المقارنة", "Value Iteration (الأمثل)", "Q-Learning المتعلَّم"], [
  ["قيمة الالتقاط في حالة البداية", { t: "87.080", ltr: true }, { t: "87.080", ltr: true }],
  ["متوسط الخطوات على 500 مهمة", { t: "20.54", ltr: true }, { t: "20.76", ltr: true }],
  ["المهام التي طول مسارها مساوٍ للأمثل", "—", { t: "89.6%", ltr: true }],
  ["الأفعال المثلى في الحالات التي زارتها السيارة (1035 حالة)", "—", { t: "98.6%", ltr: true }],
  ["الأفعال المثلى في كل الحالات الصالحة", "—", { t: "81.4%", ltr: true }],
], [4300, 2300, 2426]));
add(spacer());
add(p("نستنتج أن السياسة المتعلَّمة قريبة جدًا من المثلى على الحالات التي تُستعمل فعلًا، وأن الحالات النادرة التي لم يزرها التدريب بما يكفي لم تتعلّم قيمها كاملة. فالجدول كله ليس مثاليًا، لكن السلوك العملي شبه مثالي."));

// 7
add(h1("7. التنفيذ البرمجي"));
add(p("المشروع مكتوب بلغة Python مع NumPy، ويفصل المحاكاة عن الخوارزمية عن الواجهة، فيمكن تشغيل التجارب دون رسوم، وتغيير الواجهة دون المساس بالتعلّم."));
add(table(["الملف", "وظيفته"], [
  [{ t: "environment/city_map.py", ltr: true }, "الخريطة والعوائق ونقاط المهمة والتحقق من الاتصال"],
  [{ t: "environment/taxi_env.py", ltr: true }, "البيئة: ترميز الحالة، reset و step، والمكافآت"],
  [{ t: "agent/q_learning.py", ltr: true }, "جدول Q، سياسة ε-greedy، قاعدة التحديث، الحفظ والتحميل"],
  [{ t: "experiments/train.py", ltr: true }, "حلقة التدريب وتسجيل كل حلقة في ملف CSV"],
  [{ t: "experiments/evaluate.py", ltr: true }, "المقارنة بين الوكيل المتعلّم والعشوائي على مهام متطابقة"],
  [{ t: "experiments/sweep.py", ltr: true }, "دراسة تأثير α وγ وتناقص ε بثلاث بذور"],
  [{ t: "experiments/explain_q.py / trace_episode.py", ltr: true }, "طباعة تحديث واحد، ومسار كامل، وانتشار القيم"],
  [{ t: "app.py", ltr: true }, "تطبيق Streamlit بالعربية للتدريب والمشاهدة والمقارنة"],
  [{ t: "main.py / ui/game_screen.py", ltr: true }, "نافذة Pygame المحلية"],
], [3600, 5426]));
add(spacer());
add(p("للتشغيل: تثبيت المتطلبات ثم تنفيذ التدريب والتقييم، ثم فتح التطبيق:"));
add(...code([
  "pip install -r requirements.txt",
  "python -m experiments.train",
  "python -m experiments.evaluate",
  "streamlit run app.py",
]));
add(spacer());

// 8
add(h1("8. التجارب والنتائج"));
add(h2("8.1 منحنى التعلّم"));
add(p("سجّلنا كل حلقة تدريب (بذرة 42). متوسط آخر 200 حلقة يوضح التحسن:"));
add(table(["رقم الحلقة", "ε", "نسبة النجاح", "متوسط المكافأة"], [
  ["500", "0.606", "8%", "−785.3"],
  ["1000", "0.368", "29%", "−443.4"],
  ["2000", "0.135", "89%", "−29.6"],
  ["3000", "0.050", "100%", "64.6"],
  ["30000", "0.050", "100%", "84.4"],
].map(r => r.map(c => ({ t: c, ltr: true }))), [2000, 1800, 2400, 2826]));
add(spacer());
add(...figure("training_success.png", 400, 1.75, "الشكل 2: نسبة النجاح (أزرق) وقيمة ε (برتقالي) خلال التدريب"));
add(...figure("q_value_growth.png", 520, 2.5, "الشكل 3: يسار: نمو Q(s0, التقاط) من 0 إلى ≈ 87.1، ويمين: متوسط أفضل قيمة في كل حالة"));
add(p("الارتفاع السريع في القيمة بين الحلقتين 1000 و3000 يوافق اللحظة التي بدأت فيها السيارة تصل إلى التوصيل وتكتشف مكافأة +100. أما متوسط أفضل Q على كل الحالات فيستمر بالارتفاع ببطء لأن حالات نادرة تحتاج مزيدًا من العيّنات."));
add(h2("8.2 المقارنة مع الوكيل العشوائي"));
add(p("اختبرنا الوكيلين على 500 مهمة متطابقة (بذرة ثابتة لكل مهمة)، وبلا استكشاف عند وكيل Q-Learning:"));
add(table(["المؤشر", "عشوائي", "Q-Learning (30000 حلقة)"], [
  ["نسبة النجاح", "0.8%", "100%"],
  ["متوسط الخطوات", "149.6", "20.8"],
  ["متوسط المكافأة", "−1121.1", "94.2"],
  ["متوسط الاصطدامات", "23.2", "0"],
].map(r => [r[0], { t: r[1], ltr: true }, { t: r[2], ltr: true, o: { bold: true, color: "1F6F8B" } }]), [3000, 2600, 3426]));
add(spacer());
add(...figure("agent_comparison.png", 560, 3.33, "الشكل 4: مقارنة المؤشرات بين الوكيل العشوائي ووكيل Q-Learning"));
add(h2("8.3 تأثير المعاملات"));
add(p("درسنا ثلاثة معاملات بثلاث بذور لكل إعداد و6000 حلقة تدريب، وحسبنا نسبة النجاح في آخر 500 حلقة تدريب (مع بقاء استكشاف ε الأدنى):"));
const sw = [];
const nm = { alpha: "معدل التعلّم α", gamma: "معامل الخصم γ", epsilon_decay: "تناقص ε" };
for (const [g, items] of Object.entries(SWEEP)) for (const [l, v] of Object.entries(items))
  sw.push([nm[g], { t: l, ltr: true }, { t: `${(v.final_mean * 100).toFixed(1)}% ± ${(v.final_std * 100).toFixed(1)}`, ltr: true, o: v.final_mean < 0.99 ? { bold: true, color: "E8743B" } : {} }]);
add(table(["المعامل", "القيمة", "نسبة النجاح النهائية"], sw, [3300, 2200, 3526]));
add(spacer());
add(bullets([
  "α = 0.01 صغيرة جدًا: التعلّم بطيء ولم يتجاوز 53.5% في 6000 حلقة.",
  "γ = 0.5 تجعل السيارة قصيرة النظر: المكافأة البعيدة تُخصم بسرعة فيقلّ نجاحها إلى 92.4% مع تذبذب بين البذور.",
  "القيم الثلاث لتناقص ε نجحت في هذه الخريطة، والفرق بينها في سرعة الوصول وليس في النتيجة النهائية.",
]));
add(h2("8.4 ملاحظة عن عدد الحلقات"));
add(p("بعد 10000 حلقة فقط كانت نسبة النجاح في الاختبار 95.6%، وبعد 30000 حلقة 100%. السبب أن بعض الحالات النادرة لم تُزر بما يكفي في التدريب الأقصر فبقيت قيمها غير مكتملة. هذا مثال على أهمية تغطية فضاء الحالات في الطرق الجدولية."));

// 9
add(h1("9. القيود والعمل المستقبلي"));
add(bullets([
  "البيئة محاكاة مبسّطة: خريطة ثابتة، عوائق ثابتة، أربع نقاط التقاط فقط، حركة بالخلايا دون فيزياء. لا يجوز اعتبار النتائج دليلًا على جاهزية قيادة ذاتية حقيقية.",
  "الاختبار على المدينة نفسها التي دُرّب عليها الوكيل؛ لم نختبر التعميم على خرائط مختلفة.",
  "Q-Learning الجدولي لا يتوسّع: إضافة سيارات متحركة أو سرعة أو اتجاه تضخّم عدد الحالات بسرعة.",
  "قيم المكافآت اختيار تصميمي ولم نقارن بدائل لها بشكل منهجي.",
  "عمل مستقبلي: عوائق متحركة، خرائط عشوائية، مكافآت بديلة، ثم الانتقال إلى Deep Q-Network (DQN) عندما يكبر فضاء الحالات.",
]));

// 10
add(h1("10. مسرد المصطلحات"));
add(table(["المصطلح بالعربية", "الإنجليزية", "المعنى المختصر"], [
  ["وكيل", { t: "Agent", ltr: true }, "من يتخذ القرارات"],
  ["بيئة", { t: "Environment", ltr: true }, "العالم الذي يتفاعل معه الوكيل"],
  ["حالة", { t: "State", ltr: true }, "وصف الوضع الحالي"],
  ["فعل", { t: "Action", ltr: true }, "قرار يتخذه الوكيل"],
  ["مكافأة", { t: "Reward", ltr: true }, "رقم يقيّم الفعل"],
  ["سياسة", { t: "Policy", ltr: true }, "قاعدة اختيار الفعل"],
  ["حلقة", { t: "Episode", ltr: true }, "محاولة كاملة من البداية إلى النهاية"],
  ["عائد", { t: "Return", ltr: true }, "مجموع المكافآت المخصومة"],
  ["جدول Q", { t: "Q-table", ltr: true }, "جدول قيم الأفعال في الحالات"],
  ["معدل التعلّم", { t: "Learning rate (α)", ltr: true }, "حجم خطوة التحديث"],
  ["معامل الخصم", { t: "Discount factor (γ)", ltr: true }, "وزن المستقبل"],
  ["استكشاف واستغلال", { t: "Exploration / Exploitation", ltr: true }, "تجريب الجديد مقابل استخدام الأفضل المعروف"],
  ["خطأ الفرق الزمني", { t: "TD error", ltr: true }, "الهدف ناقص التقدير الحالي"],
  ["الاعتماد على التقدير التالي", { t: "Bootstrapping", ltr: true }, "استخدام تقدير الحالة التالية في التحديث"],
], [2800, 3000, 3226]));

// ---------- document ----------
const doc = new Document({
  creator: "SmartTaxi RL", title: "SmartTaxi RL - شرح تفصيلي",
  styles: {
    default: { document: { run: { font: FONT, size: 24, rightToLeft: true } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 34, bold: true }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: FONT, size: 28, bold: true }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: { config: [
    { reference: "bul", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { start: 720, hanging: 360 } } } }] },
    { reference: "num", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { start: 720, hanging: 360 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1300, left: 1440, right: 1440 } }, bidi: true },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 20, color: "8A8F98" })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => { const f = path.join(__dirname, "SmartTaxi_RL_Detailed_Explanation.docx"); fs.writeFileSync(f, b); console.log("written", f, b.length); });
