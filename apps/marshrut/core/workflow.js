(function (root) {
  "use strict";

  const DOCUMENT_TYPES = ["Регламент", "План", "Инструкция", "Заявка"];

  const statuses = {
    draft: "Черновик",
    review: "На согласовании",
    approval: "На утверждении",
    returned: "Возвращён автору",
    archived: "В архиве",
  };

  const roles = {
    author: "Автор",
    reviewer: "Согласующий",
    director: "Руководитель",
  };

  const ownerByStatus = {
    draft: "author",
    returned: "author",
    review: "reviewer",
    approval: "director",
    archived: null,
  };

  const eventLabels = {
    created: "Создан черновик",
    submit: "Отправлен на согласование",
    resubmit: "Отправлена новая редакция",
    forward: "Передан на утверждение",
    return: "Возвращён автору",
    archive: "Утверждён и помещён в архив",
  };

  const RETURN_NOTE_MIN = 5;
  const RETURN_NOTE_MAX = 300;
  const TITLE_MIN = 5;
  const TITLE_MAX = 100;
  const DESCRIPTION_MAX = 500;
  const RETURNED_DEMO_ID = "demo-returned-04";

  function trimText(value) {
    // Убираем невидимые разделители, которые попадают в текст при копировании.
    return String(value ?? "").replace(/[\u00AD\u200B\u2060\uFEFF]/g, "").replace(/\r\n?/g, "\n").trim();
  }

  function normalizeText(value) {
    return trimText(value).normalize("NFC").replace(/\s+/g, " ");
  }

  function validateFields({ title, type, description }) {
    const cleanTitle = normalizeText(title);
    const cleanType = normalizeText(type);
    const cleanDescription = trimText(description);
    if (cleanTitle.length < TITLE_MIN || cleanTitle.length > TITLE_MAX) {
      throw new Error(`Название должно содержать от ${TITLE_MIN} до ${TITLE_MAX} символов.`);
    }
    if (!DOCUMENT_TYPES.includes(cleanType)) {
      throw new Error("Выберите тип документа.");
    }
    if (cleanDescription.length > DESCRIPTION_MAX) {
      throw new Error(`Описание не должно превышать ${DESCRIPTION_MAX} символов.`);
    }
    return { title: cleanTitle, type: cleanType, description: cleanDescription };
  }

  function validateReturnNote(note) {
    const cleanNote = trimText(note);
    if (normalizeText(cleanNote).length < RETURN_NOTE_MIN || !/[\p{L}\p{N}]/u.test(cleanNote)) {
      throw new Error(`Укажите причину возврата: не менее ${RETURN_NOTE_MIN} символов.`);
    }
    if (cleanNote.length > RETURN_NOTE_MAX) {
      throw new Error(`Причина возврата не должна превышать ${RETURN_NOTE_MAX} символов.`);
    }
    return cleanNote;
  }

  function actionsFor(doc, role) {
    if (!doc) return [];
    if (role === "author" && (doc.status === "draft" || doc.status === "returned")) return ["submit"];
    if (role === "reviewer" && doc.status === "review") return ["forward", "return"];
    if (role === "director" && doc.status === "approval") return ["archive", "return"];
    return [];
  }

  function canEdit(doc, role) {
    return Boolean(doc && role === "author" && (doc.status === "draft" || doc.status === "returned"));
  }

  function lastRevision(doc) {
    if (!doc || !Array.isArray(doc.revisions) || !doc.revisions.length) return null;
    return doc.revisions[doc.revisions.length - 1];
  }

  function latestReturnEvent(doc) {
    if (!doc || !Array.isArray(doc.events)) return null;
    for (let i = doc.events.length - 1; i >= 0; i -= 1) {
      if (doc.events[i].kind === "return") return doc.events[i];
    }
    return null;
  }

  function hasMeaningfulChanges(doc, candidate) {
    const prev = lastRevision(doc);
    if (!prev) return true;
    const next = candidate ? { ...doc, ...candidate } : doc;
    return (
      normalizeText(next.title) !== normalizeText(prev.title) ||
      normalizeText(next.type) !== normalizeText(prev.type) ||
      normalizeText(next.description) !== normalizeText(prev.description)
    );
  }

  function makeDocument({ title, type, description }, now = new Date().toISOString(), id = undefined) {
    const fields = validateFields({ title, type, description });
    return {
      id: id || `doc-${Math.random().toString(36).slice(2, 12)}`,
      title: fields.title,
      type: fields.type,
      description: fields.description,
      status: "draft",
      createdAt: now,
      updatedAt: now,
      currentVersion: 0,
      revisions: [],
      draftSavedAt: null,
      events: [{ at: now, kind: "created", role: "author", note: "", version: 0 }],
    };
  }

  function updateDocument(doc, role, changes, now = new Date().toISOString()) {
    if (!canEdit(doc, role)) {
      throw new Error("Редактировать документ может только автор в статусе черновика или после возврата.");
    }
    const fields = validateFields({
      title: changes && changes.title !== undefined ? changes.title : doc.title,
      type: changes && changes.type !== undefined ? changes.type : doc.type,
      description: changes && changes.description !== undefined ? changes.description : doc.description,
    });
    return {
      ...doc,
      title: fields.title,
      type: fields.type,
      description: fields.description,
      updatedAt: now,
      draftSavedAt: now,
    };
  }

  function applyAction(doc, role, action, note = "", now = new Date().toISOString(), pendingChanges = null) {
    if (!actionsFor(doc, role).includes(action)) {
      throw new Error("Действие недоступно для этой роли и стадии.");
    }

    if (action === "submit") {
      const working = pendingChanges ? updateDocument(doc, role, pendingChanges, now) : doc;
      const fields = validateFields(working);
      const isResubmit = doc.status === "returned";

      if (isResubmit && !hasMeaningfulChanges(doc, fields)) {
        throw new Error("Внесите содержательные изменения перед повторной отправкой. Добавление пробелов не считается исправлением.");
      }

      const nextVersion = (lastRevision(doc)?.version ?? doc.currentVersion ?? 0) + 1;
      const revision = {
        version: nextVersion,
        title: fields.title,
        type: fields.type,
        description: fields.description,
        submittedAt: now,
        by: role,
      };
      const revisions = [...(Array.isArray(doc.revisions) ? doc.revisions : []), revision];

      return {
        ...working,
        title: fields.title,
        type: fields.type,
        description: fields.description,
        status: "review",
        updatedAt: now,
        currentVersion: nextVersion,
        revisions,
        draftSavedAt: null,
        events: [
          ...doc.events,
          {
            at: now,
            kind: isResubmit ? "resubmit" : "submit",
            role,
            note: "",
            version: nextVersion,
          },
        ],
      };
    }

    if (action === "return") {
      const cleanNote = validateReturnNote(note);
      return {
        ...doc,
        status: "returned",
        updatedAt: now,
        events: [
          ...doc.events,
          {
            at: now,
            kind: "return",
            role,
            note: cleanNote,
            version: doc.currentVersion || 1,
          },
        ],
      };
    }

    const nextStatus = action === "forward" ? "approval" : "archived";
    // Комментарий намеренно не переносится в согласование или утверждение.
    return {
      ...doc,
      status: nextStatus,
      updatedAt: now,
      events: [
        ...doc.events,
        {
          at: now,
          kind: action,
          role,
          note: "",
          version: doc.currentVersion || 1,
        },
      ],
    };
  }

  function tokenize(text) {
    const raw = String(text || "");
    if (!raw) return [];
    return raw.match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]+|\s+/gu) || [];
  }

  function diffText(oldText, newText) {
    const a = tokenize(oldText);
    const b = tokenize(newText);
    const n = a.length;
    const m = b.length;

    if (n === 0 && m === 0) return [];
    if (n === 0) return [{ type: "add", value: b.join("") }];
    if (m === 0) return [{ type: "del", value: a.join("") }];

    // LCS DP table
    const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        if (a[i] === b[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }

    const rawParts = [];
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        rawParts.push({ type: "same", value: a[i] });
        i += 1;
        j += 1;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        rawParts.push({ type: "del", value: a[i] });
        i += 1;
      } else {
        rawParts.push({ type: "add", value: b[j] });
        j += 1;
      }
    }
    while (i < n) {
      rawParts.push({ type: "del", value: a[i] });
      i += 1;
    }
    while (j < m) {
      rawParts.push({ type: "add", value: b[j] });
      j += 1;
    }

    // Merge consecutive tokens of same type
    const merged = [];
    for (const part of rawParts) {
      const prev = merged[merged.length - 1];
      if (prev && prev.type === part.type) {
        prev.value += part.value;
      } else {
        merged.push({ ...part });
      }
    }
    return merged;
  }

  function diffRevisions(prevRev, nextRev) {
    if (!prevRev || !nextRev) return [];
    const fields = [
      { key: "title", label: "Название" },
      { key: "type", label: "Тип" },
      { key: "description", label: "Описание" },
    ];
    const diffs = [];
    for (const f of fields) {
      const before = String(prevRev[f.key] || "");
      const after = String(nextRev[f.key] || "");
      if (normalizeText(before) !== normalizeText(after)) {
        diffs.push({
          field: f.key,
          label: f.label,
          before,
          after,
          tokens: diffText(before, after),
        });
      }
    }
    return diffs;
  }

  function validDate(value) {
    return typeof value === "string" && Number.isFinite(Date.parse(value));
  }

  function validStoredFields(value) {
    if (!value || typeof value.title !== "string" || !DOCUMENT_TYPES.includes(value.type)) return false;
    if (value.description != null && typeof value.description !== "string") return false;
    const length = normalizeText(value.title).length;
    return length >= TITLE_MIN && length <= TITLE_MAX && (value.description?.length ?? 0) <= DESCRIPTION_MAX;
  }

  function normalizeDocument(raw) {
    // Повреждённая запись не должна прерывать загрузку остальных документов.
    if (!validStoredFields(raw) || typeof raw.id !== "string" || !raw.id.trim()) return null;
    if (!Object.hasOwn(statuses, raw.status) || !validDate(raw.createdAt)) return null;
    if (!Array.isArray(raw.events) || !raw.events.length || raw.events.some((event) =>
      !event || !validDate(event.at) || !Object.hasOwn(eventLabels, event.kind) || !Object.hasOwn(roles, event.role)
    )) return null;
    if (raw.revisions != null && !Array.isArray(raw.revisions)) return null;
    const revisions = [...(raw.revisions ?? [])];
    if (revisions.some((revision, index) =>
      !validStoredFields(revision) || !validDate(revision.submittedAt) ||
      !Number.isSafeInteger(revision.version) || revision.version <= (revisions[index - 1]?.version ?? 0)
    )) return null;
    if (raw.status === "draft" && revisions.length) return null;

    // В ранней версии хранился только журнал, без снимков редакций.
    if (raw.status !== "draft" && !revisions.length) {
      const sent = [...raw.events].reverse().find((event) => ["submit", "resubmit"].includes(event.kind));
      if (!sent) return null;
      revisions.push({
        version: 1,
        title: raw.title,
        type: raw.type,
        description: raw.description ?? "",
        submittedAt: sent.at,
        by: "author",
      });
    }
    return {
      ...raw,
      description: raw.description ?? "",
      updatedAt: validDate(raw.updatedAt) ? raw.updatedAt : raw.events.at(-1).at,
      currentVersion: revisions.at(-1)?.version ?? 0,
      revisions,
      draftSavedAt: validDate(raw.draftSavedAt) ? raw.draftSavedAt : null,
    };
  }

  function seedDocuments() {
    const one = makeDocument(
      {
        title: "Порядок резервного копирования",
        type: "Регламент",
        description: "Периодичность копий, хранение и контроль восстановления.",
      },
      "2026-12-30T09:00:00Z",
      "demo-01"
    );
    const two = makeDocument(
      {
        title: "План обновления рабочих мест",
        type: "План",
        description: "Последовательность обновлений и ответственные за проверку.",
      },
      "2026-12-30T08:30:00Z",
      "demo-02"
    );
    const three = makeDocument(
      {
        title: "Инструкция по выдаче доступа",
        type: "Инструкция",
        description: "Шаги проверки заявки и фиксации результата.",
      },
      "2026-12-29T11:00:00Z",
      "demo-03"
    );
    return [
      one,
      applyAction(two, "author", "submit", "", "2026-12-30T08:35:00Z"),
      applyAction(
        applyAction(
          applyAction(three, "author", "submit", "", "2026-12-29T11:20:00Z"),
          "reviewer",
          "forward",
          "",
          "2026-12-29T13:00:00Z"
        ),
        "director",
        "archive",
        "",
        "2026-12-29T14:10:00Z"
      ),
    ];
  }

  function makeReturnedDemoDocument() {
    let doc = makeDocument(
      {
        title: "Закупка бумаги для офиса",
        type: "Заявка",
        description: "Прошу согласовать закупку бумаги А4 для офиса",
      },
      "2026-12-30T09:15:00Z",
      RETURNED_DEMO_ID
    );
    doc = applyAction(doc, "author", "submit", "", "2026-12-30T09:20:00Z");
    doc = applyAction(
      doc,
      "reviewer",
      "return",
      "Добавьте количество пачек и срок поставки",
      "2026-12-30T09:42:00Z"
    );
    return doc;
  }

  function ensureReturnedDemoDocument(documents) {
    const list = Array.isArray(documents) ? documents : [];
    const existing = list.find((item) => item.id === RETURNED_DEMO_ID);
    if (existing) {
      return { documents: list, targetId: existing.id, added: false };
    }
    const demoDoc = makeReturnedDemoDocument();
    return { documents: [demoDoc, ...list], targetId: demoDoc.id, added: true };
  }

  function latestTime(doc) {
    if (!doc) return "";
    const lastEvt = Array.isArray(doc.events) && doc.events.length ? doc.events[doc.events.length - 1].at : "";
    const times = [doc.updatedAt, doc.draftSavedAt, lastEvt, doc.createdAt].filter(Boolean);
    times.sort((a, b) => new Date(b) - new Date(a));
    return times[0] || "";
  }

  function stageSummary(doc) {
    if (!doc) return "";
    if (doc.status === "draft") return "У автора · черновик";
    if (doc.status === "returned") return "У автора · нужна правка";
    if (doc.status === "review") return "У согласующего · проверка";
    if (doc.status === "approval") return "У руководителя · решение";
    if (doc.status === "archived") return "Завершён · в архиве";
    return statuses[doc.status] || "";
  }

  function nextActionSummary(doc) {
    if (!doc) return "";
    if (doc.status === "draft") return "Автор: отправить на согласование";
    if (doc.status === "returned") return "Автор: исправить и отправить новую редакцию";
    if (doc.status === "review") return "Согласующий: передать руководителю или вернуть";
    if (doc.status === "approval") return "Руководитель: утвердить в архив или вернуть";
    if (doc.status === "archived") return "Только чтение";
    return "";
  }

  const api = {
    DOCUMENT_TYPES,
    RETURN_NOTE_MIN,
    RETURN_NOTE_MAX,
    TITLE_MIN,
    TITLE_MAX,
    DESCRIPTION_MAX,
    RETURNED_DEMO_ID,
    statuses,
    roles,
    ownerByStatus,
    eventLabels,
    normalizeText,
    actionsFor,
    canEdit,
    lastRevision,
    latestReturnEvent,
    hasMeaningfulChanges,
    makeDocument,
    updateDocument,
    applyAction,
    diffText,
    diffRevisions,
    normalizeDocument,
    seedDocuments,
    makeReturnedDemoDocument,
    ensureReturnedDemoDocument,
    latestTime,
    stageSummary,
    nextActionSummary,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.RouteWorkflow = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
