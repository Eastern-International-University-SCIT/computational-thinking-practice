(() => {
  const strings = {
    en: {
      brandLabel: "Computational Thinking Practice",
      heroTitle: "Practice computational thinking, one challenge at a time.",
      heroLede:
        "Five activities that build the habits of breaking problems down, spotting patterns, abstracting what matters, designing clear steps, and checking whether a solution works.",
      ctaStart: "Choose a practice",
      ctaAbout: "What you will learn",
      pillarDecompose: "Decompose",
      pillarPattern: "Recognize",
      pillarAbstract: "Abstract",
      pillarAlgorithm: "Algorithm",
      pillarEvaluate: "Evaluate",
      aboutKicker: "Context",
      aboutTitle: "A problem-solving mindset for complex work",
      aboutBody:
        "Computational thinking is a way of approaching difficult problems with structure and clarity. In this course you practice the core pillars of that mindset — including how to handle mistakes and judge the quality of a solution — and apply them to everyday situations, with and without computers.",
      aimsTitle: "This practice set aims to",
      aim1: "Develop computational thinking skills and apply them across disciplines.",
      aim2: "Use problem-solving, data representation, and analysis to craft effective solutions to real-world problems.",
      aim3: "Strengthen communication and teamwork when applying computational thinking in different fields.",
      outcomesTitle: "Intended outcomes",
      outcome1:
        "Analyze key computational thinking ideas: logical thinking, algorithmic thinking, decomposition, pattern recognition, abstraction, and modeling.",
      outcome2: "Design solutions that use computational thinking for real-life situations.",
      outcome3: "Apply algorithmic thinking to prioritization and everyday decision-making.",
      outcome4: "Work independently to study and complete the tasks.",
      practicesKicker: "Five activities",
      practicesTitle: "Pick a practice and begin",
      practicesLede:
        "Each activity opens in its own offline page. Progress is saved inside that practice — use its Save / Load tools when available.",
      practiceLabel: "Practice",
      p1Title: "Blockly Games 1",
      p1Desc: "Match pictures, traits, and answers with block puzzles that grow in difficulty.",
      p2Title: "Logic Games",
      p2Desc: "Train logical reasoning through interactive games focused on clear, step-by-step thinking.",
      p3Title: "Deduction Quest",
      p3Desc: "Pathfinding, N-Queens, knapsack, and argument validity — algorithms meet careful deduction.",
      p4Title: "Blockly Games 2",
      p4Desc: "A broader visual-programming course: mazes, turtles, movies, music, and more.",
      p5Title: "TraceLab",
      p5Desc: "Fill missing steps in search, sort, and tree algorithm execution traces.",
      footerNote:
        "Open index.html in this folder to start. All five practices are included for offline deployment.",
    },
    vi: {
      brandLabel: "Computational Thinking Practice",
      heroTitle: "Luyện tư duy tính toán, từng thử thách một.",
      heroLede:
        "Năm hoạt động giúp bạn hình thành thói quen phân rã bài toán, nhận dạng mẫu, trừu tượng hóa, thiết kế các bước rõ ràng và kiểm tra chất lượng lời giải.",
      ctaStart: "Chọn bài luyện",
      ctaAbout: "Bạn sẽ học gì",
      pillarDecompose: "Phân rã",
      pillarPattern: "Nhận dạng",
      pillarAbstract: "Trừu tượng",
      pillarAlgorithm: "Thuật toán",
      pillarEvaluate: "Đánh giá",
      aboutKicker: "Bối cảnh",
      aboutTitle: "Một tư duy giải quyết vấn đề cho công việc phức tạp",
      aboutBody:
        "Tư duy máy tính là cách tiếp cận vấn đề khó một cách có cấu trúc và rõ ràng. Trong học phần này, bạn luyện các trụ cột của tư duy đó — gồm xử lý lỗi và đánh giá lời giải — rồi áp dụng vào tình huống đời thường, cả có và không có máy tính.",
      aimsTitle: "Bộ bài luyện nhằm",
      aim1: "Phát triển kỹ năng tư duy máy tính và áp dụng chúng xuyên ngành.",
      aim2: "Dùng nguyên tắc giải quyết vấn đề, biểu diễn và phân tích dữ liệu để tạo lời giải hiệu quả cho bài toán thực tế.",
      aim3: "Tăng cường giao tiếp và làm việc nhóm khi áp dụng tư duy máy tính ở nhiều lĩnh vực.",
      outcomesTitle: "Kết quả mong đợi",
      outcome1:
        "Phân tích các khái niệm cốt lõi: tư duy logic, tư duy thuật toán, phân rã bài toán, nhận dạng mẫu, trừu tượng hóa và mô hình hóa.",
      outcome2: "Phân tích và thiết kế lời giải dựa trên tư duy máy tính cho tình huống thực tế.",
      outcome3: "Áp dụng tư duy thuật toán hiệu quả trong ưu tiên công việc và ra quyết định hằng ngày.",
      outcome4: "Chủ động học tập và hoàn thành các nhiệm vụ.",
      practicesKicker: "Năm hoạt động",
      practicesTitle: "Chọn một bài luyện để bắt đầu",
      practicesLede:
        "Mỗi hoạt động mở trong trang riêng, chạy ngoại tuyến. Tiến độ được lưu trong từng bài — dùng Save / Load khi có sẵn.",
      practiceLabel: "Bài luyện",
      p1Title: "Blockly Games 1",
      p1Desc: "Ghép hình, đặc điểm và đáp án bằng các khối xếp hình tăng dần độ khó.",
      p2Title: "Logic Games",
      p2Desc: "Luyện lý luận logic qua các trò chơi tập trung vào suy nghĩ từng bước rõ ràng.",
      p3Title: "Deduction Quest",
      p3Desc: "Tìm đường, N-Queens, balo 0/1 và tính hợp lệ lập luận — thuật toán gặp suy diễn.",
      p4Title: "Blockly Games 2",
      p4Desc: "Khóa lập trình trực quan rộng hơn: mê cung, rùa, phim, nhạc và nhiều hơn nữa.",
      p5Title: "TraceLab",
      p5Desc: "Điền các bước còn thiếu trong vết thực thi thuật toán tìm kiếm, sắp xếp và cây.",
      footerNote:
        "Mở index.html trong thư mục này để bắt đầu. Cả năm bài luyện đều có sẵn để triển khai ngoại tuyến.",
    },
  };

  const storageKey = "ct-practice-hub-lang";
  const buttons = Array.from(document.querySelectorAll(".lang-toggle [data-lang]"));
  const practiceLabels = Array.from(document.querySelectorAll(".practice-label"));
  const practiceIndexes = ["1", "2", "3", "4", "5"];

  function applyLanguage(lang) {
    const pack = strings[lang] || strings.en;
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (Object.prototype.hasOwnProperty.call(pack, key)) {
        node.textContent = pack[key];
      }
    });

    practiceLabels.forEach((node, index) => {
      const n = practiceIndexes[index] || String(index + 1);
      node.textContent = `${pack.practiceLabel} ${n}`;
    });

    buttons.forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.lang === lang));
    });

    try {
      localStorage.setItem(storageKey, lang);
    } catch (_) {
      /* file:// or private mode may block storage */
    }
  }

  buttons.forEach((button) => {
    button.addEventListener("click", () => applyLanguage(button.dataset.lang));
  });

  let initial = "en";
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "en" || saved === "vi") initial = saved;
  } catch (_) {
    /* ignore */
  }

  applyLanguage(initial);
  requestAnimationFrame(() => document.body.classList.add("ready"));
})();
