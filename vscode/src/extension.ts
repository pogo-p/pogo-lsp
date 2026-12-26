import * as vscode from "vscode";
import { LanguageClient, LanguageClientOptions, ServerOptions } from "vscode-languageclient/node";

let client: LanguageClient | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  context.subscriptions.push(
    vscode.commands.registerCommand("pogo.run", run),
    vscode.commands.registerCommand("pogo.restart", restart),
    vscode.workspace.onDidChangeConfiguration((e) => (e.affectsConfiguration("pogo.path") ? restart() : undefined)),
  );
  await start();
}

export function deactivate(): Promise<void> | undefined {
  return client?.stop();
}

function command(): string {
  return vscode.workspace.getConfiguration("pogo").get<string>("path") || "pogo";
}

async function start(): Promise<void> {
  const server: ServerOptions = { command: command(), args: ["lsp"] };
  const options: LanguageClientOptions = {
    documentSelector: [
      { language: "p", scheme: "file" },
      { language: "p", scheme: "untitled" },
    ],
    initializationOptions: { runTests: true },
    synchronize: { fileEvents: vscode.workspace.createFileSystemWatcher("**/{*.p,*.pproj,.pogo.yml,.pogo.yaml}") },
  };
  client = new LanguageClient("pogo", "pogo", server, options);
  try {
    await client.start();
  } catch (err) {
    client = undefined;
    const settings = "Open Settings";
    const picked = await vscode.window.showErrorMessage(
      `"${command()} lsp" doesn't start, so P files only get colours. Install pogo 0.1.0 or later, or set pogo.path to it. (${err})`,
      settings,
    );
    if (picked === settings) {
      await vscode.commands.executeCommand("workbench.action.openSettings", "pogo.path");
    }
  }
}

async function restart(): Promise<void> {
  const old = client;
  client = undefined;
  await old?.dispose();
  await start();
}

/** What the button beside a test asks for: `pogo args...` in cwd. */
interface Run {
  title: string;
  cwd: string;
  args: string[];
}

async function run(what: Run): Promise<void> {
  await vscode.workspace.saveAll(false); // pogo reads the files, not the editor
  const task = new vscode.Task(
    { type: "process", id: `pogo ${what.args.join(" ")}` },
    vscode.TaskScope.Workspace,
    what.title,
    "pogo",
    new vscode.ProcessExecution(command(), what.args, { cwd: what.cwd }),
    "$pogo",
  );
  task.presentationOptions = { reveal: vscode.TaskRevealKind.Always, panel: vscode.TaskPanelKind.Dedicated, clear: true };
  await vscode.tasks.executeTask(task);
}
