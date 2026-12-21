/**
 * story-config.js (V2 — Interactive 3D Psychological Story)
 * =====================================================================
 * ไฟล์เดียวสำหรับแก้ไขข้อความ คำถาม จดหมาย ความทรงจำ และเพลงทั้งหมด
 * แค่แก้ไขข้อความในเครื่องหมายคำพูด "..." แล้วบันทึก จากนั้นรีเฟรชหน้าเว็บได้เลย
 *
 * วิธีใส่รูปจริงของคุณ (ไม่บังคับ):
 *   1. นำไฟล์รูปไปวางไว้ในโฟลเดอร์ photos/ (เช่น photos/memory1.jpg)
 *   2. ชื่อไฟล์ต้องตรงกับช่อง src ใน memoryOrbs ด้านล่าง
 *   3. หากยังไม่มีไฟล์รูป ระบบจะสลับไปแสดงภาพวาด Usahana น่ารัก ๆ แทนให้อัตโนมัติ!
 * =====================================================================
 */

(function () {
  const QUESTIONS = [
    {
      id: "q1",
      targetIndex: 0, // 3D Winter Galaxy & Crescent Moon
      eyebrow: "บททดสอบเล็ก ๆ • 1 / 4",
      prompt: "ในคืนที่เหนื่อยที่สุด จนไม่อยากอธิบายอะไรให้ใครฟัง...\nเธอมักจะทำยังไง?",
      choices: [
        {
          id: "q1-quiet",
          label: "เงียบ ๆ เก็บไว้คนเดียว รอให้หายเหนื่อยเอง",
          mirrorPhrase: "เก็บความเหนื่อยไว้เงียบ ๆ คนเดียว แล้วค่อย ๆ รอให้มันจางไป",
          archetypeTrait: "moon",
        },
        {
          id: "q1-music",
          label: "เปิดเพลงเบา ๆ นั่งอยู่กับท้องฟ้าหรือห้องเงียบ ๆ",
          mirrorPhrase: "หนีไปพักใจอยู่กับเพลงเบา ๆ และความเงียบที่ไม่ต้องฝืนยิ้ม",
          archetypeTrait: "star",
        },
        {
          id: "q1-hug",
          label: "แค่หวังว่าจะมีใครสักคนอยู่ข้าง ๆ โดยไม่ต้องถามอะไร",
          mirrorPhrase: "เฝ้ารอให้มีใครสักคนนั่งอยู่ข้าง ๆ เงียบ ๆ โดยไม่ต้องอธิบายอะไรเลย",
          archetypeTrait: "hearth",
        },
      ],
    },
    {
      id: "q2",
      targetIndex: 1, // 3D Blooming Particle Rose
      eyebrow: "บททดสอบเล็ก ๆ • 2 / 4",
      prompt: "ถ้าฤดูหนาวนี้เก็บ 'ความรู้สึก' ใส่ไว้ในดอกไม้ได้หนึ่งอย่าง\nเธออยากเก็บอะไรไว้ไม่ให้หายไป?",
      choices: [
        {
          id: "q2-laughter",
          label: "เสียงหัวเราะธรรมดา ๆ ในวันที่สบายใจที่สุด",
          mirrorPhrase: "เสียงหัวเราะเบา ๆ ในวันที่ใจสบายจนลืมมองนาฬิกา",
          archetypeTrait: "bloom",
        },
        {
          id: "q2-safety",
          label: "ความรู้สึกปลอดภัย เหมือนได้กลับบ้านที่อบอุ่น",
          mirrorPhrase: "ความรู้สึกปลอดภัย เหมือนได้พักพิงในที่ที่ไม่ต้องระวังตัว",
          archetypeTrait: "hearth",
        },
        {
          id: "q2-understood",
          label: "ความรู้สึกที่มีคนเข้าใจเรา โดยไม่ต้องพูดทุกคำ",
          mirrorPhrase: "ความสบายใจเวลาที่มีใครบางคนเข้าใจ แม้เราไม่ได้พูดออกมาทุกคำ",
          archetypeTrait: "moon",
        },
      ],
    },
    {
      id: "q3",
      targetIndex: 2, // 3D Glowing Winter Lantern & Snow
      eyebrow: "บททดสอบเล็ก ๆ • 3 / 4",
      prompt: "ถ้าต้องเดินผ่านคืนที่มืดและหนาวมาก ๆ\nเธอจะเลือกพกอะไรติดมือไปหนึ่งอย่าง?",
      choices: [
        {
          id: "q3-lantern",
          label: "โคมไฟดวงเล็ก ๆ พอให้เห็นทางก้าวต่อไป",
          mirrorPhrase: "แสงโคมดวงเล็ก ๆ ที่คอยส่องให้ยังกล้าก้าวต่อทีละนิด",
          archetypeTrait: "star",
        },
        {
          id: "q3-memory",
          label: "ความทรงจำอุ่น ๆ ของคนที่ทำให้เธอยิ้มได้",
          mirrorPhrase: "ภาพความทรงจำดี ๆ ที่ทำให้อุ่นขึ้นมาทุกครั้งเวลานึกถึง",
          archetypeTrait: "bloom",
        },
        {
          id: "q3-hand",
          label: "มืออุ่น ๆ ที่จะจับกันไว้จนกว่าจะเช้า",
          mirrorPhrase: "มืออุ่น ๆ สักข้าง ที่พร้อมจับไว้แน่น ๆ จนกว่าฟ้าจะสว่าง",
          archetypeTrait: "hearth",
        },
      ],
    },
    {
      id: "q4",
      targetIndex: 3, // 3D Pastel Usahana Silhouette
      eyebrow: "บททดสอบเล็ก ๆ • 4 / 4",
      prompt: "คำถามสุดท้าย...\nตลอดปีที่ผ่านมา เธอคิดว่าตัวเอง 'ใจดีกับตัวเอง' มากพอหรือยัง?",
      choices: [
        {
          id: "q4-no",
          label: "ยังเลย เค้ารู้ตัวว่าชอบกดดันตัวเองอยู่บ่อย ๆ",
          mirrorPhrase: "รู้ตัวดีว่ายังเผลอกดดันและใจร้ายกับตัวเองอยู่บ่อย ๆ",
          archetypeTrait: "moon",
        },
        {
          id: "q4-trying",
          label: "กำลังพยายามอยู่ บางวันก็ทำได้ บางวันก็ยังไม่ไหว",
          mirrorPhrase: "กำลังพยายามเรียนรู้ที่จะใจดีกับตัวเอง แม้บางวันจะเหนื่อยมากก็ตาม",
          archetypeTrait: "star",
        },
        {
          id: "q4-more",
          label: "ดีขึ้นบ้างแล้ว แต่ก็ยังอยากได้รับคำปลอบโยนอยู่ดี",
          mirrorPhrase: "ถึงจะดีขึ้นบ้างแล้ว แต่ในมุมเล็ก ๆ ก็ยังอยากมีคนคอยปลอบอยู่เสมอ",
          archetypeTrait: "bloom",
        },
      ],
    },
  ];

  // Helper: แปลงคำตอบให้ใช้งานได้เสมอ ไม่ว่าผู้เรียกจะส่งมาเป็น object, index หรือ id
  function resolveChoice(qIdx, rawAnswer) {
    const q = QUESTIONS[qIdx];
    if (!q) return null;
    if (rawAnswer && typeof rawAnswer === "object" && rawAnswer.mirrorPhrase) {
      return rawAnswer;
    }
    if (typeof rawAnswer === "number" && q.choices[rawAnswer]) {
      return q.choices[rawAnswer];
    }
    if (typeof rawAnswer === "string") {
      const byId = q.choices.find((c) => c.id === rawAnswer);
      if (byId) return byId;
      const byLabel = q.choices.find((c) => c.label === rawAnswer);
      if (byLabel) return byLabel;
    }
    if (rawAnswer && typeof rawAnswer === "object") {
      if (rawAnswer.choiceId) {
        const found = q.choices.find((c) => c.id === rawAnswer.choiceId);
        if (found) return found;
      }
      if (typeof rawAnswer.choiceIndex === "number" && q.choices[rawAnswer.choiceIndex]) {
        return q.choices[rawAnswer.choiceIndex];
      }
      if (rawAnswer.choice && rawAnswer.choice.mirrorPhrase) {
        return rawAnswer.choice;
      }
    }
    return q.choices[0];
  }

  function normalizeAnswers(answers) {
    const list = Array.isArray(answers) ? answers : [];
    return QUESTIONS.map((_, idx) => resolveChoice(idx, list[idx]));
  }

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

  window.STORY_CONFIG = {
    // --- ข้อมูลหลัก ---
    partnerName: "คนเก่งของเค้า", // ชื่อเรียกแฟน
    senderName: "เค้าเอง",          // ชื่อผู้ให้ (แสดงท้ายจดหมาย)
    anniversaryStart: "2025-12-24", // วันเริ่มคบ (รูปแบบ YYYY-MM-DD) ถ้าไม่ต้องการนับวันให้ใส่ ""

    // --- Act I: เปิดเรื่องกลางคืนฤดูหนาว ---
    act1: {
      eyebrow: "คืนหนึ่งในฤดูหนาว",
      lines: [
        "คืนนี้ลมข้างนอกหนาวกว่าทุกวันเลยนะ...",
        "ลองวางนิ้วลงบนความมืดเบา ๆ สิ",
        "ดูสิว่าความอุ่นจากมือเธอจะปลุกอะไรขึ้นมา",
      ],
      touchHint: "แตะหน้าจอเบา ๆ เพื่อเริ่มเรื่อง",
    },

    // --- Act II: คำถามจิตวิทยาแสนอบอุ่น 4 ข้อ (เชื่อมกับ 3D Morph ทั้ง 4 แบบ) ---
    questions: QUESTIONS,

    // --- Act III: กดค้างไว้กลางหัวใจ 3D เพื่อรักษาความอบอุ่น ---
    act3: {
      eyebrow: "บททดสอบเล็ก ๆ ของความอบอุ่น",
      intro: "บางสิ่งที่สำคัญที่สุด มักจะเปราะบางกว่าที่เราคิด...",
      instruction: "กดค้างไว้กลางหัวใจ เพื่อกอดแสงนี้ไม่ให้ปลิวหายไปนะ",
      holdingLines: [
        "อุ่นขึ้นแล้ว...",
        "อีกนิดเดียวนะ อย่าเพิ่งปล่อยมือ...",
        "ความอุ่นของเธอดึงมันกลับมาแล้ว ♡",
      ],
      completeLine: "ขอบคุณที่ไม่ปล่อยมือนะ",
    },

    // --- Act IV: ช่วงเวลาสะท้อนใจ (Mirror Reveal) เหนือ Golden Christmas Vortex ---
    act4: {
      hesitationLine: "เมื่อกี้เธอหยุดคิดอยู่แป๊บนึงเลยนะ... ไม่เป็นไรเลย",
      buildMirrorLines(answers, hesitated) {
        const [a1, a2, a3, a4] = normalizeAnswers(answers);
        const lines = [];

        if (hesitated) {
          lines.push(this.hesitationLine);
        }

        lines.push(`เวลาที่เหนื่อย... เธอมักจะ${a1.mirrorPhrase}`);
        lines.push(`สิ่งที่เธออยากเก็บรักษาไว้ที่สุด คือ${a2.mirrorPhrase}`);
        lines.push(`และถ้าต้องผ่านคืนที่หนาว เธอเลือกพก${a3.mirrorPhrase}`);
        lines.push(`ส่วนเรื่องใจดีกับตัวเอง เธอบอกว่า${a4.mirrorPhrase}`);
        lines.push(
          "จริง ๆ แล้ว... เกมนี้ไม่ได้แค่อยากรู้จักเธอนะ แต่อยากบอกเธอว่าเค้ามองเห็นทุกอย่างนั้นเสมอ"
        );
        lines.push("คืนนี้ไม่ต้องเข้มแข็งคนเดียวอีกแล้วนะ...");
        lines.push("สุขสันต์วันครบรอบวันที่ 24 และคริสต์มาสวันที่ 25 นะ ♡");

        return lines;
      },
    },

    // --- Act V: พื้นที่พักใจ 3D (ต้นคริสต์มาส / กุหลาบ / หัวใจ + ลูกแก้วความทรงจำ + จดหมาย) ---
    act5: {
      badge: "24 • 25 ธันวาคม",
      subtitle: "หมุน 360° หรือลองซูมเข้าไปดูใกล้ ๆ สิ",
      resultCardTitle: "ผลลัพธ์หัวใจของเธอในคืนนี้",

      buildResultSummary(answers) {
        const picked = normalizeAnswers(answers);
        const counts = { moon: 0, hearth: 0, bloom: 0, star: 0 };
        picked.forEach((c) => {
          const trait = c && c.archetypeTrait;
          if (trait && counts[trait] !== undefined) counts[trait] += 1;
        });
        let topTrait = "hearth";
        let best = -1;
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
      // mode: "illustrated" | "photo" | "peek" (ถ้ายังไม่มีไฟล์ใน photos/ จะสลับเป็น fallbackArt อัตโนมัติ)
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

      // --- เพลงพื้นหลัง (ถ้าเว้นว่าง "" ระบบจะบรรเลงเพลงสังเคราะห์ปรับตามอารมณ์ 3 โหมดให้อัตโนมัติ) ---
      // ถ้าอยากใช้เพลง MP3 ของตัวเอง ให้นำไฟล์ไปวางในโฟลเดอร์โปรเจกต์แล้วใส่ path เช่น "music/song.mp3"
      customAudioSrc: "",
    },
  };
})();
