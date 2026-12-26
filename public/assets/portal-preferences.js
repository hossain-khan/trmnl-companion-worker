(() => {
  const form = document.getElementById("display-preferences");
  const status = document.getElementById("preferences-status");
  const saveButton = document.getElementById("save-preferences");
  if (!form || !status || !saveButton) return;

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

  function showStatus(message, canRetry = false) {
    status.textContent = message;
    saveButton.hidden = !canRetry;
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
      showStatus("Changes aren’t saved. Check the goal values.");
      return;
    }

    const submitted = serialize();
    saving = true;
    showStatus("Saving changes…");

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
          showStatus("Your session may have expired. Open settings again from TRMNL.", true);
        } else {
          showStatus("Couldn’t save changes. Try again.", true);
        }
        return;
      }

      saved = submitted;
      saveUnconfirmed = false;
      const dirty = serialize() !== saved;
      showStatus(dirty ? "Unsaved changes…" : "Saved. Your display updates on its next TRMNL refresh.");
    } catch {
      // The server may have applied the save before the connection failed.
      saveUnconfirmed = true;
      showStatus("Couldn’t save changes. Check your connection and try again.", true);
    } finally {
      saving = false;
      const current = serialize();
      setNeedsSave(saveUnconfirmed || current !== saved);
      if (!needsSave) {
        clearTimeout(timer);
        timer = undefined;
        if (current !== submitted) showStatus("All changes saved.");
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
      showStatus(form.checkValidity() ? "Unsaved changes…" : "Changes aren’t saved. Check the goal values.");
      queueSave();
    } else {
      clearTimeout(timer);
      timer = undefined;
      showStatus("All changes saved.");
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void save();
  });

  status.hidden = false;
  showStatus("Changes save automatically.");
})();
