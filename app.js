let mentorData = null;
let currentAudio = null;
let recognition = null;

async function init() {
  const res = await fetch("./data/knowledge_qa.json?v=1");
  mentorData = await res.json();
  bindLock();
  bindTabs();
  bindVoiceQA();
  renderLectures();
  renderQuickQuestions();
}

function bindLock() {
  const unlock = () => {
    const val = (document.getElementById("passInput").value || "").trim();
    if (val === mentorData.passcode) {
      document.getElementById("lockScreen").classList.add("hidden");
    } else {
      document.getElementById("lockErr").textContent =
        "비밀번호가 맞지 않습니다. (기본 테스트 암호: 7777)";
    }
  };
  document.getElementById("unlockBtn").addEventListener("click", unlock);
  document.getElementById("passInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") unlock();
  });
}

function bindTabs() {
  const tLec = document.getElementById("tabLecture");
  const tQa = document.getElementById("tabQa");
  const pLec = document.getElementById("panelLecture");
  const pQa = document.getElementById("panelQa");

  tLec.addEventListener("click", () => {
    tLec.classList.add("active");
    tQa.classList.remove("active");
    pLec.classList.remove("hidden");
    pQa.classList.add("hidden");
  });

  tQa.addEventListener("click", () => {
    tQa.classList.add("active");
    tLec.classList.remove("active");
    pQa.classList.remove("hidden");
    pLec.classList.add("hidden");
  });
}

function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function speakText(text, audioPath) {
  stopSpeaking();
  if (audioPath) {
    const audio = new Audio(audioPath);
    currentAudio = audio;
    audio.play().catch(() => {
      fallbackTTS(text);
    });
  } else {
    fallbackTTS(text);
  }
}

function fallbackTTS(text) {
  if (!("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "ko-KR";
  utter.rate = 0.96;
  window.speechSynthesis.speak(utter);
}

function renderLectures() {
  const wrap = document.getElementById("lectureList");
  wrap.innerHTML = "";
  mentorData.lectures.forEach((lec, idx) => {
    const thumb = `./assets/lec_0${idx + 1}.jpg`;
    const card = document.createElement("div");
    card.className = "lecture-card";
    card.innerHTML = `
      <img class="lecture-thumb" src="${thumb}" alt="${lec.title}" loading="lazy" />
      <div class="lecture-body">
        <div>
          <div class="lecture-head">
            <div class="lecture-title">${lec.title}</div>
            <span class="lecture-dur">${lec.duration}</span>
          </div>
          <p class="lecture-script">${lec.script}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="play-btn" type="button">▶ 유박사 목소리로 듣기</button>
          <button class="stop-btn" type="button">⏹ 정지</button>
        </div>
      </div>
    `;
    card.querySelector(".play-btn").addEventListener("click", () => {
      speakText(lec.script, lec.audio);
    });
    card.querySelector(".stop-btn").addEventListener("click", stopSpeaking);
    wrap.appendChild(card);
  });
}

function renderQuickQuestions() {
  const wrap = document.getElementById("quickQs");
  wrap.innerHTML = "";
  mentorData.qa.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quick-q";
    btn.textContent = item.question;
    btn.addEventListener("click", () => handleQuestion(item.question));
    wrap.appendChild(btn);
  });
}

function handleQuestion(rawQuestion) {
  const q = (rawQuestion || "").trim();
  if (!q) return;

  let best = null;
  let bestScore = 0;

  mentorData.qa.forEach((item) => {
    let score = 0;
    item.keywords.forEach((kw) => {
      if (q.includes(kw)) score += 2;
    });
    if (item.question.includes(q) || q.includes(item.question)) score += 5;
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  });

  const answerCard = document.getElementById("answerCard");
  const answerQ = document.getElementById("answerQ");
  const answerA = document.getElementById("answerA");

  answerQ.textContent = `질문: "${q}"`;

  if (best) {
    answerA.textContent = best.answer;
    answerCard.classList.remove("hidden");
    speakText(best.answer, best.audio);
  } else {
    const fallback =
      "그 질문은 아직 아빠 지식 노트에 안 적혀 있어. 대신 텔레그램 봇(@yubaksa_agy_2026_bot)이나 PC Antigravity에서 안전무에게 그대로 물어보면 바로 확인해서 도와줄 거야.";
    answerA.textContent = fallback;
    answerCard.classList.remove("hidden");
    speakText(fallback, null);
  }
}

function bindVoiceQA() {
  const micBtn = document.getElementById("micBtn");
  const micStatus = document.getElementById("micStatus");
  const textInput = document.getElementById("textAskInput");
  const textBtn = document.getElementById("textAskBtn");

  textBtn.addEventListener("click", () => {
    handleQuestion(textInput.value);
    textInput.value = "";
  });
  textInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      handleQuestion(textInput.value);
      textInput.value = "";
    }
  });

  document.getElementById("answerStopBtn").addEventListener("click", stopSpeaking);

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    micStatus.textContent =
      "이 브라우저는 마이크 인식을 지원하지 않아 아래 입력창이나 질문 버튼을 눌러주세요.";
    micBtn.disabled = true;
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "ko-KR";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  micBtn.addEventListener("click", () => {
    stopSpeaking();
    try {
      recognition.start();
      micBtn.classList.add("listening");
      micStatus.textContent = "듣고 있습니다… 편하게 말씀해 주세요! 🎙️";
    } catch (_) {}
  });

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    micBtn.classList.remove("listening");
    micStatus.textContent = `인식된 질문: "${transcript}"`;
    handleQuestion(transcript);
  };

  recognition.onerror = () => {
    micBtn.classList.remove("listening");
    micStatus.textContent =
      "음성이 잘 안 들렸어요. 마이크 버튼을 다시 누르거나 아래에 입력해 주세요.";
  };

  recognition.onend = () => {
    micBtn.classList.remove("listening");
  };
}

init();
