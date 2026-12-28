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
  const press = async (lens) => {
    const exit = new Promise((r) => {
      const wait = vscode.tasks.onDidEndTaskProcess((e) => (wait.dispose(), r(e.exitCode)));
    });
    await vscode.commands.executeCommand(lens.command.command, ...lens.command.arguments);
    return exit;
  };
  // what the terminal shows once VS Code has added its own last line
  const printed = () =>
    until("the end of the run", async () => {
      await vscode.commands.executeCommand("workbench.action.terminal.selectAll");
      await vscode.commands.executeCommand("workbench.action.terminal.copySelection");
      const text = await vscode.env.clipboard.readText();
      return text.includes("press any key") && text;
    });
  assert.equal(await press(lenses[1]), 0);
  assert.match(await printed(), /^> pogo check --exhaustive[^]*ok /m);

  // a bug that the run finds is marked in the code, and VS Code doesn't call the run a failed launch
  editor = await open("lock.p");
  const twice = "on eAcquire do (r: (client: Client)) { send r.client, eGranted; }";
  await edit(editor, "defer eAcquire;", twice);
  await press(lenses[1]);
  const bugs = () => vscode.languages.getDiagnostics().flatMap(([, ds]) => ds.map((d) => d.message));
  await until("the bug", () => bugs().some((m) => m.includes("two clients hold the lock")));
  let text = await printed();
  assert.match(text, /BUG /);
  assert.doesNotMatch(text, /failed to launch|exit code/);
  assert.equal(vscode.window.terminals.length, 1, "a run takes the terminal of the last one");

  // nor when the bug has no place in the code; the run then counts as failed
  await edit(editor, twice, "defer eAcquire;");
  editor = await open("test.p");
  const live = "spec Freed observes eGranted { start cold state A { on eGranted goto B; } hot state B { ignore eGranted; } }";
  await edit(editor, "test threeClients", `${live}\ntest threeClients`);
  await edit(editor, "assert OneAtATime in", "assert OneAtATime, Freed in");
  assert.equal(await press(lenses[1]), 1);
  text = await printed();
  assert.match(text, /liveness/);
  assert.doesNotMatch(text, /failed to launch/);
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
