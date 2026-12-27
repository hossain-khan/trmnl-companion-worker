(() => {
  const form = document.getElementById("display-preferences");
  const feedback = document.getElementById("preferences-feedback");
  const status = document.getElementById("preferences-status");
  const label = document.getElementById("preferences-status-label");
  const detail = document.getElementById("preferences-status-detail");
  const retryButton = document.getElementById("retry-preferences");
  const saveButton = document.getElementById("save-preferences");
  if (!form || !feedback || !status || !label || !detail || !retryButton || !saveButton) return;

  const serialize = () => new URLSearchParams(new FormData(form)).toString();
  let saved = serialize();
  let timer;
  let saving = false;
  let needsSave = false;
  let saveUnconfirmed = false;

  function warnBeforeLeaving(event) {
    event.preventDefault();
    event.returnValue = "";
  }

  function setNeedsSave(value) {
    needsSave = value;
    if (value) window.addEventListener("beforeunload", warnBeforeLeaving);
    else window.removeEventListener("beforeunload", warnBeforeLeaving);
  }

  function showStatus(state, message, explanation = "", canRetry = false) {
    status.dataset.state = state;
    if (label.textContent !== message) label.textContent = message;
    if (detail.textContent !== explanation) detail.textContent = explanation;
    detail.hidden = !explanation;
    retryButton.hidden = !canRetry;
  }

  function setSliderFill(field) {
    const min = Number(field.min);
    const max = Number(field.max);
    const val = field.valueAsNumber;
    if (!Number.isFinite(min) || !Number.isFinite(max) || !Number.isFinite(val) || max <= min) {
      return;
    }
    const pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    field.style.setProperty("--pct", `${pct}%`);
  }

  function updateGoalReadouts() {
    const steps = document.getElementById("step_goal");
    const stepOut = document.getElementById("step-value");
    if (steps) {
      setSliderFill(steps);
      if (stepOut && Number.isFinite(steps.valueAsNumber)) {
        stepOut.textContent = `${Math.round(steps.valueAsNumber).toLocaleString("en-US")} steps`;
      }
    }

    for (const [fieldId, outputId] of [
      ["sleep_goal_min", "sleep-value"],
      ["screen_goal_min", "screen-value"],
    ]) {
      const field = document.getElementById(fieldId);
      const output = document.getElementById(outputId);
      if (!field) continue;
      setSliderFill(field);
      if (!output || !Number.isFinite(field.valueAsNumber)) continue;
      const mins = Math.max(0, Math.round(field.valueAsNumber));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      output.textContent = h === 0 ? `${m}m` : m === 0 ? `${h}h` : `${h}h ${m}m`;
    }
  }

  function queueSave() {
    clearTimeout(timer);
    timer = setTimeout(save, 450);
  }

  async function save() {
    clearTimeout(timer);
    timer = undefined;
    if (saving || !needsSave) return;

    if (!form.checkValidity()) {
      showStatus("error", "Check goal values", "Changes haven’t been saved.");
      return;
    }

    const submitted = serialize();
    saving = true;
    showStatus("neutral", "Saving…");

    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new URLSearchParams(submitted),
        mode: "same-origin",
        redirect: "error",
      });

      if (response.status !== 204) {
        if (response.status >= 500) saveUnconfirmed = true;
        if (response.status === 401 || response.status === 403) {
          showStatus("error", "Couldn’t save", "Open settings again from TRMNL.");
        } else {
          showStatus("error", "Couldn’t save", "", true);
        }
        return;
      }

      saved = submitted;
      saveUnconfirmed = false;
      const dirty = serialize() !== saved;
      if (dirty) showStatus("neutral", "Unsaved changes");
      else showStatus("saved", "Saved");
    } catch {
      // The server may have applied the save before the connection failed.
      saveUnconfirmed = true;
      showStatus("error", "Couldn’t save", "Check your connection.", true);
    } finally {
      saving = false;
      const current = serialize();
      setNeedsSave(saveUnconfirmed || current !== saved);
      if (!needsSave) {
        clearTimeout(timer);
        timer = undefined;
        if (current !== submitted) showStatus("saved", "Saved");
      } else if (current !== submitted && timer === undefined) {
        queueSave();
      }
    }
  }

  form.addEventListener("input", () => {
    updateGoalReadouts();
    setNeedsSave(saving || saveUnconfirmed || serialize() !== saved);

    if (needsSave) {
      if (form.checkValidity()) showStatus("neutral", "Unsaved changes");
      else showStatus("error", "Check goal values", "Changes haven’t been saved.");
      queueSave();
    } else {
      clearTimeout(timer);
      timer = undefined;
      showStatus("saved", "Saved");
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void save();
  });

  updateGoalReadouts();
  showStatus("neutral", "Autosave on");
  feedback.hidden = false;
  saveButton.hidden = true;

  // Live relative-time updates + browser-local tooltips for device sync timestamps.
  const relativeNodes = document.querySelectorAll("time[data-relative-time]");
  if (relativeNodes.length > 0) {
    const localTooltipFmt = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
    const shortFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    const shortYearFmt = new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    function formatRelative(dt, nowMs) {
      const diffSec = Math.floor((nowMs - dt.getTime()) / 1000);
      if (diffSec < 60) return "just now";
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin} min ago`;
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) {
        const remMin = diffMin % 60;
        return remMin === 0 ? `${diffHr} hr ago` : `${diffHr} hr ${remMin} min ago`;
      }
      const diffDays = Math.floor(diffHr / 24);
      if (diffDays === 1) return "yesterday";
      if (diffDays < 7) return `${diffDays} days ago`;
      return dt.getFullYear() === new Date(nowMs).getFullYear()
        ? shortFmt.format(dt)
        : shortYearFmt.format(dt);
    }

    function refreshRelativeTimes() {
      const nowMs = Date.now();
      for (const el of relativeNodes) {
        const iso = el.getAttribute("datetime");
        if (!iso) continue;
        const dt = new Date(iso);
        if (Number.isNaN(dt.getTime())) continue;
        el.textContent = formatRelative(dt, nowMs);
        el.title = localTooltipFmt.format(dt);
      }
    }

    refreshRelativeTimes();
    setInterval(refreshRelativeTimes, 60_000);
  }
})();
