// Runs inside VS Code (see editor.sh): the extension with the pogo on the PATH, on a program with a proof.
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vscode = require("vscode");

async function until(what, f) {
  for (const end = Date.now() + 15000; Date.now() < end; ) {
    const got = await f();
    if (got) return got;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error(`waited in vain for ${what}`);
}

const problems = (doc) => vscode.languages.getDiagnostics(doc.uri).map((d) => `${d.range.start.line + 1}: ${d.message}`);

async function edit(editor, from, to) {
  const at = editor.document.getText().indexOf(from);
  assert(at >= 0, from);
  const range = new vscode.Range(editor.document.positionAt(at), editor.document.positionAt(at + from.length));
  assert(await editor.edit((e) => e.replace(range, to)));
}

async function session() {
  const dir = vscode.workspace.workspaceFolders[0].uri.fsPath;
  const open = async (name) =>
    vscode.window.showTextDocument(await vscode.workspace.openTextDocument(path.join(dir, name)));
  const place = (doc, code, after = 0) => doc.positionAt(doc.getText().indexOf(code) + after);
  const ask = (what, doc, at, ...more) => vscode.commands.executeCommand(`vscode.execute${what}`, doc.uri, at, ...more);

  // the proof: definitions lead to the other files
  let editor = await open("proof.p");
  let doc = editor.document;
  assert.equal(doc.languageId, "p");
  const [def] = await until("a definition", async () => {
    const found = await ask("DefinitionProvider", doc, place(doc, "server() is Held", 1));
    return found.length > 0 && found;
  });
  assert.equal(path.basename((def.uri ?? def.targetUri).fsPath), "lock.p");
  assert.deepEqual(problems(doc), []);
  const [hover] = await ask("HoverProvider", doc, place(doc, "OneAtATime.held", 12));
  assert.match(hover.contents[0].value, /var held: bool;/);
  const symbols = await ask("DocumentSymbolProvider", doc);
  assert(symbols.some((s) => s.name === "oneHolder"));

  // errors come and go while typing, with nothing saved
  await edit(editor, "a is Holding", "a is Holdin");
  await edit(editor, "server().owner == c;", "server().ownr == c;");
  await until("two errors in the proof", () => problems(doc).length === 2);
  assert.match(problems(doc).join(), /unknown machine, event or state Holdin.*Server has no variable ownr/);
  await vscode.commands.executeCommand("undo");
  await vscode.commands.executeCommand("undo");
  await until("no errors", () => problems(doc).length === 0);

  // an event renamed in one file is unknown in the others
  editor = await open("lock.p");
  await edit(editor, "event eGranted;", "event eGrant;");
  await until("errors in the proof", () => problems(doc).length > 0);
  await vscode.commands.executeCommand("undo");
  await until("no errors", () => problems(doc).length === 0 && problems(editor.document).length === 0);

  // completion
  await edit(editor, "owner = request.client;", "owner = request.;");
  const list = await ask("CompletionItemProvider", editor.document, place(editor.document, "request.;", 8), ".");
  assert(list.items.some((i) => i.label === "client"), "no client");
  await vscode.commands.executeCommand("undo");

  // the button beside a test runs it
  editor = await open("test.p");
  const lenses = await until("buttons", async () => {
    const found = await vscode.commands.executeCommand("vscode.executeCodeLensProvider", editor.document.uri);
    return found.length > 0 && found;
  });
  assert.deepEqual(lenses.map((l) => l.command.title), ["▷ Check", "Check every order"]);
  const exit = new Promise((r) => vscode.tasks.onDidEndTaskProcess((e) => r(e.exitCode)));
  await vscode.commands.executeCommand(lenses[1].command.command, ...lenses[1].command.arguments);
  assert.equal(await exit, 0);

  // a bug that the run finds is marked in the code
  editor = await open("lock.p");
  await edit(editor, "defer eAcquire;", "on eAcquire do (r: (client: Client)) { send r.client, eGranted; }");
  const failed = new Promise((r) => vscode.tasks.onDidEndTaskProcess((e) => r(e.exitCode)));
  await vscode.commands.executeCommand(lenses[1].command.command, ...lenses[1].command.arguments);
  assert.equal(await failed, 1);
  const bugs = () => vscode.languages.getDiagnostics().flatMap(([, ds]) => ds.map((d) => d.message));
  await until("the bug", () => bugs().some((m) => m.includes("two clients hold the lock")));
}

// `code` doesn't pass on how the tests ended, so editor.sh reads it from a file.
exports.run = async function () {
  let result = "ok";
  try {
    await session();
  } catch (err) {
    result = err.stack;
  }
  fs.writeFileSync(process.env.POGO_EDITOR_RESULT, result + "\n");
};
