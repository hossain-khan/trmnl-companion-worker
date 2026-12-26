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

  function updateDurationHint(fieldId, hintId) {
    const field = document.getElementById(fieldId);
    const hint = document.getElementById(hintId);
    if (!field || !hint) return;
    const minutes = field.valueAsNumber;
    hint.textContent = field.validity.valid
      ? `${minutes} min = ${Math.floor(minutes / 60)}h ${minutes % 60}m`
      : "";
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
    updateDurationHint("sleep_goal_min", "sleep-hint");
    updateDurationHint("screen_goal_min", "screen-hint");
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

  showStatus("neutral", "Autosave on");
  feedback.hidden = false;
  saveButton.hidden = true;
})();
