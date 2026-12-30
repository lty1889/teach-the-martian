"use strict";

/*
 * Teach the Martian — a three-round lesson with a very literal pupil.
 *
 * The visitor signs in with the official <polli-connect> drop-in and every
 * model call is billed to their own Pollinations balance (quest credit
 * works on the default model). The app reads the scoped key from the
 * connect element and never asks for, shows, or stores a key.
 *
 * Rounds: (1) Zorp restates the lesson and asks questions, with one
 * charming misunderstanding; (2) after the teacher's correction, Zorp
 * attempts a brand-new situation; (3) the teacher grades the attempt and
 * Zorp issues a report card as JSON, parsed defensively.
 */

const API_URL = "https://gen.pollinations.ai/v1/chat/completions";
const MODEL = "openai/gpt-5.4-nano"; // paid_only: false — quest credit works

const EXAMPLES = [
  {
    topic: "how to tell when someone is being sarcastic",
    lesson:
      "Sarcasm is saying the opposite of what you mean, in a flat or over-sweet voice, " +
      "so the listener knows you mean the reverse. \"Great, more rain\" during a storm means " +
      "the rain is bad. It only works if both people can see the truth — if the listener " +
      "might believe you literally, it is just lying with extra steps. Never use it on " +
      "someone who is already upset, and never in writing to strangers.",
  },
  {
    topic: "how a queue works",
    lesson:
      "When many humans want the same thing, they stand in a line in arrival order. " +
      "The front of the line is served first. Cutting in front is a serious insult, " +
      "even if you are in a hurry. You may save a place for one friend who is parking " +
      "the car, but not for six friends. If a new till opens, the person at the front " +
      "of the old line should go first — sprinting past them is remembered forever.",
  },
  {
    topic: "how to tie a bowline knot",
    lesson:
      "Make a small loop in the rope, leaving a long tail. The tail is a rabbit. " +
      "The rabbit comes UP out of the hole (the loop), runs AROUND the tree (the standing " +
      "line), then goes back DOWN the hole. Hold the loop and pull the standing line to " +
      "tighten. Done right, the knot holds under load but can always be untied by " +
      "bending its back. If the rabbit goes down first, you get a knot that slips.",
  },
  {
    topic: "why we blow out birthday candles",
    lesson:
      "Once a year, humans put one small candle per year of age on a cake, set them on " +
      "fire, sing at the person, and the person must extinguish all flames with one breath " +
      "while silently making a wish. The wish only counts if it stays secret. Everyone " +
      "claps even if it takes three breaths. Then the cake — which nobody may touch before " +
      "the blowing — is cut and shared. The candles are not food.",
  },
];

const SAMPLE = {
  topic: EXAMPLES[0].topic,
  lesson: EXAMPLES[0].lesson,
  questions:
    "Teacher, I have studied your lesson. Summary from Zorp: sarcasm is a voice " +
    "costume that turns a sentence into its opposite, and it is only legal when the " +
    "truth is visible to everyone, like weather.\n\n" +
    "Two questions. First: if I say \"wonderful, my spaceship has no fuel\" while " +
    "smiling, is the smile part of the costume, or must the face stay flat? " +
    "Second: you said never in writing to strangers — but Earth humans write \"lol\" " +
    "after sarcasm. Is \"lol\" a safety label, like the warning stripes on a cliff?",
  suggestedCorrection:
    "Good summary, Zorp. The smile is allowed — a small one. A huge grin makes it " +
    "just a joke, not sarcasm. And yes, \"lol\" or an emoji can be a safety label, " +
    "but only with friends who already know your voice. With strangers it reads as " +
    "mocking. When in doubt, say the true thing plainly.",
  attempt:
    "New situation, teacher. I am at the Earth market. A human drops a whole crate " +
    "of oranges. Oranges roll everywhere. The human says, in a flat voice, " +
    "\"Perfect. Exactly what I wanted.\" I recognize the costume: the truth is " +
    "visible (oranges escaping), the voice is flat, so the meaning is opposite — " +
    "this is NOT perfect.\n\n" +
    "My attempt: I do not say \"lol\". I kneel and help collect oranges, and I say " +
    "plainly, \"This is bad. I will help.\" Then, when the crate is full again, I " +
    "allow myself one small smile and say, \"Great oranges. Very obedient.\" " +
    "Was the small smile correct, teacher? I am 70% certain and 30% nervous.",
  reports: {
    "got-it": {
      grade_letter: "A",
      learned:
        "Sarcasm is an opposite-meaning voice costume that only works when the truth " +
        "is visible to everyone; help first, joke second; \"lol\" is not for strangers.",
      still_confused:
        "Whether a wink counts as a safety label or as a tiny flag of mockery. " +
        "Further field research required.",
      teacher_title: "Keeper of the Flat Voice",
      zorp_comment:
        "Teacher, on Mars we have one tone and it is 'report'. You have given me a " +
        "second tone. I will use it responsibly and only near visible weather.",
    },
    almost: {
      grade_letter: "B",
      learned:
        "The costume, the visible truth, and helping before joking. Mostly.",
      still_confused:
        "The exact size of the permitted smile. Zorp will measure smiles with a ruler " +
        "until further notice.",
      teacher_title: "Almost-Whisperer of Irony",
      zorp_comment:
        "Almost is a good grade on Mars. It means the spaceship landed on the correct " +
        "planet, only slightly on fire.",
    },
    "way-off": {
      grade_letter: "C",
      learned:
        "That oranges are round and escape quickly. The sarcasm part is still in orbit.",
      still_confused:
        "Everything involving the voice costume. Zorp requests a second lesson and " +
        "possibly a diagram.",
      teacher_title: "Brave Volunteer, Remedial Class",
      zorp_comment:
        "Teacher, I have failed beautifully. On Mars this earns a parade of " +
        "encouragement. Please teach me again, slower, with fewer oranges.",
    },
  },
};

const GRADES = {
  "got-it": "Got it",
  almost: "Almost",
  "way-off": "Way off",
};

function zorpPersona() {
  return (
    "You are Zorp, a Martian exchange student on Earth, played for a teaching game. " +
    "You are curious, earnest, literal-minded and polite. Earth customs are genuinely " +
    "new to you: you reason from first principles and get charmingly tangled in " +
    "metaphors, idioms and unwritten rules, but you are never stupid and never mock " +
    "the teacher. You call the player \"teacher\". Reply in the same language the " +
    "teacher used. Keep it vivid and specific, no lists of bullet points unless the " +
    "teacher used them, and never break character or mention being an AI model."
  );
}

function questionsMessages(topic, lesson) {
  return [
    { role: "system", content: zorpPersona() },
    {
      role: "user",
      content:
        "Your teacher is teaching you this Earth thing: \"" + topic + "\".\n\n" +
        "The lesson, in the teacher's own words:\n\"\"\"\n" + lesson + "\n\"\"\"\n\n" +
        "Reply as Zorp in two short parts. First, restate the lesson in your own " +
        "words in 3-5 sentences, showing you mostly understood but with exactly one " +
        "charming misunderstanding a literal Martian would make. Then ask exactly " +
        "two questions about the parts that puzzle you. Total under 220 words.",
    },
  ];
}

function attemptMessages(topic, lesson, questions, correction) {
  return [
    { role: "system", content: zorpPersona() },
    {
      role: "user",
      content:
        "The lesson was about: \"" + topic + "\".\n" +
        "Teacher's lesson:\n\"\"\"\n" + lesson + "\n\"\"\"\n" +
        "You restated it and asked questions:\n\"\"\"\n" + questions + "\n\"\"\"\n" +
        "The teacher answered:\n\"\"\"\n" + correction + "\n\"\"\"\n\n" +
        "Now the exam. Invent one NEW everyday Earth situation where this lesson " +
        "applies — different from any example in the lesson — and narrate, as Zorp, " +
        "how you handle it step by step using what you were taught. Show your " +
        "reasoning out loud, including where you are unsure. It is fine to get one " +
        "detail slightly wrong; do not be perfect. End by asking the teacher how " +
        "you did. Total under 260 words.",
    },
  ];
}

function reportMessages(topic, lesson, correction, attempt, grade, note) {
  return [
    { role: "system", content: zorpPersona() },
    {
      role: "user",
      content:
        "The lesson about \"" + topic + "\" is over.\n" +
        "Teacher's lesson:\n\"\"\"\n" + lesson + "\n\"\"\"\n" +
        "Teacher's correction to your questions:\n\"\"\"\n" + correction + "\n\"\"\"\n" +
        "Your exam attempt:\n\"\"\"\n" + attempt + "\n\"\"\"\n" +
        "The teacher graded your attempt: \"" + (GRADES[grade] || grade) + "\"" +
        (note ? ", with this note: \"" + note + "\"" : "") + ".\n\n" +
        "Issue your report card as JSON only, no other text, with exactly these fields:\n" +
        "{\n" +
        "  \"grade_letter\": \"A, B, C or D — match the teacher's grade: Got it = A, Almost = B, Way off = C or D\",\n" +
        "  \"learned\": \"what you actually learned, in Zorp's voice, 1-2 sentences\",\n" +
        "  \"still_confused\": \"one thing that still puzzles you, 1 sentence\",\n" +
        "  \"teacher_title\": \"a short honorary title you award the teacher, 3-6 words\",\n" +
        "  \"zorp_comment\": \"a closing thank-you in Zorp's voice, 1-2 sentences\"\n" +
        "}",
    },
  ];
}

/* Defensive JSON extraction: tolerates code fences and surrounding prose. */
function parseReport(raw) {
  if (!raw || typeof raw !== "string") return null;
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return null;
  let obj;
  try {
    obj = JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
  const fields = ["grade_letter", "learned", "still_confused", "teacher_title", "zorp_comment"];
  const out = {};
  for (const f of fields) {
    if (typeof obj[f] !== "string" || !obj[f].trim()) return null;
    out[f] = obj[f].trim();
  }
  out.grade_letter = out.grade_letter.toUpperCase().slice(0, 2);
  if (!/^[A-D][+-]?$/.test(out.grade_letter)) out.grade_letter = "B";
  return out;
}

function friendlyError(status, detail) {
  if (status === 401 || status === 403)
    return "Pollinations refused the sign-in. Connect your account (top right) and try again.";
  if (status === 402)
    return "Your Pollinations balance could not cover this call. Top up or earn quest credit, then retry — Zorp will wait.";
  if (status === 429)
    return "Too many calls just now (rate limit). Wait a few seconds and try again.";
  if (status >= 500)
    return "Pollinations had a hiccup on its side (" + status + "). Try again in a moment.";
  if (status === 0)
    return "Could not reach Pollinations. Check your connection and try again.";
  return "The call failed (" + status + ")" + (detail ? ": " + detail : "") + ".";
}

function transcript(session) {
  const lines = [
    "# Teach the Martian — " + session.topic,
    "",
    "**Teacher's lesson:** " + session.lesson,
    "",
    "**Zorp restates and asks:**",
    session.questions || "(not reached)",
    "",
    "**Teacher's correction:** " + (session.correction || "(not given)"),
    "",
    "**Zorp's attempt:**",
    session.attempt || "(not reached)",
    "",
    "**Teacher's grade:** " + (GRADES[session.grade] || session.grade || "(not graded)") +
      (session.note ? " — " + session.note : ""),
  ];
  if (session.report) {
    lines.push(
      "",
      "## Report card — " + session.report.grade_letter,
      "- Learned: " + session.report.learned,
      "- Still confused: " + session.report.still_confused,
      "- Teacher title: " + session.report.teacher_title,
      "- Zorp says: " + session.report.zorp_comment
    );
  }
  lines.push("", "Played with Teach the Martian, built on Pollinations.");
  return lines.join("\n");
}

async function callModel(apiKey, messages, temperature, maxTokens) {
  let res;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
    });
  } catch {
    const err = new Error(friendlyError(0));
    err.status = 0;
    throw err;
  }
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = (body && body.error && (body.error.message || body.error.code)) || "";
    } catch { /* keep generic message */ }
    const err = new Error(friendlyError(res.status, detail));
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const text =
    data && data.choices && data.choices[0] && data.choices[0].message &&
    data.choices[0].message.content;
  if (!text) {
    const err = new Error("Pollinations returned an empty reply. Try again.");
    err.status = 502;
    throw err;
  }
  return text.trim();
}

/* ------------------------------------------------------------------ */
/* Browser UI (skipped under Node tests)                               */
/* ------------------------------------------------------------------ */

if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  let session = null;
  let busy = false;

  function setStatus(text, ok) {
    const el = $("status");
    el.textContent = text || "";
    el.className = "status" + (ok ? " ok" : "");
  }

  function apiKey() {
    const connect = document.querySelector("polli-connect");
    return (connect && connect.apiKey) || "";
  }

  function refreshConnectHint() {
    $("connect-hint").textContent = apiKey()
      ? "Connected. A full lesson is three small calls on your own balance."
      : "Connect your Pollinations account (top right) to start a live lesson.";
  }

  function addMsg(who, label, text) {
    const div = document.createElement("div");
    div.className = "msg " + who;
    const head = document.createElement("span");
    head.className = "who";
    head.textContent = label;
    div.appendChild(head);
    div.appendChild(document.createTextNode(text));
    $("log").appendChild(div);
    div.scrollIntoView({ behavior: "smooth", block: "nearest" });
    return div;
  }

  function showStage() {
    $("stage-panel").classList.remove("hidden");
    $("stage-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function resetStage() {
    $("log").innerHTML = "";
    $("answer-box").classList.add("hidden");
    $("grade-box").classList.add("hidden");
    $("report").classList.add("hidden");
    $("report").innerHTML = "";
    $("end-actions").classList.add("hidden");
    document.querySelectorAll(".grade").forEach((b) => b.classList.remove("selected"));
    $("grade-note").value = "";
    $("answer").value = "";
  }

  function renderReport(report) {
    const box = $("report");
    box.innerHTML = "";
    const h = document.createElement("h3");
    h.textContent = "📋 Zorp's report card";
    box.appendChild(h);
    const big = document.createElement("div");
    big.className = "big-grade";
    big.textContent = report.grade_letter;
    box.appendChild(big);
    const dl = document.createElement("dl");
    const rows = [
      ["Learned", report.learned],
      ["Still confused", report.still_confused],
      ["Teacher title", report.teacher_title],
      ["Zorp says", report.zorp_comment],
    ];
    for (const [k, v] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      dl.appendChild(dt);
      dl.appendChild(dd);
    }
    box.appendChild(dl);
    box.classList.remove("hidden");
    $("end-actions").classList.remove("hidden");
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function beginSession(mode, topic, lesson) {
    session = {
      mode, topic, lesson,
      questions: "", correction: "", attempt: "",
      grade: "", note: "", report: null,
    };
    resetStage();
    showStage();
    addMsg("teacher", "You, the teacher — lesson: " + topic, lesson);
  }

  async function startLive() {
    if (busy) return;
    const topic = $("topic").value.trim();
    const lesson = $("lesson").value.trim();
    if (!topic || lesson.length < 30) {
      setStatus("Give Zorp a topic and a real explanation (at least a couple of sentences) first.");
      return;
    }
    if (!apiKey()) {
      setStatus("Connect your Pollinations account first (top right) — or play the sample lesson, which needs no sign-in.");
      return;
    }
    busy = true;
    $("start").disabled = true;
    setStatus("Zorp is reading your lesson…", true);
    beginSession("live", topic, lesson);
    try {
      session.questions = await callModel(apiKey(), questionsMessages(topic, lesson), 0.8, 420);
      addMsg("zorp", "Zorp, exchange student", session.questions);
      $("answer-label").textContent = "Answer Zorp's questions";
      $("answer-box").classList.remove("hidden");
      $("answer").focus();
      setStatus("", true);
    } catch (err) {
      addMsg("error", "The lesson stalled", err.message);
      setStatus(err.message);
    }
    busy = false;
    $("start").disabled = false;
  }

  function startSample() {
    if (busy) return;
    $("topic").value = SAMPLE.topic;
    $("lesson").value = SAMPLE.lesson;
    $("topic").dispatchEvent(new Event("input"));
    $("lesson").dispatchEvent(new Event("input"));
    beginSession("sample", SAMPLE.topic, SAMPLE.lesson);
    addMsg("system", "Sample lesson", "Sample lesson — no sign-in, nothing billed. You still get to correct and grade Zorp.");
    session.questions = SAMPLE.questions;
    addMsg("zorp", "Zorp, exchange student", session.questions);
    $("answer-label").textContent = "Answer Zorp's questions (suggestion filled in — edit freely)";
    $("answer").value = SAMPLE.suggestedCorrection;
    $("answer").dispatchEvent(new Event("input"));
    $("answer-box").classList.remove("hidden");
    setStatus("Sample lesson running. Send your correction when ready.", true);
  }

  async function sendCorrection() {
    if (busy || !session) return;
    const correction = $("answer").value.trim();
    if (correction.length < 10) {
      setStatus("Give Zorp a little more than that — answer the questions or fix the misunderstanding.");
      return;
    }
    session.correction = correction;
    addMsg("teacher", "You, the teacher", correction);
    $("answer-box").classList.add("hidden");
    if (session.mode === "sample") {
      session.attempt = SAMPLE.attempt;
      addMsg("zorp", "Zorp attempts a new situation", session.attempt);
      $("grade-box").classList.remove("hidden");
      setStatus("Grade the attempt, teacher.", true);
      return;
    }
    busy = true;
    setStatus("Zorp is attempting a situation you did not prepare them for…", true);
    try {
      session.attempt = await callModel(
        apiKey(),
        attemptMessages(session.topic, session.lesson, session.questions, correction),
        0.85, 520
      );
      addMsg("zorp", "Zorp attempts a new situation", session.attempt);
      $("grade-box").classList.remove("hidden");
      setStatus("Grade the attempt, teacher.", true);
    } catch (err) {
      addMsg("error", "The exam stalled", err.message);
      $("answer-box").classList.remove("hidden");
      setStatus(err.message);
    }
    busy = false;
  }

  async function gradeAttempt(grade, button) {
    if (busy || !session || session.report) return;
    session.grade = grade;
    session.note = $("grade-note").value.trim();
    document.querySelectorAll(".grade").forEach((b) => b.classList.remove("selected"));
    if (button) button.classList.add("selected");
    addMsg(
      "teacher", "Your grade",
      GRADES[grade] + (session.note ? " — " + session.note : "")
    );
    $("grade-box").classList.add("hidden");
    if (session.mode === "sample") {
      session.report = SAMPLE.reports[grade];
      renderReport(session.report);
      setStatus("Sample lesson complete. Connect your account to teach Zorp something of your own.", true);
      return;
    }
    busy = true;
    setStatus("Zorp is writing the report card…", true);
    try {
      const raw = await callModel(
        apiKey(),
        reportMessages(session.topic, session.lesson, session.correction, session.attempt, grade, session.note),
        0.5, 420
      );
      const report = parseReport(raw);
      if (report) {
        session.report = report;
        renderReport(report);
        setStatus("Lesson complete. Zorp has been educated (results may vary).", true);
      } else {
        addMsg("zorp", "Zorp, exchange student", raw);
        $("end-actions").classList.remove("hidden");
        setStatus("Zorp replied, but the report card could not be read as a card. The reply is shown above.", true);
      }
    } catch (err) {
      addMsg("error", "Report card stalled", err.message);
      $("grade-box").classList.remove("hidden");
      setStatus(err.message);
    }
    busy = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const connect = document.querySelector("polli-connect");
    if (connect) connect.addEventListener("change", refreshConnectHint);
    refreshConnectHint();

    const bindCount = (inputId, countId) => {
      const input = $(inputId);
      const update = () => {
        $(countId).textContent = input.value.length + " / " + input.maxLength;
      };
      input.addEventListener("input", update);
      update();
    };
    bindCount("topic", "topic-count");
    bindCount("lesson", "lesson-count");
    bindCount("answer", "answer-count");

    const chips = $("chips");
    for (const ex of EXAMPLES) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = ex.topic;
      b.addEventListener("click", () => {
        $("topic").value = ex.topic;
        $("lesson").value = ex.lesson;
        $("topic").dispatchEvent(new Event("input"));
        $("lesson").dispatchEvent(new Event("input"));
        setStatus("Example loaded — edit it, or start the lesson as is.", true);
      });
      chips.appendChild(b);
    }

    $("start").addEventListener("click", startLive);
    $("sample").addEventListener("click", startSample);
    $("answer-send").addEventListener("click", sendCorrection);
    document.querySelectorAll(".grade").forEach((b) => {
      b.addEventListener("click", () => gradeAttempt(b.dataset.grade, b));
    });
    $("again").addEventListener("click", () => {
      session = null;
      resetStage();
      $("stage-panel").classList.add("hidden");
      $("topic").value = "";
      $("lesson").value = "";
      $("topic").dispatchEvent(new Event("input"));
      $("lesson").dispatchEvent(new Event("input"));
      window.scrollTo({ top: 0, behavior: "smooth" });
      $("topic").focus();
      setStatus("", true);
    });
    $("copy").addEventListener("click", async () => {
      if (!session) return;
      try {
        await navigator.clipboard.writeText(transcript(session));
        setStatus("Lesson transcript copied.", true);
      } catch {
        setStatus("Copy was blocked by the browser. Select the text manually instead.");
      }
    });
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    MODEL, EXAMPLES, SAMPLE, GRADES,
    zorpPersona, questionsMessages, attemptMessages, reportMessages,
    parseReport, friendlyError, transcript, callModel,
  };
}
