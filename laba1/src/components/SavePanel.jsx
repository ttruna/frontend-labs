function SavePanel({ saveStatus, saveError, savedSignal, onSave }) {
  const isSaving = saveStatus === "loading";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div>
        <button type="button" onClick={onSave} disabled={isSaving}>
          {isSaving ? "Збереження…" : "Зберегти поточний сигнал"}
        </button>
      </div>

      <div>Сигнал на сервері: {savedSignal ?? "невідомо"}</div>

      {saveStatus === "success" && (
        <div role="status">Збережено, сервер підтвердив: {savedSignal}</div>
      )}

      {saveStatus === "error" && (
        <div role="alert">
          Не вдалося зберегти, збереження на сервері не підтверджено.
          {saveError ? ` (${saveError})` : ""}
        </div>
      )}
    </div>
  );
}

export default SavePanel;