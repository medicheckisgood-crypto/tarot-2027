document.addEventListener("DOMContentLoaded", () => {
  // 상태 관리 변수
  let currentTopic = null;
  let shuffledDeck = [];
  let selectedCardIndices = []; // shuffledDeck 내 인덱스 최대 3개

  // DOM 요소
  const stepTopic = document.getElementById("step-topic");
  const stepDraw = document.getElementById("step-draw");
  const stepResult = document.getElementById("step-result");

  const deckTrack = document.getElementById("card-deck-track");
  const btnShuffle = document.getElementById("btn-shuffle");
  const btnReveal = document.getElementById("btn-reveal");

  // 한국 시간(KST) 기준 오늘 날짜 문자열 반환 (예: "2026-12-06")
  function getTodayKST() {
    const now = new Date();
    const utc = now.getTime() + now.getTimezoneOffset() * 60000;
    const kst = new Date(utc + 9 * 3600000);
    return kst.toISOString().slice(0, 10);
  }

  // localStorage 저장 키 생성 (주제별 + 날짜별)
  function getStorageKey(topic) {
    return `kahp_tarot_${getTodayKST()}_${topic}`;
  }

  // 1단계 화면의 주제별 '뽑기 가능 / 오늘 결과 보기' 상태 업데이트
  function updateTopicStatuses() {
    Object.keys(TOPIC_CONFIG).forEach(topic => {
      const saved = localStorage.getItem(getStorageKey(topic));
      const badge = document.getElementById(`status-${topic}`);
      if (saved) {
        badge.textContent = "오늘 결과 보기";
        badge.classList.add("done");
      } else {
        badge.textContent = "뽑기 가능";
        badge.classList.remove("done");
      }
    });
  }

  // 화면 전환 유틸리티
  function showStep(sectionEl) {
    [stepTopic, stepDraw, stepResult].forEach(sec => sec.classList.remove("active"));
    sectionEl.classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Fisher-Yates 정통 셔플 알고리즘
  function shuffleCards() {
    const copy = [...TAROT_CARDS];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    shuffledDeck = copy;
    selectedCardIndices = [];
    renderDeck();
    updateSlotUI();
  }

  // 가로 스와이프 덱 렌더링
  function renderDeck() {
    deckTrack.innerHTML = "";
    shuffledDeck.forEach((card, idx) => {
      const cardEl = document.createElement("div");
      cardEl.className = "tarot-back-card";
      cardEl.dataset.index = idx;

      const pickPos = selectedCardIndices.indexOf(idx);
      if (pickPos !== -1) {
        cardEl.classList.add("selected");
        const badge = document.createElement("span");
        badge.className = "pick-order";
        badge.textContent = pickPos + 1;
        cardEl.appendChild(badge);
      }

      cardEl.addEventListener("click", () => toggleCardSelection(idx));
      deckTrack.appendChild(cardEl);
    });
  }

  // 카드 선택 및 선택 해제 토글
  function toggleCardSelection(idx) {
    const existingPos = selectedCardIndices.indexOf(idx);
    if (existingPos !== -1) {
      selectedCardIndices.splice(existingPos, 1);
    } else {
      if (selectedCardIndices.length >= 3) {
        alert("이미 3장을 모두 선택하셨습니다. 다른 카드를 고르려면 선택된 카드를 먼저 눌러 해제해 주세요.");
        return;
      }
      selectedCardIndices.push(idx);
    }
    renderDeck();
    updateSlotUI();
  }

  // 상단 3개 슬롯 및 결과 보기 버튼 갱신
  function updateSlotUI() {
    const posNames = TOPIC_CONFIG[currentTopic].positions;
    for (let i = 0; i < 3; i++) {
      const slotBox = document.getElementById(`slot-${i}`);
      const slotLabel = document.getElementById(`slot-label-${i}`);
      if (selectedCardIndices[i] !== undefined) {
        slotBox.classList.add("filled");
        slotLabel.textContent = `${posNames[i]} (선택됨)`;
      } else {
        slotBox.classList.remove("filled");
        slotLabel.textContent = posNames[i];
      }
    }

    const count = selectedCardIndices.length;
    btnReveal.textContent = `선택한 3장 결과 보기 (${count}/3)`;
    btnReveal.disabled = count !== 3;
  }

  // 3장 종합 해석 및 긍정·주의·조언 생성 엔진
  function buildReadingResult(topic, cards) {
    const config = TOPIC_CONFIG[topic];
    const suitCounts = { major: 0, wands: 0, cups: 0, swords: 0, pentacles: 0 };
    cards.forEach(c => { suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1; });

    // 가장 비중이 높은 원소 찾기
    let dominantSuit = cards[2].suit;
    let maxCount = 0;
    Object.keys(suitCounts).forEach(s => {
      if (suitCounts[s] > maxCount) {
        maxCount = suitCounts[s];
        dominantSuit = s;
      }
    });

    const meta = SUIT_META[dominantSuit];
    const headline = `${cards[0].keywords[0]}에서 시작해 ${cards[2].keywords[0]}으로 나아가는 흐름`;

    const synthesis =
      `이번 ${config.title}에서는 '${cards[0].nameKo}', '${cards[1].nameKo}', '${cards[2].nameKo}' 세 장의 카드가 하나의 이야기로 이어집니다. ` +
      `먼저 [${config.positions[0]}] 자리에 놓인 '${cards[0].nameKo}' 카드는 현재 ${cards[0].keywords.join(", ")}의 에너지가 작동하고 있음을 보여줍니다. ` +
      `이어지는 [${config.positions[1]}]의 '${cards[1].nameKo}' 카드는 앞으로 마주할 핵심 변수와 변화의 열쇠가 '${cards[1].keywords[0]}'에 있음을 짚어주며, ` +
      `마지막 [${config.positions[2]}]에 자리한 '${cards[2].nameKo}' 카드는 결국 '${cards[2].keywords[0]}'의 태도를 취할 때 가장 만족스러운 방향으로 나아갈 수 있음을 알려줍니다. ` +
      `${meta.synthesisNote}`;

    const positives = [
      `[${cards[0].nameKo}] ${cards[0].keywords[0]}과 ${cards[0].keywords[1]}의 에너지를 바탕으로 흐름을 읽는 힘이 좋습니다.`,
      `[${cards[2].nameKo}] ${meta.positiveTip}`
    ];

    const cautions = [
      `[${cards[1].nameKo}] 변화의 과정에서 '${cards[1].keywords[2]}' 부분을 한 번 더 점검하면 시행착오를 크게 줄일 수 있습니다.`,
      `${meta.cautionTip}`
    ];

    const finalAdvice =
      `지금 가장 중요한 열쇠는 '${cards[2].nameKo}' 카드가 전하는 '${cards[2].keywords[0]}'입니다. ` +
      `주변 속도에 흔들리기보다 오늘 내 자리에서 실천할 수 있는 작은 계획부터 차분히 실행해 보세요.`;

    return {
      date: getTodayKST(),
      topic,
      cards,
      headline,
      synthesis,
      positives,
      cautions,
      finalAdvice
    };
  }

  // 결과 화면 렌더링
  function renderResultScreen(data) {
    const config = TOPIC_CONFIG[data.topic];
    document.getElementById("result-date-badge").textContent = `${data.date} 오늘의 리딩`;
    document.getElementById("result-topic-tag").textContent = config.title;
    document.getElementById("result-headline").textContent = data.headline;
    document.getElementById("result-synthesis-text").textContent = data.synthesis;

    // 3장 카드 이미지 영역
    const cardsRow = document.getElementById("result-cards-row");
    cardsRow.innerHTML = "";
    data.cards.forEach((card, idx) => {
      const icon = SUIT_META[card.suit].symbolIcon;
      const item = document.createElement("div");
      item.className = "res-card-item";
      item.innerHTML = `
        <span class="res-pos-label">${idx + 1}. ${config.positions[idx]}</span>
        <div class="res-card-frame">
          <img src="${card.img}" alt="${card.nameKo}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />
          <div class="fallback-art" style="display:none;">
            <span class="fb-num">NO. ${card.id}</span>
            <span class="fb-symbol">${icon}</span>
            <span class="fb-en">${card.nameEn}</span>
          </div>
        </div>
        <div class="res-card-name">${card.nameKo}</div>
        <div class="res-card-keywords">#${card.keywords.join(" #")}</div>
      `;
      cardsRow.appendChild(item);
    });

    // 카드별 개별 해석
    const indList = document.getElementById("result-individual-list");
    indList.innerHTML = "";
    data.cards.forEach((card, idx) => {
      const box = document.createElement("article");
      box.className = "reading-card individual-card-box";
      box.innerHTML = `
        <div class="ind-header">
          <h3>${idx + 1}번째 카드 · ${card.nameKo} (${card.nameEn})</h3>
          <span class="ind-pos">${config.positions[idx]}</span>
        </div>
        <p class="ind-symbol">🖼️ <strong>카드 상징:</strong> ${card.symbol}</p>
        <p>${card.interpretations[data.topic]}</p>
      `;
      indList.appendChild(box);
    });

    // 긍정 / 주의 / 최종 조언
    const posUl = document.getElementById("result-positive-list");
    posUl.innerHTML = data.positives.map(t => `<li>${t}</li>`).join("");

    const cauUl = document.getElementById("result-caution-list");
    cauUl.innerHTML = data.cautions.map(t => `<li>${t}</li>`).join("");

    document.getElementById("result-final-advice").textContent = data.finalAdvice;

    // 현재 표시 중인 데이터 저장 (PNG 저장용)
    window.currentResultData = data;
    showStep(stepResult);
  }

  // 결과 이미지(PNG) 생성 및 다운로드 (카카오톡 공유 최적화)
  function downloadResultPNG() {
    const data = window.currentResultData;
    if (!data) return;

    const canvas = document.getElementById("share-canvas");
    const ctx = canvas.getContext("2d");
    const config = TOPIC_CONFIG[data.topic];

    // 배경
    ctx.fillStyle = "#f4f6f9";
    ctx.fillRect(0, 0, 1080, 1680);

    // 상단 헤더
    ctx.fillStyle = "#14365d";
    ctx.fillRect(0, 0, 1080, 230);

    ctx.fillStyle = "#f6e3ba";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("한국건강관리협회 부산서부지부", 540, 75);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 52px sans-serif";
    ctx.fillText(`2027년 ${config.title}`, 540, 145);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "26px sans-serif";
    ctx.fillText(`${data.date} 오늘의 타로 리딩 결과`, 540, 195);

    // 카드 3장 박스
    data.cards.forEach((card, idx) => {
      const boxW = 300;
      const boxH = 440;
      const x = 60 + idx * 330;
      const y = 270;

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(x, y, boxW, boxH, 20);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#c89d54";
      ctx.stroke();

      ctx.fillStyle = "#007a78";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(`${idx + 1}. ${config.positions[idx]}`, x + boxW / 2, y + 48);

      // 카드 내부 프레임
      ctx.fillStyle = "#fcf9f2";
      ctx.fillRect(x + 45, y + 70, 210, 260);
      ctx.strokeStyle = "#d4af37";
      ctx.strokeRect(x + 45, y + 70, 210, 260);

      ctx.fillStyle = "#14365d";
      ctx.font = "bold 24px sans-serif";
      ctx.fillText(`NO. ${card.id}`, x + boxW / 2, y + 125);

      ctx.font = "68px sans-serif";
      ctx.fillText(SUIT_META[card.suit].symbolIcon, x + boxW / 2, y + 225);

      ctx.font = "20px sans-serif";
      ctx.fillStyle = "#5b6675";
      ctx.fillText(card.nameEn, x + boxW / 2, y + 295);

      ctx.fillStyle = "#14365d";
      ctx.font = "bold 32px sans-serif";
      ctx.fillText(card.nameKo, x + boxW / 2, y + 375);

      ctx.fillStyle = "#5b6675";
      ctx.font = "20px sans-serif";
      ctx.fillText(`#${card.keywords.join(" #")}`, x + boxW / 2, y + 412);
    });

    // 종합 해석 카드 영역
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(60, 750, 960, 560, 24);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "#14365d";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("🔮 3장 카드 종합 해석", 105, 815);

    // 줄바꿈 텍스트 출력 도우미
    function drawWrappedText(text, startX, startY, maxWidth, lineHeight, font, color) {
      ctx.font = font;
      ctx.fillStyle = color;
      let line = "";
      let y = startY;
      for (let i = 0; i < text.length; i++) {
        const testLine = line + text[i];
        if (ctx.measureText(testLine).width > maxWidth && i > 0) {
          ctx.fillText(line, startX, y);
          line = text[i];
          y += lineHeight;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, startX, y);
      return y + lineHeight;
    }

    let nextY = drawWrappedText(data.synthesis, 105, 875, 870, 42, "27px sans-serif", "#1f2937");

    ctx.fillStyle = "#007a78";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("🌿 오늘의 최종 조언", 105, nextY + 35);
    drawWrappedText(data.finalAdvice, 105, nextY + 85, 870, 40, "26px sans-serif", "#334155");

    // 하단 기관 브랜딩 및 건강 응원 멘트 블록
    ctx.fillStyle = "#14365d";
    ctx.beginPath();
    ctx.roundRect(60, 1345, 960, 275, 24);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#f6e3ba";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText("\"2027년 새해, 마음의 여유와 함께 정기 건강검진으로 몸의 건강도 챙기세요.\"", 540, 1420);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("한국건강관리협회 부산서부지부 건강검진 안내", 540, 1490);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "22px sans-serif";
    ctx.fillText("※ 본 타로 운세는 즐거움과 자기 성찰을 위한 참고용이며 의학적 진단을 대체하지 않습니다.", 540, 1560);

    // 다운로드 트리거
    const link = document.createElement("a");
    link.download = `2027_타로운세_${config.title}_${data.date}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  // 이벤트 리스너 연결
  document.querySelectorAll(".topic-card").forEach(btn => {
    btn.addEventListener("click", () => {
      const topic = btn.dataset.topic;
      currentTopic = topic;

      // 오늘 이미 뽑은 기록이 있으면 즉시 저장된 결과 표시
      const savedJson = localStorage.getItem(getStorageKey(topic));
      if (savedJson) {
        renderResultScreen(JSON.parse(savedJson));
        return;
      }

      document.getElementById("draw-topic-title").textContent = TOPIC_CONFIG[topic].title;
      shuffleCards();
      showStep(stepDraw);
    });
  });

  btnShuffle.addEventListener("click", shuffleCards);

  btnReveal.addEventListener("click", () => {
    if (selectedCardIndices.length !== 3) return;
    const pickedCards = selectedCardIndices.map(idx => shuffledDeck[idx]);
    const resultData = buildReadingResult(currentTopic, pickedCards);

    // 주제별 당일 결과 브라우저 저장
    localStorage.setItem(getStorageKey(currentTopic), JSON.stringify(resultData));
    updateTopicStatuses();
    renderResultScreen(resultData);
  });

  document.getElementById("btn-back-topic").addEventListener("click", () => {
    updateTopicStatuses();
    showStep(stepTopic);
  });

  document.getElementById("btn-result-home").addEventListener("click", () => {
    updateTopicStatuses();
    showStep(stepTopic);
  });

  document.getElementById("btn-save-png").addEventListener("click", downloadResultPNG);

  // 초기 실행
  updateTopicStatuses();
});