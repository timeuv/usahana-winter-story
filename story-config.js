/**
 * story-config.js (V3 — Deep Slow-UX 3D Interactive Story)
 * =====================================================================
 * ไฟล์เดียวสำหรับแก้ไขข้อความ คำถาม จดหมาย ความทรงจำ และเพลงทั้งหมด
 * แค่แก้ไขข้อความในเครื่องหมายคำพูด "..." แล้วบันทึก จากนั้นรีเฟรชหน้าเว็บได้เลย
 *
 * กฎความจำเพาะ (Specificity Rule) จากงานวิจัยความสัมพันธ์:
 *   ลองเช็กข้อความใน loveMapNotes และ unfinishedGratitude ด้านล่างว่า
 *   "ถ้าเปลี่ยนชื่อแฟนเป็นคนอื่น ข้อความนี้ยังใช้ได้ไหม?"
 *   ยิ่งแก้ให้เจาะจงถึงนิสัย คำพูด หรือเหตุการณ์จริงของพวกคุณสองคนมากเท่าไหร่
 *   ตอนเฉลยใน Act IV ก็จะยิ่งกินใจมากเท่านั้น!
 *
 * วิธีใส่รูปจริงของคุณ (ไม่บังคับ):
 *   1. นำไฟล์รูปไปวางไว้ในโฟลเดอร์ photos/
 *      - photos/memory_rub.jpg  (ภาพใต้เกล็ดน้ำแข็งใน Act II)
 *      - photos/memory1.jpg     (ลูกแก้วความทรงจำโปรดใน Act V)
 *      - photos/candid1.jpg     (ลูกแก้วสติกเกอร์แอบดูใน Act V)
 *   2. หากยังไม่มีไฟล์รูป ระบบจะสลับไปแสดงภาพวาด Usahana น่ารัก ๆ แทนอัตโนมัติ!
 * =====================================================================
 */

(function () {
  // --- Act II: คำถามอุ่นเครื่อง 2 ข้อ (Warm Perception, Low-Risk & Nostalgic) ---
  const WARMUP_QUESTIONS = [
    {
      id: "w1",
      targetIndex: 0, // 3D Winter Galaxy & Crescent Moon
      eyebrow: "อุ่นเครื่องใจ • 1 / 2",
      prompt: "คืนที่อากาศเย็น ๆ แบบนี้\nบรรยากาศไหนที่ทำให้เธอรู้สึกสบายใจที่สุด?",
      choices: [
        {
          id: "w1-quiet-sky",
          label: "มองท้องฟ้าเงียบ ๆ ฟังลมเย็นกับเพลงช้า ๆ",
          mirrorPhrase: "นั่งมองท้องฟ้าเงียบ ๆ ปล่อยให้ใจได้พักตามจังหวะของตัวเอง",
          partnerWhisper: "เค้าก็ชอบความเงียบแบบนั้นนะ โดยเฉพาะตอนมีเธอนั่งอยู่ใกล้ ๆ",
        },
        {
          id: "w1-warm-drink",
          label: "ถือแก้วเครื่องดื่มอุ่น ๆ ในห้องที่มีไฟสลัว",
          mirrorPhrase: "ถือแก้วเครื่องดื่มอุ่น ๆ อยู่ในมุมที่ปลอดภัยและอบอุ่นที่สุด",
          partnerWhisper: "นึกภาพเธอถือแก้วอุ่น ๆ แล้วยิ้มเบา ๆ ก็ใจฟูขึ้นมาเลย",
        },
        {
          id: "w1-lights",
          label: "เดินช้า ๆ ดูไฟคริสต์มาสกับคนที่คุยกันได้ทุกเรื่อง",
          mirrorPhrase: "เดินช้า ๆ ดูไฟคริสต์มาสกับคนที่ทำให้ไม่ต้องคิดอะไรเยอะ",
          partnerWhisper: "ปีนี้ก็อยากเดินดูไฟช้า ๆ ข้างเธอแบบนั้นไปเรื่อย ๆ เลยนะ",
        },
      ],
    },
    {
      id: "w2",
      targetIndex: 1, // 3D Thick Blooming Rose
      eyebrow: "อุ่นเครื่องใจ • 2 / 2",
      prompt: "เวลาคิดถึง 'วันธรรมดาที่ดีมาก ๆ' ของเรา\nภาพแรกที่ผุดขึ้นมาในหัวเธอเป็นแบบไหน?",
      choices: [
        {
          id: "w2-laugh",
          label: "ตอนเราหัวเราะกับเรื่องไร้สาระจนแทบหยุดไม่อยู่",
          mirrorPhrase: "เสียงหัวเราะในเรื่องเล็ก ๆ ที่ทำให้ลืมความเหนื่อยไปหมดเลย",
          partnerWhisper: "เสียงหัวเราะของเธอในตอนนั้น คือของขวัญที่เค้าชอบที่สุดเลย",
        },
        {
          id: "w2-food",
          label: "ตอนกินของอร่อยด้วยกันหลังวันที่เหนื่อยมาก ๆ",
          mirrorPhrase: "มื้ออร่อยธรรมดา ๆ ที่เยียวยาวันที่หนักมาได้ทั้งวัน",
          partnerWhisper: "จริง ๆ แค่ได้เห็นเธออร่อยและตาเป็นประกาย เค้าก็อิ่มใจแล้ว",
        },
        {
          id: "w2-still",
          label: "ตอนอยู่ด้วยกันเงียบ ๆ แต่รู้สึกอุ่นใจอย่างบอกไม่ถูก",
          mirrorPhrase: "ความเงียบที่ไม่อึดอัด แค่นั่งใกล้กันก็รู้ว่าปลอดภัย",
          partnerWhisper: "ช่วงเวลาที่ไม่ต้องพูดอะไรแต่สบายใจที่สุด มีแค่ตอนอยู่กับเธอเลย",
        },
      ],
    },
  ];

  // --- Act III: คำถามอุปมาเชิงลึก 4 ข้อ (Narrative-Therapy Metaphor + Optional Text + Skip) ---
  const DEEP_QUESTIONS = [
    {
      id: "d1",
      targetIndex: 2, // 3D Glowing Winter Lantern
      eyebrow: "คุยกับตัวเอง • 1 / 4",
      prompt: "ถ้าความเหนื่อยที่เธอแบกไว้ตลอดปีนี้เป็น 'สิ่งของ' สักชิ้นในกระเป๋า\nมันน่าจะหน้าตาแบบไหน?",
      allowText: true,
      textPlaceholder: "หรือเล่าในแบบของเธอสั้น ๆ ตรงนี้ก็ได้นะ...",
      skipLabel: "ข้ามข้อนี้ได้นะ",
      defaultPartnerWhisper: "ไม่ว่ามันจะหนักหรือหน้าตาแบบไหน คืนนี้วางมันลงพักไว้ก่อนได้นะ",
      choices: [
        {
          id: "d1-stone",
          label: "ก้อนหินเล็ก ๆ ที่ดูไม่ใหญ่ แต่พกนาน ๆ แล้วเมื่อยมาก",
          mirrorPhrase: "ก้อนหินเล็ก ๆ ที่สะสมมานานจนลืมไปว่ามันหนักแค่ไหน",
          archetypeTrait: "moon",
          partnerWhisper: "เธอเก่งมากเลยที่พกมันเดินมาได้ไกลขนาดนี้โดยไม่ค่อยบ่นสักคำ",
        },
        {
          id: "d1-tangle",
          label: "กองกระดาษหรือสายไฟพันกัน ที่ไม่รู้จะเริ่มคลายตรงไหนก่อน",
          mirrorPhrase: "ความคิดหลายอย่างที่พันกันจนบางวันไม่รู้จะเริ่มวางตรงไหนก่อน",
          archetypeTrait: "star",
          partnerWhisper: "ไม่ต้องรีบคลายมันให้หมดในคืนเดียวก็ได้ เค้าช่วยถือปลายอีกข้างให้นะ",
        },
        {
          id: "d1-coat",
          label: "เสื้อกันหนาวเปียกฝน ที่หนักขึ้นเรื่อย ๆ แต่ยังถอดออกไม่ได้",
          mirrorPhrase: "ความรับผิดชอบที่หนักขึ้นเรื่อย ๆ จนอยากถอดพักหายใจสักครู่",
          archetypeTrait: "hearth",
          partnerWhisper: "คืนนี้เข้ามาหลบหนาวข้างในก่อนนะ ไม่ต้องเปียกฝนอยู่คนเดียวแล้ว",
        },
      ],
    },
    {
      id: "d2",
      targetIndex: 1, // 3D Thick Blooming Rose
      eyebrow: "คุยกับตัวเอง • 2 / 4",
      prompt: "ถ้ามีห้องลับที่โลกข้างนอกเข้ามายุ่งไม่ได้เลย\nตอนนี้เธออยากเข้าไปทำอะไรในนั้นที่สุด?",
      allowText: true,
      textPlaceholder: "อยากทำอะไรในห้องลับของเธอบอกได้นะ...",
      skipLabel: "ข้ามข้อนี้ได้นะ",
      defaultPartnerWhisper: "ขอให้ห้องลับนั้นมีพื้นที่ให้เธอนอนพักใจได้นานเท่าที่ต้องการเลยนะ",
      choices: [
        {
          id: "d2-sleep",
          label: "นอนหลับยาว ๆ โดยไม่ต้องตั้งนาฬิกาปลุกและไม่รู้สึกผิด",
          mirrorPhrase: "การได้หลับสนิทเต็มที่ โดยไม่ต้องกังวลกับพรุ่งนี้สักคืน",
          archetypeTrait: "moon",
          partnerWhisper: "เธอกำลังเหนื่อยจริง ๆ สินะ... คืนนี้อนุญาตให้ตัวเองพักให้เต็มที่เลยนะ",
        },
        {
          id: "d2-cry",
          label: "นั่งปล่อยใจเงียบ ๆ ให้ความรู้สึกทั้งหมดไหลออกมาได้เต็มที่",
          mirrorPhrase: "การมีที่ปลอดภัยพอที่จะไม่ต้องเข้มแข็งและไม่ต้องฝืนยิ้ม",
          archetypeTrait: "bloom",
          partnerWhisper: "อยู่ตรงหน้าเค้า เธอไม่จำเป็นต้องฝืนเข้มแข็งตลอดเวลาเลยรู้ไหม",
        },
        {
          id: "d2-create",
          label: "นั่งทำสิ่งที่ชอบช้า ๆ ฟังเพลงอุ่น ๆ โดยไม่มีใครมาเร่ง",
          mirrorPhrase: "การได้กลับมาทำเรื่องเล็ก ๆ ที่รัก ในจังหวะที่ช้าลง",
          archetypeTrait: "star",
          partnerWhisper: "เค้าชอบเวลาเธอได้อยู่กับสิ่งที่รักที่สุดเลย แววตาเธอสว่างมากจริง ๆ",
        },
      ],
    },
    {
      id: "d3",
      targetIndex: 3, // 3D Pastel Usahana Silhouette
      eyebrow: "คุยกับตัวเอง • 3 / 4",
      prompt: "ครั้งสุดท้ายที่เธอบอกกับตัวเองอย่างจริงใจว่า\n'ไม่เป็นไรนะ เธอทำดีที่สุดแล้ว' คือเมื่อไหร่?",
      allowText: true,
      textPlaceholder: "เขียนคำปลอบเล็ก ๆ ถึงตัวเองก็ได้นะ...",
      skipLabel: "ข้ามข้อนี้ได้นะ",
      defaultPartnerWhisper: "ถ้ายังไม่ได้พูดคำนั้นมานานแล้ว คืนนี้เค้าขอเป็นคนพูดแทนให้ก่อนนะ",
      choices: [
        {
          id: "d3-longago",
          label: "นานมากแล้ว... จนแทบจำไม่ได้เลยว่าครั้งสุดท้ายเมื่อไหร่",
          mirrorPhrase: "เผลอลืมชมตัวเองมานานมาก จนจำไม่ค่อยได้ว่าตัวเองเก่งแค่ไหน",
          archetypeTrait: "moon",
          partnerWhisper: "งั้นคืนนี้เค้าขอพูดดัง ๆ เลยนะ... เธอทำดีที่สุดแล้วจริง ๆ",
        },
        {
          id: "d3-sometimes",
          label: "บางวันก็พอพูดได้ แต่ลึก ๆ ยังรู้สึกว่าตัวเองยังทำได้ดีกว่านี้",
          mirrorPhrase: "พยายามปลอบใจตัวเองอยู่เสมอ แต่ก็ยังเผลอกดดันตัวเองอยู่ลึก ๆ",
          archetypeTrait: "star",
          partnerWhisper: "เท่าที่เป็นอยู่ตอนนี้ เธอก็มีค่าและเก่งมากพอแล้วจริง ๆ นะ",
        },
        {
          id: "d3-recent",
          label: "เพิ่งเริ่มหัดพูดกับตัวเองแบบนั้นบ้าง แต่ก็ยังเขินอยู่ดี",
          mirrorPhrase: "กำลังค่อย ๆ หัดใจดีกับตัวเองมากขึ้นทีละนิดอย่างอ่อนโยน",
          archetypeTrait: "bloom",
          partnerWhisper: "ภูมิใจในเธอมากเลยนะที่ค่อย ๆ หัดโอบกอดตัวเองได้เก่งขึ้นทุกวัน",
        },
      ],
    },
    {
      id: "d4",
      targetIndex: 3, // 3D Pastel Usahana Silhouette
      eyebrow: "คุยกับตัวเอง • 4 / 4",
      prompt: "ถ้าหัวใจของเธอพูดกับเธอได้ตอนนี้\nมันน่าจะอยากบอกอะไรเธอมากที่สุด?",
      allowText: true,
      textPlaceholder: "อยากได้ยินคำไหนจากหัวใจตัวเอง...",
      skipLabel: "ข้ามข้อนี้ได้นะ",
      defaultPartnerWhisper: "หัวใจของเธออ่อนโยนมากเลยนะ... และเค้าก็อยากช่วยดูแลมันไปด้วยกัน",
      choices: [
        {
          id: "d4-rest",
          label: "พักก่อนเถอะนะ ไม่ต้องรีบเก่งให้ครบทุกอย่างก็ได้",
          mirrorPhrase: "อยากให้เธอลองพักก่อน ไม่ต้องแบกทุกอย่างให้สมบูรณ์แบบก็ได้",
          archetypeTrait: "hearth",
          partnerWhisper: "เค้าเห็นด้วยกับหัวใจเธอเลย... เธอพักได้เสมอเมื่อมีเค้าอยู่ตรงนี้",
        },
        {
          id: "d4-proud",
          label: "ขอบคุณนะที่ผ่านปีนี้มาได้จนถึงคืนนี้จริง ๆ",
          mirrorPhrase: "อยากขอบคุณตัวเองที่อดทนผ่านเรื่องราวทั้งหมดมาจนถึงคืนนี้",
          archetypeTrait: "bloom",
          partnerWhisper: "เค้าก็อยากขอบคุณเธอเหมือนกัน ที่เดินผ่านปีนี้มาด้วยกันจนถึงวันนี้",
        },
        {
          id: "d4-hug",
          label: "อยากถูกกอดแน่น ๆ โดยไม่ต้องอธิบายเหตุผลอะไรเลย",
          mirrorPhrase: "อยากถูกกอดไว้เงียบ ๆ เพื่อบอกว่าเธอไม่ได้อยู่คนเดียวจริง ๆ",
          archetypeTrait: "hearth",
          partnerWhisper: "จบหน้านี้แล้ว... ขอกอดแน่น ๆ แบบไม่ต้องพูดอะไรเลยสักพักนะ",
        },
      ],
    },
  ];

  const ALL_QUESTIONS = [...WARMUP_QUESTIONS, ...DEEP_QUESTIONS];

  const CHECKIN_LEVELS = [
    { value: 0, label: "เบาสบายใจ", emoji: "🌤️", mirrorText: "หัวใจกำลังเบาสบายในคืนนี้" },
    { value: 1, label: "พอไหว เรื่อย ๆ", emoji: "🌙", mirrorText: "ยังพอประคองใจไปได้เรื่อย ๆ" },
    { value: 2, label: "มีเรื่องค้างใจอยู่นิดหน่อย", emoji: "☁️", mirrorText: "มีเรื่องเล็ก ๆ ค้างอยู่ในใจนิดหน่อย" },
    { value: 3, label: "ค่อนข้างเหนื่อยเลยช่วงนี้", emoji: "🌬️", mirrorText: "เหนื่อยล้ามาไม่น้อยเลยช่วงนี้" },
    { value: 4, label: "เหนื่อยและหนักมากจริง ๆ", emoji: "🌧️", mirrorText: "แบกความเหนื่อยมาหนักมากจริง ๆ ในวันนี้" },
  ];

  const RESULT_ARCHETYPES = {
    moon: {
      archetypeTitle: "แสงจันทร์เงียบ ๆ ที่อบอุ่นเกินใคร 🌙",
      archetypeDesc:
        "เธอเป็นคนที่มักเก็บเรื่องหนักไว้กับตัวเองเพื่อให้คนรอบข้างสบายใจ ทั้งที่ข้างในอ่อนโยนมากเลยนะ คืนนี้ขอให้พักใจได้เต็มที่ ไม่ต้องเก่งตลอดเวลาก็ได้",
    },
    hearth: {
      archetypeTitle: "บ้านหลังเล็ก ๆ ที่ทุกคนอยากกลับไปหา 🕯️",
      archetypeDesc:
        "หัวใจของเธอให้ค่ากับความสบายใจและการอยู่ข้าง ๆ กันมากกว่าคำพูดใหญ่โต แค่เธออยู่ตรงนี้ โลกของคนรอบตัวก็อุ่นขึ้นโดยไม่รู้ตัวเลย",
    },
    bloom: {
      archetypeTitle: "ดอกไม้กลางฤดูหนาวที่ยังยิ้มได้เสมอ 🌹",
      archetypeDesc:
        "ต่อให้บางวันลมจะแรงแค่ไหน เธอก็ยังคอยเก็บเรื่องราวดี ๆ เล็กน้อยไว้ในใจเสมอ ขอบคุณที่ยังคงอ่อนโยนและเป็นรอยยิ้มให้กับทุกวันนะ",
    },
    star: {
      archetypeTitle: "ดาวดวงเล็กที่ส่องทางให้ตัวเองอย่างเข้มแข็ง ✨",
      archetypeDesc:
        "เธอผ่านคืนที่เหนื่อย ๆ มาได้ด้วยความอดทนที่น่ารักและเงียบงามที่สุด และรู้ไหม... เธอไม่จำเป็นต้องส่องแสงคนเดียวในทุกคืนอีกต่อไปแล้วนะ",
    },
  };

  // --- Helper: ค้นหาและจัดรูปแบบคำตอบให้ปลอดภัยเสมอ ไม่ว่าจะถูกส่งมาแบบ object/array/id/customText/skip ---
  function extractAnswerEntry(answers, q) {
    if (!answers) return null;
    if (Array.isArray(answers)) {
      const byObj = answers.find((a) => a && typeof a === "object" && a.questionId === q.id);
      if (byObj) return byObj;
      const idx = ALL_QUESTIONS.indexOf(q);
      if (idx >= 0 && answers[idx] !== undefined) return answers[idx];
      const dIdx = DEEP_QUESTIONS.indexOf(q);
      if (dIdx >= 0 && answers.length === 4 && answers[dIdx] !== undefined) return answers[dIdx];
      return null;
    }
    if (typeof answers === "object") {
      return answers[q.id] !== undefined ? answers[q.id] : null;
    }
    return null;
  }

  function resolveAnswerInfo(q, raw) {
    if (raw === null || raw === undefined) return { skipped: true };
    if (typeof raw === "object" && raw.skipped) return { skipped: true };
    if (typeof raw === "object" && typeof raw.customText === "string" && raw.customText.trim()) {
      return { customText: raw.customText.trim(), archetypeTrait: raw.archetypeTrait || null };
    }
    if (typeof raw === "object" && typeof raw.text === "string" && raw.text.trim() && !raw.mirrorPhrase) {
      return { customText: raw.text.trim(), archetypeTrait: raw.archetypeTrait || null };
    }
    if (typeof raw === "object" && raw.mirrorPhrase) {
      return { choice: raw };
    }
    if (typeof raw === "number" && q.choices[raw]) {
      return { choice: q.choices[raw] };
    }
    if (typeof raw === "string") {
      const byId = q.choices.find((c) => c.id === raw);
      if (byId) return { choice: byId };
      const byLabel = q.choices.find((c) => c.label === raw);
      if (byLabel) return { choice: byLabel };
      if (raw.trim()) return { customText: raw.trim() };
    }
    if (typeof raw === "object") {
      if (raw.choice && raw.choice.mirrorPhrase) return { choice: raw.choice };
      if (raw.choiceId) {
        const found = q.choices.find((c) => c.id === raw.choiceId);
        if (found) return { choice: found };
      }
      if (typeof raw.choiceIndex === "number" && q.choices[raw.choiceIndex]) {
        return { choice: q.choices[raw.choiceIndex] };
      }
    }
    return { skipped: true };
  }

  function trimText(str, maxLen = 72) {
    if (!str) return "";
    const clean = String(str).replace(/\s+/g, " ").trim();
    return clean.length > maxLen ? clean.slice(0, maxLen).trim() + "…" : clean;
  }

  // --- ข้อมูล Love Maps (Specificity Rule) และ Unfinished Gratitude ---
  // แนะนำให้แก้เป็นนิสัย คำพูด หรือเหตุการณ์จริงของคุณกับแฟน!
  const LOVE_MAP_NOTES = [
    "เค้าสังเกตเสมอเลยนะว่าเวลาเธอเหนื่อย เธอมักจะเงียบลงนิดหน่อยและพยายามฝืนยิ้มเพื่อไม่ให้คนรอบข้างเป็นห่วง",
    "เค้าชอบความใส่ใจเรื่องเล็ก ๆ ของเธอ เวลาเธอจำรายละเอียดอะไรเล็กน้อยได้โดยที่ไม่มีใครขอ มันน่ารักมากจริง ๆ",
    "ทุกครั้งที่เธอยอมผ่อนลมหายใจและหัวเราะออกมาอย่างสบายใจ นั่นคือช่วงเวลาที่เค้าอยากปกป้องไว้ที่สุดเลย",
  ];

  const UNFINISHED_GRATITUDE =
    "ขอบคุณสำหรับทุกอย่างที่เธออดทนและทำเพื่อเราตลอดทั้งปีนี้นะ และถ้ามีวันไหนที่เค้าเผลอละเลยหรือใจร้อนไปบ้าง เค้าขอโทษจริง ๆ... คืนนี้อยากเริ่มปีหน้าด้วยการดูแลหัวใจเธอให้ดีกว่าเดิมนะ";

  window.STORY_CONFIG = {
    // --- ข้อมูลหลัก ---
    partnerName: "คนเก่งของเค้า", // ชื่อเรียกแฟน (ค่าเริ่มต้นถ้าไม่ได้พิมพ์ใหม่ใน Act I)
    senderName: "เค้าเอง",          // ชื่อผู้ให้ (แสดงท้ายจดหมาย)
    anniversaryStart: "2025-12-24", // วันเริ่มคบ (YYYY-MM-DD)

    // --- Act I: ห้องวางสัมภาระ & พิธีกรรม (Ritual Safety + Name + Check-in + Settle Hold) ---
    act1: {
      eyebrow: "คืนหนึ่งในฤดูหนาว",
      durationHint: "ขอเวลาให้ตัวเองเงียบ ๆ สัก 7 นาทีนะ",
      soundReminder: "ใส่หูฟัง เปิดเสียง และอย่าลืมปลดปุ่มปิดเสียงข้างเครื่องด้วยนะ",
      safetyNote: "พื้นที่นี้ไม่มีการตรวจข้อสอบ ข้อไหนไม่อยากตอบ กดข้ามได้เลยนะ",
      namePrompt: "คืนนี้อยากให้เรียกเธอว่าอะไรดี?",
      defaultName: "คนเก่งของเค้า",
      startBtn: "เปิดเสียงและเริ่มเดินทาง",
      checkinPrompt: "ก่อนเริ่ม... วันนี้หัวใจของเธอหนักหรือเบาแค่ไหน?",
      checkinLevels: CHECKIN_LEVELS,
      settlePrompt: "กดค้างไว้เบา ๆ 3 วินาที... ค่อย ๆ วางสัมภาระของวันนี้ลงตรงนี้ก่อนนะ",
      settleDone: "วางลงเรียบร้อยแล้ว... หายใจเข้าลึก ๆ นะ",
    },

    // --- Act II: อุ่นเครื่องด้วยความทรงจำ & สัมผัส ---
    warmupQuestions: WARMUP_QUESTIONS,
    rubMemory: {
      eyebrow: "ความทรงจำใต้เกล็ดหิมะ",
      instruction: "ใช้นิ้วค่อย ๆ ถูเกล็ดน้ำแข็งบนกระจกออกสิ",
      src: "photos/memory_rub.jpg", // วางรูปความทรงจำอุ่น ๆ ไว้ที่ photos/memory_rub.jpg (ไม่บังคับ)
      fallbackArt: "starry-walk",
      date: "ช่วงเวลาที่อยากเก็บไว้",
      caption: "ในคืนหนาว ๆ แค่มีภาพนี้ก็อุ่นขึ้นทันทีเลย",
      whisper: "บางความทรงจำไม่ได้เสียงดัง... แต่มันอุ่นอยู่ในใจได้นานมากเลยนะ",
    },

    // --- Act III: ห้องคุยกับตัวเองผ่านอุปมา + กดค้างประคองหัวใจ ---
    deepQuestions: DEEP_QUESTIONS,
    act3Hold: {
      eyebrow: "ประคองแสงอุ่น",
      intro: "บางสิ่งที่สำคัญที่สุด มักจะเปราะบางกว่าที่เราคิด...",
      instruction: "กดค้างไว้กลางหัวใจ เพื่อกอดแสงนี้ไม่ให้ปลิวหายไปนะ",
      holdingLines: [
        "อุ่นขึ้นแล้ว...",
        "อีกนิดเดียวนะ อย่าเพิ่งปล่อยมือ...",
        "ความอุ่นของเธอดึงมันกลับมาแล้ว ♡",
      ],
      completeLine: "ขอบคุณที่ไม่ปล่อยมือนะ",
    },

    // --- Love Maps & Unfinished Gratitude (แก้ให้เป็นเรื่องจริงของคุณทั้งคู่ได้เลย!) ---
    loveMapNotes: LOVE_MAP_NOTES,
    unfinishedGratitude: UNFINISHED_GRATITUDE,

    // --- Act IV: ความเงียบ → กระจกสะท้อนใจ (Mirror Reveal) ---
    act4: {
      hesitationLine: "เมื่อกี้เธอหยุดคิดอยู่แป๊บนึงเลยนะ... ไม่เป็นไรเลย",
      buildMirrorLines(state) {
        const safe = state && typeof state === "object" ? state : {};
        const name =
          typeof safe.playerName === "string" && safe.playerName.trim()
            ? safe.playerName.trim()
            : window.STORY_CONFIG.partnerName;
        const levelIdx =
          typeof safe.checkinLevel === "number" && CHECKIN_LEVELS[safe.checkinLevel]
            ? safe.checkinLevel
            : 2;
        const checkin = CHECKIN_LEVELS[levelIdx];
        const hesitated = Boolean(safe.hesitated);
        const answers = safe.answers;

        const w2 = resolveAnswerInfo(WARMUP_QUESTIONS[1], extractAnswerEntry(answers, WARMUP_QUESTIONS[1]));
        const d1 = resolveAnswerInfo(DEEP_QUESTIONS[0], extractAnswerEntry(answers, DEEP_QUESTIONS[0]));
        const d2 = resolveAnswerInfo(DEEP_QUESTIONS[1], extractAnswerEntry(answers, DEEP_QUESTIONS[1]));
        const d3 = resolveAnswerInfo(DEEP_QUESTIONS[2], extractAnswerEntry(answers, DEEP_QUESTIONS[2]));
        const d4 = resolveAnswerInfo(DEEP_QUESTIONS[3], extractAnswerEntry(answers, DEEP_QUESTIONS[3]));

        const lines = [];

        // 1. สะท้อนชื่อ & ระดับความหนักใจจาก Act I
        lines.push(`${name}... ตอนเริ่มต้นเธอเล่าให้ฟังว่า "${checkin.mirrorText}"`);

        // 2. สะท้อนช่วงหยุดคิด (ถ้ามี)
        if (hesitated) {
          lines.push(this.hesitationLine);
        }

        // 3. สะท้อนคำตอบจริงของเธอใน Act II & III (รองรับทั้ง choice, customText และ skip!)
        if (d1.customText) {
          lines.push(`เรื่องความเหนื่อยที่เธอแบกไว้ เธอเขียนบอกไว้ว่า "${trimText(d1.customText)}"`);
        } else if (d1.choice) {
          lines.push(`ความเหนื่อยตลอดปีนี้ของเธอ เหมือน${d1.choice.mirrorPhrase}`);
        } else if (w2.choice) {
          lines.push(`ในความทรงจำที่ดีที่สุด เธอยังเก็บ${w2.choice.mirrorPhrase}`);
        }

        if (d2.customText) {
          lines.push(`ในห้องลับของเธอ เธอแค่อยาก "${trimText(d2.customText)}"`);
        } else if (d2.choice) {
          lines.push(`ถ้าได้พักในห้องลับที่ไม่มีใครมารบกวน เธอคงเลือก${d2.choice.mirrorPhrase}`);
        }

        if (d3.customText) {
          lines.push(`คำที่เธออยากบอกตัวเองคือ "${trimText(d3.customText)}"`);
        } else if (d3.choice) {
          lines.push(`และเรื่องใจดีกับตัวเอง เธอบอกว่า${d3.choice.mirrorPhrase}`);
        }

        if (d4.customText) {
          lines.push(`หัวใจของเธอฝากบอกเบา ๆ ว่า "${trimText(d4.customText)}"`);
        } else if (d4.choice) {
          lines.push(`สิ่งที่หัวใจเธออยากบอกที่สุด คือ${d4.choice.mirrorPhrase}`);
        }

        // 4. Love Map (Specificity Rule) — พิสูจน์ว่าเค้ามองเห็นเธอจริง ๆ
        const pickedNote = LOVE_MAP_NOTES[levelIdx % LOVE_MAP_NOTES.length] || LOVE_MAP_NOTES[0];
        lines.push(`จริง ๆ แล้ว... เกมนี้ไม่ได้แค่อยากถามเธอนะ ${pickedNote}`);

        // 5. Unfinished Gratitude & gentle apology
        lines.push(UNFINISHED_GRATITUDE);

        // 6. Climax landing -> 24 & 25 Dec reveal!
        lines.push(`คืนนี้ไม่ต้องเข้มแข็งคนเดียวอีกแล้วนะ ${name}...`);
        lines.push("สุขสันต์วันครบรอบวันที่ 24 และคริสต์มาสวันที่ 25 นะ ♡");

        return lines;
      },
    },

    // --- Act V: ห้องตกผลึก (1-Word Crystallization) ---
    crystallize: {
      eyebrow: "ก่อนก้าวเข้าสู่ปีต่อไปด้วยกัน",
      prompt: "สำหรับปีต่อไปของเรา มี 1 คำ หรือ 1 เรื่องเล็ก ๆ อะไรไหมที่เธออยากพาไปด้วยกัน?",
      placeholder: "พิมพ์ 1 คำของเธอ หรือเลือกด้านล่าง...",
      chips: [
        "ความสบายใจ",
        "อยู่ข้างกันไปนาน ๆ",
        "ใจดีกับตัวเองมากขึ้น",
        "กินของอร่อยด้วยกัน",
      ],
      confirmBtn: "เก็บคำนี้ไว้ด้วยกัน ✦",
    },

    // --- Act V: 3D Sanctuary + Keepsake Card + Full Letter ---
    act5: {
      badge: "24 • 25 ธันวาคม",
      subtitle: "หมุน 360° หรือลองซูมเข้าไปดูใกล้ ๆ สิ",
      resultCardTitle: "ผลลัพธ์หัวใจของเธอในคืนนี้",
      keepsakeClosing: "ปิดหน้าจอแล้วหันมากอดกันในชีวิตจริงนะ ♡",

      buildResultSummary(answers) {
        const counts = { moon: 0, hearth: 0, bloom: 0, star: 0 };
        DEEP_QUESTIONS.forEach((q) => {
          const info = resolveAnswerInfo(q, extractAnswerEntry(answers, q));
          const trait = (info.choice && info.choice.archetypeTrait) || info.archetypeTrait;
          if (trait && counts[trait] !== undefined) counts[trait] += 1;
        });
        let topTrait = "hearth";
        let best = 0;
        for (const [k, v] of Object.entries(counts)) {
          if (v > best) {
            best = v;
            topTrait = k;
          }
        }
        return RESULT_ARCHETYPES[topTrait];
      },

      letterTitle: "ถึงคนเก่งในคืนครบรอบและคริสต์มาส",
      letterParagraphs: [
        "สุขสันต์วันครบรอบวันที่ 24 และสุขสันต์วันคริสต์มาสวันที่ 25 นะ ขอบคุณที่ยังจับมือกันเดินผ่านทั้งวันที่สดใสและวันที่เหนื่อยล้ามาด้วยกันจนถึงคืนนี้",
        "เค้าชอบความใจดีแบบเงียบ ๆ ของเธอที่สุดเลยนะ ขอบคุณสำหรับทุกรอยยิ้ม ทุกครั้งที่ตั้งใจฟังเรื่องเล็กน้อยของเค้า และทุกวันที่ทำให้โลกธรรมดาใบนี้อุ่นขึ้นกว่าที่เคย",
        "ถ้าวันไหนเธอเผลอลืมใจดีกับตัวเอง หรือรู้สึกว่าคืนนี้หนาวเกินไป ขอให้กลับมาเปิดหน้านี้ดูนะ จำไว้ว่ามีเค้าอยู่ตรงนี้เสมอ พร้อมนั่งเงียบ ๆ ข้าง ๆ และกอดเธอไว้โดยไม่ต้องมีเงื่อนไขอะไรเลย",
        "ขอให้ทุกฤดูหนาวต่อจากนี้ใจดีกับเธอให้มาก ๆ และขอให้เรายังได้ดูไฟคริสต์มาสด้วยกันแบบนี้ไปอีกนานเลยนะ",
      ],
      letterSignoff: "รักเธอเสมอในทุกฤดูหนาว ❄️♡",

      // ลูกแก้วความทรงจำ 4 ดวงริมจอ (ไม่บังโมเดล 3D ตรงกลาง!)
      memoryOrbs: [
        {
          id: "orb-starry",
          label: "คืนแรกของเรา",
          mode: "illustrated",
          art: "starry-walk",
          date: "คืนแรกที่มีเธอ",
          caption: "ท้องฟ้าคืนนั้นดูสว่างกว่าทุกคืน",
          backNote:
            "ยังจำความรู้สึกตอนเริ่มคุยกันได้ชัดเจนเลย แค่มีเธออยู่ใกล้ ๆ เรื่องธรรมดาวันนั้นก็กลายเป็นความทรงจำที่เค้าอยากเก็บไว้ตลอดไป ♡",
        },
        {
          id: "orb-cocoa",
          label: "วันธรรมดาที่อุ่น",
          mode: "illustrated",
          art: "cozy-cocoa",
          date: "วันธรรมดาที่แสนอบอุ่น",
          caption: "โกโก้อุ่น ๆ กับเสียงหัวเราะของเธอ",
          backNote:
            "เค้าชอบวันธรรมดาที่ได้อยู่กับเธอที่สุด ไม่ต้องไปที่ไหนไกล แค่นั่งคุยเรื่องเล็ก ๆ น้อย ๆ ด้วยกัน ใจเค้าก็อุ่นเหมือนถือแก้วโกโก้เลย",
        },
        {
          id: "orb-photo",
          label: "ความทรงจำโปรด",
          mode: "photo",
          src: "photos/memory1.jpg", // วางรูปคู่ที่ชอบที่สุดไว้ที่ photos/memory1.jpg
          fallbackArt: "snowglobe",
          date: "ความทรงจำที่ชอบที่สุด",
          caption: "ทุกช่วงเวลาที่มีเธอคือของขวัญชิ้นโปรด",
          backNote:
            "ถ้าเก็บช่วงเวลานี้ใส่ลูกแก้วหิมะได้ เค้าคงหยิบขึ้นมาเขย่าดูทุกคืนเลย ขอบคุณที่เข้ามาเป็นรอยยิ้มในทุกวันของเค้านะ",
        },
        {
          id: "orb-peek",
          label: "ห้ามแอบดูนะ",
          mode: "peek",
          src: "photos/candid1.jpg", // วางรูปแอบถ่ายหรือรูปหลุดน่ารัก ๆ ไว้ที่ photos/candid1.jpg
          fallbackArt: "shy-usahana",
          stickerText: "ห้ามแอบดูนะ 🙈 (แตะค้างเพื่อแง้มดู)",
          date: "มุมเผลอที่น่ารักที่สุด",
          caption: "น่ารักทุกมุมแม้ตอนเผลอ",
          backNote:
            "จริง ๆ เค้าแอบชอบมองเธอตอนเผลอมากเลยนะ เป็นธรรมชาติและน่ารักที่สุดในโลกเลย ยิ้มแบบนี้ให้เค้าดูไปนาน ๆ นะ",
        },
      ],

      // คำกระซิบที่ค่อย ๆ ปรากฏเมื่อซูมเข้าไปดูโมเดล 3D ใกล้ ๆ (ต้นไม้ / กุหลาบ / หัวใจ)
      treeWhisperWords: [
        "สุขสันต์วันครบรอบ",
        "Merry Christmas",
        "รักนะ",
        "I love you",
        "24•25 Dec",
        "อยู่ด้วยกันไปนานๆ",
        "ขอบคุณที่มีเธอ",
        "Forever ♡",
        "大好き",
        "사랑해",
        "Joyeux Noël",
        "Feliz Navidad",
        "Warm Winter",
        "My Favorite Gift",
      ],

      // --- เพลงพื้นหลัง (ถ้าเว้นว่าง "" ระบบจะบรรเลงเพลงสังเคราะห์ปรับตามอารมณ์ 3 โหมด + จังหวะเงียบก่อนเฉลย) ---
      customAudioSrc: "",
    },
  };
})();
