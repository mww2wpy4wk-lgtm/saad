
const express = require("express");
const OpenAI = require("openai");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();

app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 8,
  message: { error: "انتظر قليلًا ثم حاول مرة أخرى." }
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    configured: Boolean(process.env.OPENAI_API_KEY)
  });
});

app.post("/api/radio", limiter, async (req, res) => {
  try {
    const { topic, level, duration, style } = req.body;

    if (!topic || typeof topic !== "string" || !topic.trim()) {
      return res.status(400).json({ error: "اكتب موضوع الإذاعة أولًا." });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "مفتاح الذكاء الاصطناعي غير مضبوط." });
    }

    const client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5",
      instructions: `
أنت مساعد متخصص في إعداد الإذاعات المدرسية باللغة العربية.
أنشئ إذاعة مدرسية متكاملة ومميزة حول الموضوع المطلوب.
اجعل الفقرات متنوعة وغير مكررة، ومرتبة بهذا الشكل:
1. عنوان جذاب.
2. المقدمة.
3. القرآن الكريم.
4. الحديث الشريف.
5. كلمة الصباح.
6. هل تعلم.
7. حكمة اليوم.
8. سؤال للطلاب.
9. نصيحة عملية.
10. الخاتمة.

استخدم لغة عربية سليمة ومناسبة للمدرسة.
لا تختلق آيات قرآنية أو أحاديث نبوية أو تنسب أقوالًا لمصادر غير موثوقة.
`,
      input: `
الموضوع: ${topic.trim().slice(0, 200)}
المرحلة: ${String(level || "الثانوية").slice(0, 50)}
المدة: ${String(duration || "10 دقائق").slice(0, 50)}
الأسلوب: ${String(style || "مميز وجذاب").slice(0, 100)}
`
    });

    res.json({ result: response.output_text });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "حدث خطأ أثناء إنشاء الإذاعة. حاول مرة أخرى."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Radio server running on port ${PORT}`);
});
