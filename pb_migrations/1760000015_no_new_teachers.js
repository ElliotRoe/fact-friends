// No new teacher accounts. Accounts are deleted on January 10th, when Fact
// Friends moves teachers' data onto their own computers, so nobody should start
// one now. Only a superuser can still add a teacher, from the admin screen.
migrate((app) => {
  const teachers = app.findCollectionByNameOrId("teachers");
  teachers.createRule = null;
  app.save(teachers);
}, (app) => {
  const teachers = app.findCollectionByNameOrId("teachers");
  teachers.createRule = "";
  app.save(teachers);
});
