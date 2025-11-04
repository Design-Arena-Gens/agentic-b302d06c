const appState = {
  inputs: {
    energy: 'steady',
    urgency: 'calm',
    clarity: 'crisp',
    objective: '',
    bodyDouble: false,
    novelty: false,
    soundscape: false
  },
  cycleBlueprint: null,
  activeCycle: null,
  stageIndex: 0,
  remainingSeconds: 0,
  timerId: null,
  running: false,
  pendingReflection: null,
  selectedExperience: null,
  history: [],
  currentLog: null,
  narratorOn: false
};

const selectors = {
  hypothesisText: document.getElementById('hypothesisText'),
  hypothesisFacts: document.getElementById('hypothesisFacts'),
  microSuggestions: document.getElementById('microSuggestions'),
  stageLabel: document.getElementById('stageLabel'),
  timeDisplay: document.getElementById('timeDisplay'),
  timeSubtext: document.getElementById('timeSubtext'),
  stageTimeline: document.getElementById('stageTimeline'),
  startButton: document.getElementById('startTimer'),
  pauseButton: document.getElementById('pauseTimer'),
  skipButton: document.getElementById('skipStage'),
  draftButton: document.getElementById('draftRhythm'),
  form: document.getElementById('intentForm'),
  narratorToggle: document.getElementById('toggleNarrator'),
  narratorAudio: document.getElementById('narratorAudio'),
  reflectionPrompt: document.getElementById('reflectionPrompt'),
  experienceButtons: document.getElementById('experienceButtons'),
  reflectionNotes: document.getElementById('reflectionNotes'),
  saveReflection: document.getElementById('saveReflection'),
  history: document.getElementById('history'),
  historyEmpty: null
};

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${minutes}:${secs}`;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function collectInputs() {
  const objective = selectors.form.querySelector('#objective').value.trim();
  const clarity = selectors.form.querySelector('#clarity').value;
  const bodyDouble = selectors.form.querySelector('input[name="bodyDouble"]').checked;
  const novelty = selectors.form.querySelector('input[name="novelty"]').checked;
  const soundscape = selectors.form.querySelector('input[name="soundscape"]').checked;

  appState.inputs = {
    ...appState.inputs,
    objective,
    clarity,
    bodyDouble,
    novelty,
    soundscape
  };
  return appState.inputs;
}

function reasonWithAbduction(inputs, history) {
  const base = {
    focus: 22,
    micro: 2,
    diverge: 5,
    reflect: 3
  };

  const insights = [];
  const tips = [];
  const narratives = {};

  if (inputs.energy === 'low') {
    base.focus -= 5;
    base.micro += 3;
    base.diverge += 2;
    insights.push('Energy dip detected → compress focus pulse and extend decompression.');
    tips.push('Stack body awareness: stretch wrists, roll shoulders, breathe into back ribs.');
    narratives.focus = 'Low battery – treat this as a compact scouting run. Protect momentum, not output.';
  }

  if (inputs.energy === 'steady') {
    insights.push('Steady baseline → keep a balanced loop with gentle decompression.');
    tips.push('Preview next tangible win aloud to anchor transition back into flow.');
    narratives.focus = 'You are in cruise. The plan reinforces rhythm and clarity.';
  }

  if (inputs.energy === 'charged') {
    base.focus += 4;
    base.micro -= 1;
    base.diverge -= 1;
    insights.push('High charge → ride the wave with extended focus and quicker resets.');
    tips.push('Channel surplus energy into a bold micro-goal for the focus burst.');
    narratives.focus = 'Translate the charge into deep focus. Keep micro reset playful, not idle.';
  }

  if (inputs.urgency === 'calm') {
    base.focus -= 2;
    base.diverge += 1;
    insights.push('Calm urgency → invite divergent pause to keep curiosity online.');
    tips.push('During the divergent pause, mind-scribble tangential ideas to avoid hyperfocus lock.');
    narratives.diverge = 'Calm runway. Allow a divergent pause to spark fresh associations.';
  }

  if (inputs.urgency === 'engaged') {
    base.micro += 1;
    insights.push('Activated urgency → layer in a micro reset to prevent mind buzzing.');
    tips.push('Use micro reset for quick body scan and re-commit to objective aloud.');
    narratives.micro = 'Quickly re-regulate before diving back to keep performance steady.';
  }

  if (inputs.urgency === 'sprint') {
    base.focus += 3;
    base.micro -= 1;
    base.reflect -= 1;
    insights.push('Sprint mode → bias toward longer focus and brief reflection to ship momentum.');
    tips.push('Place the impending finish line somewhere visible to maintain urgency.');
    narratives.focus = 'Sprint tone engaged. Lock onto immediate output and let everything else wait.';
  }

  if (inputs.clarity === 'foggy') {
    base.focus -= 2;
    base.diverge += 2;
    insights.push('Clarity fog → expand divergent pause for sensemaking, compress focus to prevent flailing.');
    tips.push('During divergent pause, map 3 bullet hypotheses that could advance clarity.');
    narratives.diverge = 'Use this slice to abductively assemble what "good enough" looks like.';
  }

  if (inputs.clarity === 'hazy') {
    base.focus -= 4;
    base.diverge += 3;
    base.reflect += 2;
    insights.push('Chaos detected → heavy divergent time and integration to synthesize a direction.');
    tips.push('Voice-note or scribble a messy brain dump before going heads down. Novelty helps.');
    narratives.reflect = 'You need deliberate synthesis. Capture the signals before relaunching.';
  }

  if (inputs.bodyDouble) {
    insights.push('Body double toggled → leverage accountability by narrating progress checkpoints.');
    tips.push('Share the focus headline with your body double and note the win after reflection.');
  }

  if (inputs.novelty) {
    base.diverge += 1;
    insights.push('Novelty craving → extend divergent pause to experiment with an unusual approach.');
    tips.push('Try a different input modality (sketch, post-it wall, mind map) during divergence.');
  }

  if (inputs.soundscape) {
    base.micro += 1;
    insights.push('Soundscape cue → give yourself 60s to cue the soundtrack before diving back in.');
    tips.push('Pick a leitmotif for this session. Hit play as the focus stage begins.');
  }

  const recent = history.slice(0, 4);
  const overwhelmedCount = recent.filter((entry) => entry.experience === 'tense').length;
  const distractedCount = recent.filter((entry) => entry.experience === 'distracted').length;
  const flowCount = recent.filter((entry) => entry.experience === 'flow').length;

  if (overwhelmedCount >= 2) {
    base.focus -= 3;
    base.micro += 2;
    insights.push('Recent overload → shaving focus and adding recovery to avoid crash.');
  }

  if (distractedCount >= 2) {
    base.diverge += 1;
    base.reflect += 1;
    insights.push('Drift frequency high → more integration time to abduct root distractions.');
  }

  if (flowCount >= 3) {
    base.focus += 2;
    insights.push('Flow streak detected → extending focus arc to compound wins.');
  }

  base.focus = clamp(base.focus, 10, 38);
  base.micro = clamp(base.micro, 1, 6);
  base.diverge = clamp(base.diverge, 2, 12);
  base.reflect = clamp(base.reflect, 2, 8);

  const stageNarratives = {
    focus:
      narratives.focus ||
      'Anchor to a single visible win. Treat distractions as data you can harvest later.',
    micro:
      narratives.micro ||
      'Stand, sip, breathe. Reset posture and remind yourself why this moment matters.',
    diverge:
      narratives.diverge || 'Step sideways. Gather sparks, question assumptions, capture flashes.',
    reflect:
      narratives.reflect ||
      'Integrate the run. Note what worked, what needs help, and how to relaunch deliberately.'
  };

  const stages = [
    {
      key: 'focus',
      label: 'Focus Burst',
      duration: base.focus,
      hue: '#66f7d6',
      narrative: stageNarratives.focus
    },
    {
      key: 'micro',
      label: 'Micro Reset',
      duration: base.micro,
      hue: '#49b1ff',
      narrative: stageNarratives.micro
    },
    {
      key: 'diverge',
      label: 'Divergent Pause',
      duration: base.diverge,
      hue: '#9985ff',
      narrative: stageNarratives.diverge
    },
    {
      key: 'reflect',
      label: 'Integration Huddle',
      duration: base.reflect,
      hue: '#ff9de1',
      narrative: stageNarratives.reflect
    }
  ];

  if (!inputs.objective) {
    insights.push('Name the win to aim attention. Even a playful headline stabilizes intention.');
  }

  const hypothesis = `Expect a ${base.focus}-minute anchored dive supported by intentional micro resets and reflective synthesis.`;

  return {
    stages,
    insights,
    tips,
    hypothesis,
    inputsSnapshot: { ...inputs }
  };
}

function renderHypothesis(blueprint) {
  selectors.hypothesisText.textContent = blueprint.hypothesis;
  selectors.hypothesisFacts.innerHTML = '';
  blueprint.insights.forEach((fact) => {
    const li = document.createElement('li');
    li.textContent = fact;
    selectors.hypothesisFacts.appendChild(li);
  });
  if (!blueprint.insights.length) {
    const li = document.createElement('li');
    li.textContent = 'Fully neutral loop drafted. Adjust toggles if you want more guidance.';
    selectors.hypothesisFacts.appendChild(li);
  }
}

function renderMicroSuggestions(blueprint) {
  selectors.microSuggestions.innerHTML = '';
  const combined = [...new Set(blueprint.tips)];
  combined.slice(0, 4).forEach((tip) => {
    const div = document.createElement('div');
    div.className = 'suggestion';
    div.textContent = tip;
    selectors.microSuggestions.appendChild(div);
  });
  if (!combined.length) {
    const div = document.createElement('div');
    div.className = 'suggestion';
    div.textContent = 'Micro-suggestions will appear once the system detects tension or drift patterns.';
    selectors.microSuggestions.appendChild(div);
  }
}

function renderTimeline(stages, activeIndex = 0, remainingSeconds = null) {
  selectors.stageTimeline.innerHTML = '';
  stages.forEach((stage, index) => {
    const chip = document.createElement('div');
    chip.className = 'stage-chip';
    chip.dataset.active = index === activeIndex ? 'true' : 'false';

    const bullet = document.createElement('span');
    bullet.textContent = index === activeIndex ? '●' : '○';
    chip.appendChild(bullet);

    const label = document.createElement('span');
    label.textContent = stage.label;
    chip.appendChild(label);

    const time = document.createElement('small');
    if (index === activeIndex && remainingSeconds != null) {
      time.textContent = formatTime(remainingSeconds);
    } else {
      time.textContent = `${stage.duration}m`;
    }
    chip.appendChild(time);

    selectors.stageTimeline.appendChild(chip);
  });
}

function setStage(index) {
  if (!appState.activeCycle) return;
  const stage = appState.activeCycle.stages[index];
  selectors.stageLabel.textContent = stage.label;
  selectors.timeSubtext.textContent = stage.narrative;
  renderTimeline(appState.activeCycle.stages, index, appState.remainingSeconds);
}

function updateTimeDisplay() {
  selectors.timeDisplay.textContent = formatTime(appState.remainingSeconds);
  renderTimeline(appState.activeCycle.stages, appState.stageIndex, appState.remainingSeconds);
}

function stopTimer() {
  if (appState.timerId) {
    clearInterval(appState.timerId);
    appState.timerId = null;
  }
  appState.running = false;
  selectors.pauseButton.disabled = true;
  selectors.startButton.disabled = false;
  selectors.startButton.textContent = 'Resume';
}

function advanceStage(skipped = false) {
  if (!appState.activeCycle) return;
  const stage = appState.activeCycle.stages[appState.stageIndex];
  if (appState.currentLog) {
    appState.currentLog.stages.push({
      key: stage.key,
      label: stage.label,
      plannedMinutes: stage.duration,
      actualSeconds: Math.max(stage.duration * 60 - Math.max(appState.remainingSeconds, 0), 0),
      skipped
    });
  }

  appState.stageIndex += 1;

  if (appState.stageIndex >= appState.activeCycle.stages.length) {
    completeCycle();
    return;
  }

  const nextStage = appState.activeCycle.stages[appState.stageIndex];
  appState.remainingSeconds = nextStage.duration * 60;
  setStage(appState.stageIndex);
}

function completeCycle() {
  stopTimer();
  selectors.startButton.textContent = 'Start next cycle';
  selectors.timeDisplay.textContent = 'Done';
  selectors.stageLabel.textContent = 'Cycle sealed';
  selectors.timeSubtext.textContent = 'Close the loop with a reflection so the abductive engine can learn.';
  selectors.skipButton.disabled = true;

  appState.pendingReflection = {
    blueprint: appState.activeCycle,
    log: appState.currentLog,
    inputs: { ...appState.cycleBlueprint.inputsSnapshot }
  };
  appState.activeCycle = null;
  appState.remainingSeconds = 0;
  appState.stageIndex = 0;
  selectors.saveReflection.disabled = false;
  selectors.reflectionPrompt.textContent = 'How did that loop feel? Tag it and drop insights before relaunching.';
}

function tick() {
  appState.remainingSeconds -= 1;
  if (appState.remainingSeconds <= 0) {
    appState.remainingSeconds = 0;
    updateTimeDisplay();
    advanceStage();
    return;
  }
  updateTimeDisplay();
}

function startCountdown() {
  if (!appState.activeCycle) return;
  if (appState.running) return;
  selectors.startButton.disabled = true;
  selectors.pauseButton.disabled = false;
  selectors.skipButton.disabled = false;
  appState.running = true;
  updateTimeDisplay();
  appState.timerId = setInterval(tick, 1000);
}

function initCycle() {
  if (!appState.cycleBlueprint) {
    const inputs = collectInputs();
    appState.cycleBlueprint = reasonWithAbduction(inputs, appState.history);
    renderHypothesis(appState.cycleBlueprint);
    renderMicroSuggestions(appState.cycleBlueprint);
  }
  appState.activeCycle = {
    stages: appState.cycleBlueprint.stages.map((stage) => ({ ...stage }))
  };
  appState.stageIndex = 0;
  appState.remainingSeconds = appState.activeCycle.stages[0].duration * 60;
  appState.currentLog = {
    startedAt: new Date().toISOString(),
    objective: appState.inputs.objective,
    stages: []
  };
  selectors.startButton.textContent = 'Start';
  selectors.pauseButton.textContent = 'Pause';
  selectors.skipButton.disabled = false;
  selectors.saveReflection.disabled = true;
  selectors.reflectionPrompt.textContent = 'We will pause after each loop to capture signals.';
  appState.selectedExperience = null;
  appState.pendingReflection = null;
  [...selectors.experienceButtons.children].forEach((button) => {
    button.dataset.active = 'false';
  });
  selectors.reflectionNotes.value = '';
  setStage(0);
  updateTimeDisplay();
}

function buildBlueprintAndPreview() {
  const inputs = collectInputs();
  const blueprint = reasonWithAbduction(inputs, appState.history);
  appState.cycleBlueprint = blueprint;
  renderHypothesis(blueprint);
  renderMicroSuggestions(blueprint);
  renderTimeline(blueprint.stages, 0, blueprint.stages[0].duration * 60);
  selectors.stageLabel.textContent = blueprint.stages[0].label;
  selectors.timeDisplay.textContent = formatTime(blueprint.stages[0].duration * 60);
  selectors.timeSubtext.textContent = blueprint.stages[0].narrative;
  selectors.startButton.textContent = 'Start';
}

function logHistoryEntry(entry) {
  const container = selectors.history;
  if (!container) return;
  let list = container.querySelector('.history-list');
  let emptyState = container.querySelector('.history-empty');
  if (emptyState) {
    emptyState.remove();
  }
  if (!list) {
    list = document.createElement('div');
    list.className = 'history-list';
    container.appendChild(list);
  }

  const item = document.createElement('div');
  item.className = 'history-item';

  const title = document.createElement('h4');
  const date = new Date(entry.completedAt);
  const label = entry.objective || 'Unnamed focus quest';
  title.textContent = `${label} — ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  item.appendChild(title);

  const meta = document.createElement('p');
  meta.textContent = `Experience: ${entry.experienceLabel} • Total: ${entry.totalMinutes} minutes`;
  item.appendChild(meta);

  const stageList = document.createElement('ul');
  entry.stages.forEach((stage) => {
    const li = document.createElement('li');
    const spent = Math.round(stage.actualSeconds / 60);
    li.textContent = `${stage.label}: ${spent} min (${stage.skipped ? 'skipped early' : 'complete'})`;
    stageList.appendChild(li);
  });
  item.appendChild(stageList);

  if (entry.notes) {
    const notes = document.createElement('p');
    notes.textContent = `Notes: ${entry.notes}`;
    item.appendChild(notes);
  }

  const insightBlock = document.createElement('p');
  insightBlock.textContent = `Hypothesis notes: ${entry.insights.join(' | ')}`;
  item.appendChild(insightBlock);

  list.prepend(item);
}

function ensureHistoryEmptyState() {
  if (!selectors.history.querySelector('.history-empty')) {
    const div = document.createElement('div');
    div.className = 'history-empty';
    div.textContent = 'No loops yet. Your adaptive rhythm will grow here.';
    selectors.history.appendChild(div);
  }
}

function handleExperienceSelection(event) {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const value = event.target.dataset.exp;
  appState.selectedExperience = value;
  [...selectors.experienceButtons.children].forEach((button) => {
    button.dataset.active = button.dataset.exp === value ? 'true' : 'false';
  });
  if (appState.pendingReflection) {
    selectors.saveReflection.disabled = false;
  }
}

function mapExperienceLabel(value) {
  switch (value) {
    case 'flow':
      return 'Flow';
    case 'tense':
      return 'Tense';
    case 'distracted':
      return 'Distracted';
    default:
      return 'Unlabeled';
  }
}

function handleSaveReflection() {
  if (!appState.pendingReflection) return;
  if (!appState.selectedExperience) {
    selectors.saveReflection.disabled = true;
    return;
  }

  const notes = selectors.reflectionNotes.value.trim();
  const experience = appState.selectedExperience;

  const totalSeconds = appState.pendingReflection.log.stages.reduce(
    (acc, stage) => acc + stage.actualSeconds,
    0
  );

  const entry = {
    completedAt: new Date().toISOString(),
    objective: appState.pendingReflection.log.objective,
    experience,
    experienceLabel: mapExperienceLabel(experience),
    totalMinutes: Math.max(1, Math.round(totalSeconds / 60)),
    stages: appState.pendingReflection.log.stages,
    notes,
    insights: appState.cycleBlueprint ? appState.cycleBlueprint.insights : []
  };

  appState.history = [entry, ...appState.history];
  logHistoryEntry(entry);
  appState.pendingReflection = null;
  selectors.saveReflection.disabled = true;
  selectors.reflectionNotes.value = '';
  appState.selectedExperience = null;
  [...selectors.experienceButtons.children].forEach((button) => {
    button.dataset.active = 'false';
  });
  selectors.reflectionPrompt.textContent = 'Reflection logged. Draft the next hypothesis when you are ready.';
}

function setupPillSelects() {
  selectors.form.querySelectorAll('.pill-select button').forEach((button) => {
    button.addEventListener('click', () => {
      const field = button.dataset.field;
      const value = button.dataset.value;
      selectors.form.querySelectorAll(`.pill-select button[data-field="${field}"]`).forEach((peer) => {
        peer.classList.toggle('active', peer === button);
      });
      appState.inputs[field] = value;
    });
  });
}

function setupNarratorToggle() {
  selectors.narratorToggle.addEventListener('click', () => {
    appState.narratorOn = !appState.narratorOn;
    selectors.narratorToggle.setAttribute('aria-pressed', appState.narratorOn ? 'true' : 'false');
    selectors.narratorToggle.classList.toggle('active', appState.narratorOn);
    const audio = selectors.narratorAudio;
    audio.loop = true;
    if (appState.narratorOn) {
      audio.volume = 0.5;
      audio.play().catch(() => {
        appState.narratorOn = false;
        selectors.narratorToggle.setAttribute('aria-pressed', 'false');
        selectors.narratorToggle.classList.remove('active');
      });
    } else {
      audio.pause();
    }
  });
}

function bindControls() {
  selectors.draftButton.addEventListener('click', () => {
    collectInputs();
    buildBlueprintAndPreview();
  });

  selectors.startButton.addEventListener('click', () => {
    if (!appState.activeCycle || appState.pendingReflection) {
      collectInputs();
      buildBlueprintAndPreview();
      initCycle();
    }
    if (appState.timerId) {
      startCountdown();
      return;
    }
    startCountdown();
  });

  selectors.pauseButton.addEventListener('click', () => {
    if (!appState.running) {
      if (appState.activeCycle) {
        selectors.pauseButton.textContent = 'Pause';
        startCountdown();
      }
      return;
    }
    selectors.pauseButton.textContent = 'Resume';
    stopTimer();
  });

  selectors.skipButton.addEventListener('click', () => {
    if (!appState.activeCycle) return;
    advanceStage(true);
    if (appState.activeCycle) {
      updateTimeDisplay();
    }
  });

  selectors.experienceButtons.addEventListener('click', handleExperienceSelection);
  selectors.saveReflection.addEventListener('click', handleSaveReflection);
}

function init() {
  setupPillSelects();
  setupNarratorToggle();
  bindControls();
  ensureHistoryEmptyState();
  buildBlueprintAndPreview();
}

init();
