const titleInput = document.querySelector("#titleInput");
const scenarioInput = document.querySelector("#scenarioInput");
const saveButton = document.querySelector("#saveButton");
const analyzeButton = document.querySelector("#analyzeButton");
const sampleButton = document.querySelector("#sampleButton");
const clearButton = document.querySelector("#clearButton");
const chatWindow = document.querySelector("#chatWindow");
const gradeSelect = document.querySelector("#gradeSelect");
const classSelect = document.querySelector("#classSelect");
const numberSelect = document.querySelector("#numberSelect");
const studentStatus = document.querySelector("#studentStatus");

const STORAGE_PREFIX = "namyoung-scenario";
const LAST_STUDENT_KEY = "namyoung-last-student";
const grades = [4, 5, 6];
const classes = [1, 2, 3];
const numbers = Array.from({ length: 30 }, (_, index) => index + 1);

let activeStudentKey = "";

const sampleScenario = `장면 1. 교실, 방과 후

지우: 내일 발표인데 아직도 너무 떨려.
민서: 괜찮아. 네가 준비한 내용은 정말 좋아.
지우: 그런데 친구들이 지루해하면 어떡하지?
민서: 처음에 네 경험담을 넣어 봐. 그러면 더 집중할 거야.

장면 2. 발표 당일 아침

지우는 발표 원고를 다시 읽어 본다. 손은 조금 떨리지만 표정은 전날보다 차분하다.

지우: 좋아, 완벽하진 않아도 끝까지 해 보자.
선생님: 준비됐으면 천천히 시작해도 좋아.

장면 3. 발표 후

친구들: 생각보다 재미있었어.
지우: 다행이다. 너무 긴장했는데 끝까지 들어줘서 고마워.`;

const riskyKeywords = [
  "죽여",
  "죽인다",
  "자살",
  "흉기",
  "폭탄",
  "마약",
  "학대",
  "성폭력",
  "살해",
  "잔인",
];

const emotionalKeywords = [
  "떨려",
  "걱정",
  "불안",
  "슬펐",
  "기뻤",
  "행복",
  "무서",
  "긴장",
  "후회",
];

function formatStudentLabel(grade, classNumber, studentNumber) {
  return `${grade}학년 ${classNumber}반 ${studentNumber}번`;
}

function getStudentSelection() {
  return {
    grade: gradeSelect.value,
    classNumber: classSelect.value,
    studentNumber: numberSelect.value,
  };
}

function getStorageKey(selection) {
  return `${STORAGE_PREFIX}:${selection.grade}-${selection.classNumber}-${selection.studentNumber}`;
}

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    return false;
  }
}

function setInputsEnabled(enabled) {
  saveButton.disabled = !enabled;
  analyzeButton.disabled = !enabled;
  sampleButton.disabled = !enabled;
  clearButton.disabled = !enabled;
}

function populateSelect(select, items, suffix = "") {
  if (select.options.length > 1) {
    return;
  }

  items.forEach((item) => {
    const option = document.createElement("option");
    option.value = String(item);
    option.textContent = suffix ? `${item}${suffix}` : String(item);
    select.appendChild(option);
  });
}

function loadStudentDraft() {
  const selection = getStudentSelection();

  if (!selection.grade || !selection.classNumber || !selection.studentNumber) {
    activeStudentKey = "";
    setInputsEnabled(true);
    studentStatus.textContent =
      "학생을 선택하면 저장된 시나리오를 이어서 쓸 수 있어요. 학생을 고른 뒤 저장하기를 눌러야 내용이 보관됩니다.";
    resetChat();
    return;
  }

  const key = getStorageKey(selection);
  activeStudentKey = key;
  writeStorage(LAST_STUDENT_KEY, JSON.stringify(selection));
  setInputsEnabled(true);

  const savedDraft = readStorage(key);
  const studentLabel = formatStudentLabel(
    selection.grade,
    selection.classNumber,
    selection.studentNumber
  );

  if (savedDraft) {
    let parsedDraft = {};

    try {
      parsedDraft = JSON.parse(savedDraft) || {};
    } catch (error) {
      parsedDraft = {};
    }

    titleInput.value = parsedDraft.title || "";
    scenarioInput.value = parsedDraft.content || "";
    studentStatus.textContent = `${studentLabel}의 저장된 시나리오를 불러왔어요. 마지막 저장: ${parsedDraft.updatedAt || "기록 없음"}`;
  } else {
    titleInput.value = "";
    scenarioInput.value = "";
    studentStatus.textContent = `${studentLabel}의 새 시나리오를 시작할 수 있어요. 작성한 뒤 저장하기를 누르면 이 기기에 보관됩니다.`;
  }

  resetChat();
  addMessage(
    "bot",
    "남영이",
    `${studentLabel}의 시나리오를 이어서 쓸 준비가 됐어요. 내용을 입력하거나 수정한 뒤 피드백을 받아 보세요.`
  );
}

function saveCurrentDraft() {
  if (!activeStudentKey) {
    studentStatus.textContent =
      "저장하려면 먼저 학년, 반, 번호를 선택해 주세요.";
    return;
  }

  const selection = getStudentSelection();
  const draft = {
    title: titleInput.value,
    content: scenarioInput.value,
    updatedAt: new Date().toLocaleString("ko-KR"),
    grade: selection.grade,
    classNumber: selection.classNumber,
    studentNumber: selection.studentNumber,
  };

  const saved = writeStorage(activeStudentKey, JSON.stringify(draft));

  if (saved) {
    studentStatus.textContent = `${formatStudentLabel(
      selection.grade,
      selection.classNumber,
      selection.studentNumber
    )}의 시나리오를 저장했습니다. 마지막 저장: ${draft.updatedAt}`;
    return;
  }

  studentStatus.textContent =
    "이 브라우저에서는 저장이 제한되어 저장하기가 완료되지 않았어요. 그래도 작성과 피드백은 계속할 수 있습니다.";
}

function scheduleAutoSave() {
  if (!activeStudentKey) {
    studentStatus.textContent =
      "학생을 선택한 뒤 저장하기를 누르면 시나리오가 보관됩니다.";
  }
}

function handleStudentChange() {
  loadStudentDraft();
}

function restoreLastStudentSelection() {
  const savedSelection = readStorage(LAST_STUDENT_KEY);

  if (!savedSelection) {
    return;
  }

  try {
    const parsedSelection = JSON.parse(savedSelection);

    if (parsedSelection.grade) {
      gradeSelect.value = String(parsedSelection.grade);
    }

    if (parsedSelection.classNumber) {
      classSelect.value = String(parsedSelection.classNumber);
    }

    if (parsedSelection.studentNumber) {
      numberSelect.value = String(parsedSelection.studentNumber);
    }
  } catch (error) {
    removeStorage(LAST_STUDENT_KEY);
  }
}

function addMessage(role, label, content, options = {}) {
  const article = document.createElement("article");
  article.className = `message ${role}`;

  const name = document.createElement("p");
  name.className = "message-label";
  name.textContent = label;

  const body = document.createElement("div");
  body.className = "message-body";

  if (options.scoreText) {
    const badge = document.createElement("div");
    badge.className = "score-badge";
    badge.textContent = options.scoreText;
    body.appendChild(badge);
  }

  const textNode = document.createElement("div");
  textNode.textContent = content;
  body.appendChild(textNode);

  article.append(name, body);
  chatWindow.appendChild(article);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function resetChat() {
  chatWindow.innerHTML = "";
  addMessage(
    "bot",
    "남영이",
    "학생을 선택한 뒤 시나리오를 읽고 강점, 문맥과 흐름, 대사 자연스러움, 인물과 감정, 수정 제안 순서로 도와드릴게요."
  );
}

function countDialogueLines(lines) {
  return lines.filter((line) => line.includes(":")).length;
}

function countSceneMarkers(lines) {
  return lines.filter((line) => /장면|scene|컷/i.test(line)).length;
}

function findHits(text, keywords) {
  return keywords.filter((keyword) => text.includes(keyword));
}

function createStrengthComment(metrics) {
  const strengths = [];

  if (metrics.sceneCount >= 2) {
    strengths.push("장면이 나뉘어 있어 이야기의 진행 방향을 따라가기가 비교적 쉽습니다.");
  }

  if (metrics.dialogueCount >= 3) {
    strengths.push("대사가 적절히 들어 있어 인물 관계와 분위기가 글 안에서 살아납니다.");
  }

  if (metrics.emotionalHits.length >= 2) {
    strengths.push("감정 단서가 보여 인물의 마음 변화가 독자에게 전달됩니다.");
  }

  if (metrics.wordCount >= 80) {
    strengths.push("초안 분량이 너무 짧지 않아 장면과 감정을 다듬어 볼 여지가 충분합니다.");
  }

  if (strengths.length === 0) {
    return "아이디어의 방향은 분명히 보입니다. 지금 초안은 핵심 상황이 잡혀 있어서, 장면과 감정만 조금 더 보강하면 훨씬 선명해질 수 있어요.";
  }

  if (metrics.wordCount < 25) {
    strengths.unshift("짧은 분량 안에서도 전달하려는 상황과 분위기는 보입니다.");
  }

  return strengths.join(" ");
}

function createFlowComment(metrics) {
  const comments = [];

  if (metrics.wordCount < 25) {
    comments.push("분량이 짧아 앞뒤 맥락을 충분히 판단하기는 제한적이지만, 지금 단계에서는 사건이 어떻게 시작되고 어떻게 바뀌는지 한 장면만 더 보이면 흐름이 더 또렷해질 것 같아요.");
  }

  if (metrics.sceneCount === 0) {
    comments.push("시간이나 장소가 바뀌는 지점이 표시되지 않아 읽는 사람이 장면 전환을 놓치기 쉽습니다. 장면 번호나 장소 표시를 넣으면 문맥이 훨씬 자연스러워집니다.");
  } else if (metrics.sceneCount === 1) {
    comments.push("한 장면의 상황은 보이지만, 앞뒤 변화가 조금 더 드러나면 이야기 흐름이 더 설득력 있어집니다.");
  } else {
    comments.push("장면 전환의 기본 틀은 갖춰져 있습니다. 다만 각 장면이 왜 이어지는지 한 줄씩 더 드러내면 문맥 연결이 더 매끄러워집니다.");
  }

  if (metrics.averageSentenceLength > 38) {
    comments.push("설명 문장이 길게 이어지는 부분은 호흡을 끊어 주면 정보가 더 또렷하게 들어옵니다.");
  }

  return comments.join(" ");
}

function createDialogueComment(metrics) {
  const comments = [];

  if (metrics.dialogueCount === 0) {
    comments.push("대사가 거의 없어 인물의 목소리가 잘 들리지 않습니다. 핵심 장면에 짧은 대사를 넣으면 훨씬 생생해질 수 있어요.");
  } else if (metrics.dialogueCount < 3) {
    comments.push("대사가 아주 적지는 않지만, 인물마다 말투가 어떻게 다른지 보여 주기에는 조금 부족합니다.");
  } else {
    comments.push("대사를 통해 상황을 전달하려는 시도가 보입니다. 인물마다 어휘나 반응 방식에 차이를 더 주면 실제 대화처럼 들릴 가능성이 큽니다.");
  }

  if (metrics.averageSentenceLength > 38) {
    comments.push("설명하듯 길게 말하는 대사는 둘로 나누거나, 일부는 행동 묘사로 돌리면 더 자연스럽습니다.");
  }

  return comments.join(" ");
}

function createCharacterEmotionComment(metrics) {
  const comments = [];

  if (metrics.emotionalHits.length === 0) {
    comments.push("감정이 직접 드러나는 표현이 적어서 인물의 마음을 추측해야 하는 부분이 있습니다. 표정, 몸짓, 망설임 같은 행동을 더해 주면 감정선이 살아납니다.");
  } else if (metrics.emotionalHits.length < 2) {
    comments.push("감정의 단서는 보이지만 변화 폭이 크게 드러나지는 않습니다. 시작과 끝에서 인물이 어떻게 달라졌는지 한 번 더 보여 주면 좋겠습니다.");
  } else {
    comments.push("감정 변화의 흐름은 어느 정도 읽힙니다. 다만 감정을 말로만 설명하기보다 행동이나 반응으로 한두 군데 보여 주면 더 설득력 있어집니다.");
  }

  if (metrics.riskyHits.length > 0) {
    comments.push(`강한 표현인 ${metrics.riskyHits.join(", ")} 같은 요소는 학교 과제용이라면 표현 강도를 조금 낮추고, 왜 필요한 장면인지 맥락을 더 분명히 해 주는 편이 좋습니다.`);
  }

  return comments.join(" ");
}

function createRevisionSuggestions(metrics) {
  const suggestions = [];

  if (metrics.wordCount < 80) {
    suggestions.push("처음, 중간, 끝의 변화가 보이도록 장면을 1개만 더 추가해 보세요.");
  }

  if (metrics.dialogueCount < 3) {
    suggestions.push("주인공과 다른 인물 사이의 대사를 2~3줄 더 넣어, 관계가 어떻게 느껴지는지 말투로 보여 주세요.");
  }

  if (metrics.sceneCount < 2) {
    suggestions.push("시간이나 장소가 바뀌는 지점을 '장면 1', '장면 2'처럼 나눠 문맥 연결을 분명하게 해 보세요.");
  }

  if (metrics.riskyHits.length > 0) {
    suggestions.push("강한 표현은 조금 낮추고, 갈등을 행동이나 선택의 문제로 보여 주면 더 설득력 있게 다듬을 수 있어요.");
  }

  if (metrics.emotionalHits.length < 2) {
    suggestions.push("인물의 감정을 직접 설명하는 대신 손짓, 표정, 망설임 같은 행동으로 한두 군데 보여 주세요.");
  }

  if (suggestions.length === 0) {
    suggestions.push("마지막 장면에서 인물이 무엇을 느끼거나 배우는지 한 문장 더 보이면 초안의 여운이 더 살아납니다.");
  }

  return suggestions.map((item, index) => `${index + 1}. ${item}`).join("\n");
}

function calculateScore(metrics) {
  let score = 72;

  score += Math.min(metrics.sceneCount * 6, 12);
  score += Math.min(metrics.dialogueCount * 2, 10);
  score += metrics.wordCount >= 80 ? 5 : 0;
  score -= metrics.riskyHits.length * 12;
  score -= metrics.wordCount < 25 ? 14 : 0;
  score -= metrics.sceneCount === 0 ? 8 : 0;

  return Math.max(35, Math.min(98, score));
}

function analyzeScenario(title, text) {
  const cleanText = text.trim();
  const lines = cleanText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const sentences = cleanText
    .split(/[.!?\n]/)
    .map((item) => item.trim())
    .filter(Boolean);

  const metrics = {
    wordCount: cleanText.split(/\s+/).filter(Boolean).length,
    lineCount: lines.length,
    dialogueCount: countDialogueLines(lines),
    sceneCount: countSceneMarkers(lines),
    riskyHits: findHits(cleanText, riskyKeywords),
    emotionalHits: findHits(cleanText, emotionalKeywords),
    averageSentenceLength:
      sentences.length === 0
        ? 0
        : Math.round(
            sentences.reduce((sum, sentence) => sum + sentence.length, 0) /
              sentences.length
          ),
  };

  return {
    score: calculateScore(metrics),
    title: title.trim() || "제목 없는 시나리오",
    strengths: createStrengthComment(metrics),
    flow: createFlowComment(metrics),
    dialogue: createDialogueComment(metrics),
    characterEmotion: createCharacterEmotionComment(metrics),
    revisions: createRevisionSuggestions(metrics),
  };
}

function renderAnalysis(title, text) {
  resetChat();
  const selection = getStudentSelection();
  const studentLabel = formatStudentLabel(
    selection.grade,
    selection.classNumber,
    selection.studentNumber
  );
  addMessage("user", studentLabel, `${title ? `${title}\n\n` : ""}${text}`);

  const result = analyzeScenario(title, text);
  const feedback = [
    `[${result.title}] 피드백`,
    `강점\n${result.strengths}`,
    `문맥과 흐름\n${result.flow}`,
    `대사 자연스러움\n${result.dialogue}`,
    `인물과 감정\n${result.characterEmotion}`,
    `수정 제안\n${result.revisions}`,
  ].join("\n\n");

  window.setTimeout(() => {
    addMessage("bot", "남영이", feedback, {
      scoreText: `현재 초안 완성도 ${result.score}점`,
    });
  }, 180);
}

analyzeButton.addEventListener("click", () => {
  const selection = getStudentSelection();
  const title = titleInput.value;
  const scenario = scenarioInput.value.trim();

  if (!scenario) {
    resetChat();
    addMessage(
      "bot",
      "남영이",
      "분석할 시나리오가 아직 비어 있어요. 학생이 쓴 내용을 먼저 붙여넣어 주세요."
    );
    return;
  }

  if (!selection.grade || !selection.classNumber || !selection.studentNumber) {
    resetChat();
    addMessage(
      "bot",
      "남영이",
      "피드백을 받으려면 먼저 학년, 반, 번호를 선택해 주세요. 그래야 학생별로 시나리오가 따로 저장됩니다."
    );
    return;
  }

  renderAnalysis(title, scenario);
});

sampleButton.addEventListener("click", () => {
  titleInput.value = "발표를 앞둔 날";
  scenarioInput.value = sampleScenario;
  if (activeStudentKey) {
    studentStatus.textContent =
      "샘플 내용을 넣었어요. 마음에 들면 저장하기를 눌러 보관할 수 있습니다.";
  } else {
    studentStatus.textContent =
      "샘플 내용을 넣었어요. 학생을 선택한 뒤 저장하기를 누르면 보관됩니다.";
  }
  renderAnalysis(titleInput.value, scenarioInput.value);
});

clearButton.addEventListener("click", () => {
  titleInput.value = "";
  scenarioInput.value = "";
  if (activeStudentKey) {
    removeStorage(activeStudentKey);
    const selection = getStudentSelection();
    studentStatus.textContent = `${formatStudentLabel(
      selection.grade,
      selection.classNumber,
      selection.studentNumber
    )}의 저장된 시나리오를 지웠어요. 새로 작성할 수 있습니다.`;
  } else {
    studentStatus.textContent =
      "입력한 내용을 비웠어요. 학생을 선택하면 그 학생의 시나리오를 저장해서 이어서 쓸 수 있어요.";
  }
  resetChat();
});

saveButton.addEventListener("click", () => {
  saveCurrentDraft();
});
titleInput.addEventListener("input", scheduleAutoSave);
scenarioInput.addEventListener("input", scheduleAutoSave);
gradeSelect.addEventListener("change", handleStudentChange);
classSelect.addEventListener("change", handleStudentChange);
numberSelect.addEventListener("change", handleStudentChange);

populateSelect(gradeSelect, grades, "학년");
populateSelect(classSelect, classes, "반");
populateSelect(numberSelect, numbers, "번");
setInputsEnabled(true);
restoreLastStudentSelection();
loadStudentDraft();
