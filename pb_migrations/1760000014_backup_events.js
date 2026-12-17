/// <reference path="../pb_data/types.d.ts" />

// A log of each teacher's copies of their data: the copy saved in their browser
// when they sign in ("local-save") and the file they download with the Export
// button ("export"). It tells us who already has their data on their own
// computer before it stops living on this server. Teachers can add entries
// but not change or remove them; only an admin can.
migrate((app) => {
  const teachers = app.findCollectionByNameOrId("teachers");
  const backupEvents = new Collection({
    type: "base",
    name: "backup_events",
    listRule: "teacher = @request.auth.id",
    viewRule: "teacher = @request.auth.id",
    createRule: "teacher = @request.auth.id",
    updateRule: null,
    deleteRule: null,
    fields: [
      { name: "teacher", type: "relation", required: true, collectionId: teachers.id, maxSelect: 1, cascadeDelete: true },
      { name: "kind", type: "select", required: true, maxSelect: 1, values: ["local-save", "export"] },
      { name: "ok", type: "bool" },
      // Why it failed, such as the browser's storage being full. Never data.
      { name: "detail", type: "text", max: 300 },
      { name: "bytes", type: "number", min: 0 },
      { name: "created", type: "autodate", onCreate: true, onUpdate: false },
    ],
    indexes: ["CREATE INDEX idx_backup_events_teacher_created ON backup_events (teacher, created)"],
  });
  app.save(backupEvents);
}, (app) => {
  app.delete(app.findCollectionByNameOrId("backup_events"));
});
